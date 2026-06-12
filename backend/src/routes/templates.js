import { Router } from 'express';
import { generateTemplate, JURISDICTIONS } from '../templates.js';
import { getDb } from '../db.js';

const router = Router();

// GET /api/templates — list supported jurisdictions.
router.get('/', (req, res) => {
  res.json({ jurisdictions: JURISDICTIONS });
});

/**
 * GET /api/templates/:jurisdiction?broker=spokeo
 * Returns a personalised { subject, body }. If a broker id is supplied we use
 * its display name in the salutation.
 */
router.get('/:jurisdiction', (req, res) => {
  const { jurisdiction } = req.params;
  let brokerName = 'your company';
  if (req.query.broker) {
    const b = getDb().prepare('SELECT name FROM brokers WHERE id = ?').get(req.query.broker);
    if (b) brokerName = b.name;
  }
  try {
    res.json(generateTemplate(jurisdiction, brokerName));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
