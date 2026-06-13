import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Project root is two levels up from backend/src.
export const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

// All three of these can be overridden by environment variables so the same
// code runs identically on a laptop (`npm start`) and inside Docker.
export const CONFIG_PATH =
  process.env.CONFIG_PATH || path.join(PROJECT_ROOT, 'config.yaml');

export const BROKERS_PATH =
  process.env.BROKERS_PATH || path.join(PROJECT_ROOT, 'data', 'brokers.json');

export const DB_PATH =
  process.env.DB_PATH || path.join(PROJECT_ROOT, 'data', 'tracker.db');

export const SCREENSHOT_DIR =
  process.env.SCREENSHOT_DIR || path.join(PROJECT_ROOT, 'data', 'screenshots');

export const LINK_REPORT_PATH =
  process.env.LINK_REPORT_PATH ||
  path.join(PROJECT_ROOT, 'data', 'link-check-report.json');
