#!/usr/bin/env bash
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
echo "Removing existing DB..."
rm -f queue.db
echo "Enqueueing jobs..."
node src/cli.js enqueue '{"id":"ok1","command":"echo ok1 && exit 0","max_retries":3,"base_backoff":2}'
node src/cli.js enqueue '{"id":"bad1","command":"bash -c "exit 1"","max_retries":2,"base_backoff":2}'
node src/cli.js enqueue '{"id":"bad2","command":"bash -c "exit 1"","max_retries":1,"base_backoff":2}'
echo "Starting worker in background..."
node src/cli.js worker start --count 2 &
WORKER_PID=$!
echo "Worker PID: $WORKER_PID"
# give worker some time to process retries
sleep 8
echo "Status after processing:"
node src/cli.js status
echo "DLQ list:"
node src/cli.js dlq list
echo "Stopping worker..."
kill $WORKER_PID || true
echo "Done"
