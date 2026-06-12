import { Router } from 'express';
import { getDb } from '../db.js';

const router = Router();

// GET /api/logs — full action history, newest first. Optional ?limit=.
router.get('/', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 500, 2000);
  const rows = getDb()
    .prepare(`
      SELECT
        l.id,
        l.timestamp,
        l.old_status,
        l.new_status,
        l.triggered_by,
        l.note,
        s.broker_id,
        b.name AS broker_name
      FROM status_log l
      JOIN submissions s ON s.id = l.submission_id
      JOIN brokers b ON b.id = s.broker_id
      ORDER BY l.timestamp DESC, l.id DESC
      LIMIT ?
    `)
    .all(limit);
  res.json(rows);
});

export default router;
