import { Router } from 'express';
import { getDb, logStatusChange, STATUSES } from '../db.js';

const router = Router();

// Join submissions with their broker so the dashboard has everything in one call.
const SELECT = `
  SELECT
    s.id            AS submission_id,
    s.broker_id     AS broker_id,
    s.submitted_at,
    s.method,
    s.status,
    s.listing_url,
    s.screenshot_path,
    s.next_check_date,
    s.notes,
    b.name          AS broker_name,
    b.opt_out_url,
    b.search_url,
    b.requires_id,
    b.captcha,
    b.difficulty,
    b.recheck_days,
    b.avg_response_days,
    b.notes         AS broker_notes,
    b.required_fields
  FROM submissions s
  JOIN brokers b ON b.id = s.broker_id
`;

function hydrate(row) {
  return {
    ...row,
    requires_id: Boolean(row.requires_id),
    captcha: Boolean(row.captcha),
    required_fields: safeParse(row.required_fields),
  };
}

function safeParse(s) {
  try {
    return JSON.parse(s || '[]');
  } catch {
    return [];
  }
}

// GET /api/submissions — all rows, optional ?status= filter.
router.get('/', (req, res) => {
  const db = getDb();
  let rows;
  if (req.query.status) {
    rows = db.prepare(`${SELECT} WHERE s.status = ? ORDER BY b.name`).all(req.query.status);
  } else {
    rows = db.prepare(`${SELECT} ORDER BY b.name`).all();
  }
  res.json(rows.map(hydrate));
});

// GET /api/submissions/:brokerId
router.get('/:brokerId', (req, res) => {
  const row = getDb().prepare(`${SELECT} WHERE s.broker_id = ?`).get(req.params.brokerId);
  if (!row) return res.status(404).json({ error: 'submission not found' });
  res.json(hydrate(row));
});

/**
 * PATCH /api/submissions/:brokerId
 * Manual update of a broker's removal record (Phase 1 = hand tracking).
 * Body may include: status, listing_url, notes, submitted_at, next_check_date.
 * Status changes are recorded in status_log.
 */
router.patch('/:brokerId', (req, res) => {
  const db = getDb();
  const current = db.prepare('SELECT * FROM submissions WHERE broker_id = ?').get(req.params.brokerId);
  if (!current) return res.status(404).json({ error: 'submission not found' });

  const { status, listing_url, notes, submitted_at, next_check_date, triggered_by } = req.body || {};

  if (status && !STATUSES.includes(status)) {
    return res.status(400).json({ error: `invalid status. Must be one of: ${STATUSES.join(', ')}` });
  }

  // When moving to "submitted" without an explicit date, stamp now and compute
  // the next check date from the broker's recheck window.
  let nextCheck = next_check_date ?? current.next_check_date;
  let submittedAt = submitted_at ?? current.submitted_at;

  if (status === 'submitted' && !submitted_at && !current.submitted_at) {
    submittedAt = new Date().toISOString();
  }
  if ((status === 'confirmed' || status === 'submitted') && !next_check_date) {
    const broker = db.prepare('SELECT recheck_days FROM brokers WHERE id = ?').get(req.params.brokerId);
    const days = broker?.recheck_days || 90;
    nextCheck = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  }

  const update = db.prepare(`
    UPDATE submissions
    SET status = ?, listing_url = ?, notes = ?, submitted_at = ?, next_check_date = ?
    WHERE broker_id = ?
  `);
  update.run(
    status ?? current.status,
    listing_url ?? current.listing_url,
    notes ?? current.notes,
    submittedAt,
    nextCheck,
    req.params.brokerId,
  );

  if (status && status !== current.status) {
    logStatusChange({
      submissionId: current.id,
      oldStatus: current.status,
      newStatus: status,
      triggeredBy: triggered_by || 'manual',
    });
  }

  const updated = db.prepare(`${SELECT} WHERE s.broker_id = ?`).get(req.params.brokerId);
  res.json(hydrate(updated));
});

export default router;
