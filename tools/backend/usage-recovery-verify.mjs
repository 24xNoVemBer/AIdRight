import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { ROOT, WORKSPACE, orca } from './usage-recovery.mjs';

const records = [];
function run(args, expectedExit) {
  const result = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', windowsHide: true });
  records.push({ command: [process.execPath, ...args], exit: result.status, stdout: result.stdout, stderr: result.stderr });
  assert.equal(result.status, expectedExit, `${args.join(' ')}: ${result.stderr}`);
  return result.stdout;
}
let failure;
let finalConfiguration;
try {
  run(['--test', 'tools/backend/tests/usage-recovery.test.mjs'], 0);
  for (const file of ['usage-recovery.mjs', 'usage-recovery-automation.mjs', 'usage-recovery-verify.mjs']) {
    run(['--check', `tools/backend/${file}`], 0);
  }
  for (const mode of ['precheck', 'deliver']) {
    const result = JSON.parse(run(['tools/backend/usage-recovery.mjs', mode], 1));
    assert.equal(result.status, 'SKIPPED');
    assert.match(result.reason, /ACTIVE/);
  }
  if (process.argv[2] === '--final') {
    const id = '3bf8efcd-a070-4f65-83a5-1ff55101c9c6';
    const show = orca(['automations', 'show', id]);
    const runs = orca(['automations', 'runs', '--id', id]);
    const workspace = orca(['worktree', 'show', '--worktree', WORKSPACE]);
    const row = show.result.automation;
    assert.equal(row.enabled, true);
    assert.equal(row.workspaceId, workspace.result.worktree.id);
    assert.equal(workspace.result.worktree.identity.key, WORKSPACE.slice(9));
    assert.equal(row.workspaceMode, 'existing');
    assert.equal(row.timezone, 'Asia/Ho_Chi_Minh');
    assert.equal(row.rrule, 'FREQ=DAILY;BYHOUR=4;BYMINUTE=15');
    assert.equal(row.agentId, 'codex');
    assert.equal(row.extraAgentArgs, '--model gpt-6.1-sol');
    assert.equal(row.reuseSession, false);
    assert.equal(row.missedRunGraceMinutes, 1);
    assert.equal(row.precheck.command, 'node "D:/project/First_AIde/tools/backend/usage-recovery.mjs" precheck');
    assert.equal(row.precheck.timeoutSeconds, 120);
    assert.ok(row.nextRunAt > Date.now());
    finalConfiguration = { automationId: id, enabled: row.enabled, trigger: 'daily 04:15', timezone: row.timezone,
      nextRunAt: row.nextRunAt, nextRunUTC: new Date(row.nextRunAt).toISOString(),
      nextRunLocal: new Intl.DateTimeFormat('sv-SE', { timeZone: row.timezone, dateStyle: 'short', timeStyle: 'long' }).format(row.nextRunAt),
      missedRunGraceMinutes: row.missedRunGraceMinutes, runCount: runs.result.runs.length, show, runs, workspace };
    writeFileSync(join(ROOT, 'docs/backend/evidence/usage-recovery-final.json'), `${JSON.stringify(finalConfiguration, null, 2)}\n`);
  }
} catch (error) { failure = error.message; }
const result = { verifiedAt: new Date().toISOString(), status: failure ? 'FAIL' : 'PASS', failure, records,
  runNow: 'NOT_RUN: RunNow bypasses precheck; actual ACTIVE guard verified directly without launching another model session.' };
writeFileSync(join(ROOT, 'docs/backend/evidence/usage-recovery-verification.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({ status: result.status, verifiedAt: result.verifiedAt, failure,
  commands: records.map(({ command, exit }) => ({ command, exit })), runNow: result.runNow,
  finalConfiguration: finalConfiguration ? { automationId: finalConfiguration.automationId, enabled: finalConfiguration.enabled,
    trigger: finalConfiguration.trigger, timezone: finalConfiguration.timezone, nextRunUTC: finalConfiguration.nextRunUTC,
    nextRunLocal: finalConfiguration.nextRunLocal, runCount: finalConfiguration.runCount } : undefined }, null, 2));
process.exitCode = failure ? 1 : 0;
