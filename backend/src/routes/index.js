import { Router } from 'express';
import brokers from './brokers.js';
import submissions from './submissions.js';
import profile from './profile.js';
import templates from './templates.js';
import logs from './logs.js';
import stats from './stats.js';
import linkCheck from './linkCheck.js';

const router = Router();

router.use('/brokers', brokers);
router.use('/submissions', submissions);
router.use('/profile', profile);
router.use('/templates', templates);
router.use('/logs', logs);
router.use('/stats', stats);
router.use('/link-check', linkCheck);

export default router;
