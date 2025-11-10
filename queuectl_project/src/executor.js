const { spawn } = require('child_process');

function executeCommand(cmd) {
  return new Promise((resolve) => {
    const child = spawn(cmd, { shell: true, stdio: ['ignore','pipe','pipe'] });
    let out = '', err = '';
    child.stdout.on('data', d => out += d.toString());
    child.stderr.on('data', d => err += d.toString());
    child.on('close', (code) => {
      resolve({code, out, err});
    });
  });
}

module.exports = { executeCommand };
