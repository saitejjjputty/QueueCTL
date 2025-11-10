# QueueCTL

Minimal CLI-based background job queue system (Node.js starter implementation).

## What this zip contains
- A working Node.js CLI app implementing the assignment requirements:
  - Enqueue jobs
  - Multiple workers (spawned within a process)
  - Retry with exponential backoff
  - Dead Letter Queue (DLQ)
  - Persistent storage using SQLite (`queue.db` created at runtime)
  - Graceful shutdown
  - CLI commands and example test script

## Requirements
- Node.js v18+ (tested conceptually)
- `npm install` to install dependencies listed in `package.json`
- `bash` to run the included test script

## Setup
```bash
# extract the zip and then:
cd queuectl_project
npm install
```

## Core commands (examples)
```bash
# enqueue a successful job
node src/cli.js enqueue '{"id":"ok1","command":"echo hello && exit 0","max_retries":3,"base_backoff":2}'

# enqueue a failing job
node src/cli.js enqueue '{"id":"bad1","command":"bash -c "exit 1"","max_retries":2,"base_backoff":2}'

# start workers (in a terminal)
node src/cli.js worker start --count 2

# check status
node src/cli.js status

# list pending
node src/cli.js list --state pending

# list dead jobs (DLQ)
node src/cli.js dlq list

# retry a dead job
node src/cli.js dlq retry bad1
```

## Test script
Run the included test flow which enqueues sample jobs, starts a worker in background, waits, then shows status:
```bash
bash scripts/test_flow.sh
```

## Architecture & Decisions
- Persistence: SQLite (embedded) chosen for durability and transaction support.
- Claiming jobs: atomic UPDATE within a transaction to avoid duplicate processing.
- Backoff: `delay = base_backoff ** attempts` (attempts increments on each failure). After exceeding `max_retries`, job moves to `dead`.
- Workers: Each worker loop claims one job at a time, executes using the system shell, and updates job state.

## Files
- `src/` - source code (CLI, DB init, jobstore, worker, executor)
- `scripts/test_flow.sh` - basic test flow
- `README.md` - this file
- `package.json` - for npm install

## Notes / Next steps
- Add logging to files (Winston), tests (Jest), job timeouts, and output persistence for full production readiness.
- The zip intentionally excludes node_modules and `queue.db` to keep size small.

