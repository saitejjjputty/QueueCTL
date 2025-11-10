#!/usr/bin/env node
const { program } = require('commander');
const { init } = require('./db');
const { createJob, getCounts, listByState, resetDLQ } = require('./jobstore');
const { workerLoop } = require('./worker');
const { v4: uuidv4 } = require('uuid');

init();

program
  .command('enqueue <jobjson>')
  .description('enqueue a job as JSON string')
  .action((jobjson) => {
    try {
      const obj = JSON.parse(jobjson);
      if (!obj.id) obj.id = uuidv4();
      if (!obj.command) { console.error('command required'); process.exit(1); }
      obj.max_retries = obj.max_retries ?? 3;
      obj.base_backoff = obj.base_backoff ?? 2;
      createJob(obj);
      console.log('enqueued', obj.id);
    } catch (e) {
      console.error('invalid json', e.message);
    }
  });

program
  .command('worker start')
  .description('start worker(s)')
  .option('--count <n>', 'number of workers', v=>parseInt(v,10), 1)
  .option('--poll <ms>', 'poll interval ms', v=>parseInt(v,10), 1000)
  .action((opts) => {
    const count = opts.count || 1;
    const poll = opts.poll || 1000;
    for (let i=0;i<count;i++) {
      workerLoop(`w${i+1}`, poll);
    }
  });

program
  .command('status')
  .description('show summary of job states')
  .action(()=> {
    const counts = getCounts();
    console.log('counts:', counts);
  });

program
  .command('list')
  .option('--state <s>', 'state to list', 'pending')
  .action((opts)=> {
    const rows = listByState(opts.state);
    console.table(rows.map(r=>({
      id: r.id, cmd: r.command, state: r.state, attempts: r.attempts, next_attempt_at: r.next_attempt_at, updated_at: r.updated_at
    })));
  });

program
  .command('dlq list')
  .description('list dead jobs')
  .action(()=> {
    const rows = listByState('dead');
    console.table(rows);
  });

program
  .command('dlq retry <id>')
  .description('retry dead job by id')
  .action((id)=> {
    resetDLQ(id);
    console.log('reset job', id);
  });

program.parse(process.argv);
