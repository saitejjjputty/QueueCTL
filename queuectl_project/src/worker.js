const { claimJob, markCompleted, markFailed } = require('./jobstore');
const { executeCommand } = require('./executor');

let shuttingDown = false;

function installShutdown() {
  if (installShutdown.installed) return;
  process.on('SIGINT', ()=> { console.log('SIGINT received'); shuttingDown = true; });
  process.on('SIGTERM', ()=> { console.log('SIGTERM received'); shuttingDown = true; });
  installShutdown.installed = true;
}

async function workerLoop(workerId, pollInterval=1000) {
  installShutdown();
  console.log(`Worker ${workerId} started`);
  while(!shuttingDown) {
    try {
      const job = claimJob();
      if (!job) {
        await new Promise(r=>setTimeout(r,pollInterval));
        continue;
      }
      console.log(`[${workerId}] picked job ${job.id} command="${job.command}" attempts=${job.attempts}`);
      const res = await executeCommand(job.command);
      if (res.code === 0) {
        console.log(`[${workerId}] job ${job.id} completed`);
        markCompleted(job.id);
      } else {
        console.log(`[${workerId}] job ${job.id} failed code=${res.code} stderr=${res.err}`);
        markFailed(job.id, res.err || `exit:${res.code}`);
      }
    } catch (err) {
      console.error('Worker error', err);
      await new Promise(r=>setTimeout(r,pollInterval));
    }
  }
  console.log(`Worker ${workerId} shutting down gracefully`);
}

module.exports = { workerLoop };
