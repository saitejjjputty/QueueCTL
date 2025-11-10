const { db } = require('./db');

function nowSec() { return Math.floor(Date.now()/1000); }

function createJob(job) {
  const stmt = db.prepare(`INSERT INTO jobs (id,command,state,attempts,max_retries,base_backoff,created_at,updated_at)
    VALUES(@id,@command,@state,@attempts,@max_retries,@base_backoff,@created_at,@updated_at)`);
  stmt.run({
    id: job.id,
    command: job.command,
    state: 'pending',
    attempts: job.attempts || 0,
    max_retries: job.max_retries,
    base_backoff: job.base_backoff,
    created_at: nowSec(),
    updated_at: nowSec()
  });
}

function getCounts() {
  const rows = db.prepare(`SELECT state, count(*) as c FROM jobs GROUP BY state`).all();
  const res = {};
  rows.forEach(r => res[r.state]=r.c);
  return res;
}

function listByState(state) {
  return db.prepare(`SELECT * FROM jobs WHERE state = ? ORDER BY created_at LIMIT 100`).all(state);
}

function claimJob() {
  const now = nowSec();
  const txn = db.transaction(() => {
    const job = db.prepare(`SELECT id FROM jobs WHERE state='pending' AND (next_attempt_at IS NULL OR next_attempt_at <= ?) ORDER BY created_at LIMIT 1`).get(now);
    if (!job) return null;
    const r = db.prepare(`UPDATE jobs SET state='processing', updated_at=? WHERE id=? AND state='pending'`).run(now, job.id);
    if (r.changes === 1) {
      return db.prepare(`SELECT * FROM jobs WHERE id = ?`).get(job.id);
    }
    return null;
  });
  return txn();
}

function markCompleted(id) {
  const now = nowSec();
  db.prepare(`UPDATE jobs SET state='completed', updated_at=? WHERE id=?`).run(now,id);
}

function markFailed(id, lastError) {
  const now = nowSec();
  const job = db.prepare(`SELECT attempts, max_retries, base_backoff FROM jobs WHERE id = ?`).get(id);
  if (!job) return;
  const attempts = job.attempts + 1;
  if (attempts > job.max_retries) {
    db.prepare(`UPDATE jobs SET state='dead', attempts=?, updated_at=?, last_error=? WHERE id=?`).run(attempts, now, lastError, id);
  } else {
    const delay = Math.pow(job.base_backoff, attempts);
    const next = now + Math.floor(delay);
    db.prepare(`UPDATE jobs SET state='pending', attempts=?, next_attempt_at=?, updated_at=?, last_error=? WHERE id=?`).run(attempts, next, now, lastError, id);
  }
}

function resetDLQ(id) {
  const now = nowSec();
  db.prepare(`UPDATE jobs SET state='pending', attempts=0, next_attempt_at=NULL, updated_at=? WHERE id=?`).run(now, id);
}

module.exports = { createJob, getCounts, listByState, claimJob, markCompleted, markFailed, resetDLQ };
