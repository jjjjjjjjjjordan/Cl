import { Router } from 'express';
import { getDb } from '../db.js';

const router = Router();

// GET /api/stats — overview counts for the dashboard header cards.
router.get('/', (req, res) => {
  const db = getDb();

  const byStatus = db
    .prepare('SELECT status, COUNT(*) AS n FROM submissions GROUP BY status')
    .all();

  const counts = Object.fromEntries(byStatus.map((r) => [r.status, r.n]));
  const total = db.prepare('SELECT COUNT(*) AS n FROM brokers').get().n;

  const contacted =
    (counts.submitted || 0) +
    (counts.verified || 0) +
    (counts.confirmed || 0);

  // "Due" = confirmed brokers whose next check date has passed (re-aggregation watch).
  const today = new Date().toISOString().slice(0, 10);
  const due = db
    .prepare(`
      SELECT COUNT(*) AS n FROM submissions
      WHERE next_check_date IS NOT NULL AND next_check_date <= ?
    `)
    .get(today).n;

  res.json({
    total_brokers: total,
    pending: counts.pending || 0,
    submitted: counts.submitted || 0,
    verified: counts.verified || 0,
    confirmed: counts.confirmed || 0,
    reappeared: counts.reappeared || 0,
    manual_required: counts.manual_required || 0,
    contacted,
    due_for_recheck: due,
  });
});

export default router;
