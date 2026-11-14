// Bounded coordinator CLI call; no scheduler, polling, retries or shell parsing.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const args = JSON.parse(readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''));
const verbs = new Set(['task-create', 'worker-start', 'task-list', 'worker-show']);
if (!Array.isArray(args) || !args.every(value => typeof value === 'string') ||
    args[0] !== 'orchestration' || !verbs.has(args[1]) ||
    args[args.indexOf('--run') + 1] !== 'run_ac9074bfef84' ||
    args.includes('--on') || args.includes('--environment')) {
  throw new Error('Only explicitly scoped local First AIde coordinator calls are allowed');
}
try {
  process.stdout.write(execFileSync(
    'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe',
    args,
    { encoding: 'utf8', windowsHide: true, timeout: 120_000, maxBuffer: 2_000_000 },
  ));
} catch (error) {
  if (error.stdout) process.stdout.write(String(error.stdout));
  if (error.stderr) process.stderr.write(String(error.stderr));
  process.exitCode = 1;
}
