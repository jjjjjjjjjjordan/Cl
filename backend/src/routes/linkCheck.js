import { Router } from 'express';
import { checkAllBrokers, loadReport } from '../linkChecker.js';

const router = Router();

// A link-check run takes a minute or two, so we run it in the background and let
// the dashboard poll for progress instead of holding a request open.
let state = {
  status: 'idle', // idle | running | done | error
  startedAt: null,
  finishedAt: null,
  progress: { done: 0, total: 0 },
  error: null,
};

// POST /api/link-check/run — kick off a run (no-op if one is already going).
router.post('/run', (req, res) => {
  if (state.status === 'running') {
    return res.status(409).json({ error: 'A link check is already running.', state });
  }

  state = {
    status: 'running',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    progress: { done: 0, total: 0 },
    error: null,
  };

  checkAllBrokers({
    delay: true,
    onProgress: ({ done, total }) => {
      state.progress = { done, total };
    },
  })
    .then(() => {
      state.status = 'done';
      state.finishedAt = new Date().toISOString();
    })
    .catch((err) => {
      state.status = 'error';
      state.error = err.message;
      state.finishedAt = new Date().toISOString();
    });

  res.status(202).json({ status: 'running' });
});

// GET /api/link-check — current run state plus the latest saved report.
router.get('/', (req, res) => {
  res.json({ ...state, report: loadReport() });
});

export default router;
