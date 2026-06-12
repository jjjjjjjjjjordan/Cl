import { Router } from 'express';
import { getDb } from '../db.js';

const router = Router();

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

// GET /api/brokers — full broker catalog.
router.get('/', (req, res) => {
  const rows = getDb().prepare('SELECT * FROM brokers ORDER BY name').all();
  res.json(rows.map(hydrate));
});

// GET /api/brokers/:id
router.get('/:id', (req, res) => {
  const row = getDb().prepare('SELECT * FROM brokers WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'broker not found' });
  res.json(hydrate(row));
});

export default router;
