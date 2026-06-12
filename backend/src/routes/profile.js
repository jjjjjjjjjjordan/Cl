import { Router } from 'express';
import { publicConfig, reloadConfig } from '../config.js';

const router = Router();

// GET /api/profile — redacted view of config.yaml (read-only; edit the file).
router.get('/', (req, res) => {
  try {
    res.json(publicConfig());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/profile/reload — re-read config.yaml after the user edits it.
router.post('/reload', (req, res) => {
  try {
    reloadConfig();
    res.json(publicConfig());
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
