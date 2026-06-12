import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { DB_PATH, BROKERS_PATH } from './paths.js';

let db = null;

export function getDb() {
  if (db) return db;

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  migrate(db);
  seedBrokers(db);
  ensureSubmissionRows(db);
  return db;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS brokers (
      id                TEXT PRIMARY KEY,
      name              TEXT NOT NULL,
      opt_out_url       TEXT,
      search_url        TEXT,
      method            TEXT,
      requires_id       INTEGER DEFAULT 0,
      required_fields   TEXT,
      captcha           INTEGER DEFAULT 0,
      avg_response_days INTEGER,
      recheck_days      INTEGER DEFAULT 90,
      difficulty        TEXT,
      notes             TEXT
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      broker_id       TEXT NOT NULL UNIQUE,
      submitted_at    TEXT,
      method          TEXT,
      status          TEXT NOT NULL DEFAULT 'pending',
      listing_url     TEXT,
      screenshot_path TEXT,
      next_check_date TEXT,
      notes           TEXT,
      FOREIGN KEY (broker_id) REFERENCES brokers(id)
    );

    CREATE TABLE IF NOT EXISTS status_log (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      submission_id INTEGER NOT NULL,
      timestamp     TEXT NOT NULL,
      old_status    TEXT,
      new_status    TEXT NOT NULL,
      triggered_by  TEXT,
      note          TEXT,
      FOREIGN KEY (submission_id) REFERENCES submissions(id)
    );

    CREATE INDEX IF NOT EXISTS idx_status_log_submission
      ON status_log (submission_id);
  `);
}

// Valid statuses for the removal lifecycle.
export const STATUSES = [
  'pending',
  'submitted',
  'verified',
  'confirmed',
  'reappeared',
  'manual_required',
];

function seedBrokers(db) {
  const brokers = JSON.parse(fs.readFileSync(BROKERS_PATH, 'utf8'));
  const upsert = db.prepare(`
    INSERT INTO brokers
      (id, name, opt_out_url, search_url, method, requires_id, required_fields,
       captcha, avg_response_days, recheck_days, difficulty, notes)
    VALUES
      (@id, @name, @opt_out_url, @search_url, @method, @requires_id, @required_fields,
       @captcha, @avg_response_days, @recheck_days, @difficulty, @notes)
    ON CONFLICT(id) DO UPDATE SET
      name=excluded.name,
      opt_out_url=excluded.opt_out_url,
      search_url=excluded.search_url,
      method=excluded.method,
      requires_id=excluded.requires_id,
      required_fields=excluded.required_fields,
      captcha=excluded.captcha,
      avg_response_days=excluded.avg_response_days,
      recheck_days=excluded.recheck_days,
      difficulty=excluded.difficulty,
      notes=excluded.notes
  `);

  const tx = db.transaction((rows) => {
    for (const b of rows) {
      upsert.run({
        id: b.id,
        name: b.name,
        opt_out_url: b.opt_out_url || '',
        search_url: b.search_url || '',
        method: b.method || 'form',
        requires_id: b.requires_id ? 1 : 0,
        required_fields: JSON.stringify(b.required_fields || []),
        captcha: b.captcha ? 1 : 0,
        avg_response_days: b.avg_response_days ?? null,
        recheck_days: b.recheck_days ?? 90,
        difficulty: b.difficulty || 'medium',
        notes: b.notes || '',
      });
    }
  });
  tx(brokers);
}

/**
 * Every broker gets exactly one submission row so the dashboard always shows
 * the full list. ID-required brokers start in the manual queue.
 */
function ensureSubmissionRows(db) {
  const brokers = db.prepare('SELECT id, method, requires_id FROM brokers').all();
  const existing = db.prepare('SELECT broker_id FROM submissions WHERE broker_id = ?');
  const insert = db.prepare(`
    INSERT INTO submissions (broker_id, method, status, next_check_date)
    VALUES (?, ?, ?, NULL)
  `);

  const tx = db.transaction((rows) => {
    for (const b of rows) {
      if (existing.get(b.id)) continue;
      const status = b.requires_id ? 'manual_required' : 'pending';
      insert.run(b.id, b.method, status);
    }
  });
  tx(brokers);
}

export function logStatusChange({ submissionId, oldStatus, newStatus, triggeredBy, note }) {
  getDb()
    .prepare(`
      INSERT INTO status_log (submission_id, timestamp, old_status, new_status, triggered_by, note)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(submissionId, new Date().toISOString(), oldStatus || null, newStatus, triggeredBy || 'system', note || null);
}
