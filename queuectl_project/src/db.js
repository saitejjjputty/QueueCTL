const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.QUEUECTL_DB || path.join(process.cwd(), 'queue.db');

const db = new Database(DB_PATH);

function init() {
  db.exec(`
  CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    command TEXT NOT NULL,
    state TEXT NOT NULL,
    attempts INTEGER NOT NULL,
    max_retries INTEGER NOT NULL,
    base_backoff REAL NOT NULL,
    next_attempt_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    last_error TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_state_next ON jobs(state, next_attempt_at);
  CREATE TABLE IF NOT EXISTS meta_config (
    key TEXT PRIMARY KEY,
    value TEXT
  );
  `);

  const row = db.prepare("SELECT value FROM meta_config WHERE key='default_max_retries'").get();
  if (!row) {
    db.prepare("INSERT OR REPLACE INTO meta_config(key,value) VALUES(?,?)").run('default_max_retries','3');
  }
  const row2 = db.prepare("SELECT value FROM meta_config WHERE key='default_backoff'").get();
  if (!row2) {
    db.prepare("INSERT OR REPLACE INTO meta_config(key,value) VALUES(?,?)").run('default_backoff','2');
  }
}

module.exports = { db, init };
