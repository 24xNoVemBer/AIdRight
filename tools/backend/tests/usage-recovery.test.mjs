import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { buildIdentity, recover, RUN, WORKSPACE } from '../usage-recovery.mjs';

// These tests catch unsafe launch/delivery, duplicate attempts, and authority mutations.
const digest = text => createHash('sha256').update(text).digest('hex');
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'first-aide-recovery-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (path, value) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof value === 'string' ? value : JSON.stringify(value));
  };
  for (const path of ['docs/mobile/ORCA_RUN_STATE.md', 'docs/mobile/ORCA_TASK_LEDGER.md',
    'docs/backend/BACKEND_EXECUTION_STATE.md', 'docs/backend/BACKEND_TASK_LEDGER.md']) put(path, 'saved safe pause');
  put('mobile/App.tsx', 'source'); put('mobile/package.json', '{}');
  put('.git/HEAD', 'ref: refs/heads/example\n'); put('.git/refs/heads/example', '1234567890abcdef');
  put('.git/index', 'index');
  const binding = { id: RUN, coordinator_handle: 'term_primary', consumer_generation: 1, legacy: 0,
    created_at: '2026-11-12T18:02:37Z' };
  const live = { run: { ...binding, updated_at: '2026-11-12T18:02:37Z' },
    workspace: { identity: { key: WORKSPACE.slice(9) }, path: root, git: { head: '1234567890abcdef', branch: 'refs/heads/example' } },
    tasks: [{ id: 'task_b20d1e7d8e2e', status: 'completed' }, { id: 'task_98e9ec665b1e', status: 'blocked' }],
    workers: [{ dispatchId: 'ctx_backend', taskId: 'task_98e9ec665b1e', state: 'stopped', liveness: 'exited', terminalState: 'released' }] };
  put('docs/backend/evidence/usage-recovery-error.txt', 'Codex usage limit reached; try again later');
  put('docs/backend/evidence/usage-recovery-quota.json', { provider: 'codex', kind: 'CONFIRMED_USAGE_LIMIT',
    observedAt: '2026-11-14T00:00:00Z', taskId: 'task_98e9ec665b1e', dispatchId: 'ctx_backend',
    rawError: { path: 'docs/backend/evidence/usage-recovery-error.txt', sha256: digest('Codex usage limit reached; try again later') } });
  put('docs/backend/evidence/usage-recovery-pm.json', { vr08Accepted: true, backendActivated: true,
    completed: false, noWriteOwnershipConflict: true, allWorkersSettled: true,
    taskIds: ['task_98e9ec665b1e'], dispatchIds: ['ctx_backend'], testState: 'partial; failures preserved' });
  const state = { schemaVersion: 1, status: 'SAFE_PAUSED_USAGE_LIMIT', quota: 'CONFIRMED_USAGE_LIMIT',
    workspace: WORKSPACE, runId: RUN, pauseEpoch: '00000000-0000-4000-8000-000000000001',
    pausedAt: '2026-11-14T00:01:00Z', binding, vr08Accepted: true, backendActivated: true,
    completed: false, snapshot: buildIdentity(root),
    quotaEvidence: { path: 'docs/backend/evidence/usage-recovery-quota.json', sha256: digest(readFileSync(join(root, 'docs/backend/evidence/usage-recovery-quota.json'))) },
    settlementEvidence: { path: 'docs/backend/evidence/usage-recovery-pm.json', sha256: digest(readFileSync(join(root, 'docs/backend/evidence/usage-recovery-pm.json'))) } };
  const save = () => put('docs/backend/USAGE_RECOVERY_STATE.json', state);
  save();
  const notifications = [];
  const options = { root, observe: () => structuredClone(live), notify: body => { notifications.push(body); return { ok: true, result: { message: { id: 'msg_actual_receipt' } } }; } };
  return { root, put, state, live, save, options, notifications };
}

test('active skips without reading Orca or making a model request', t => {
  const f = fixture(t); f.state.status = 'ACTIVE'; f.state.quota = 'UNKNOWN'; f.save();
  let observed = false;
  assert.equal(recover({ ...f.options, mode: 'precheck', observe: () => { observed = true; } }).status, 'SKIPPED');
  assert.equal(observed, false); assert.equal(f.notifications.length, 0);
});
for (const [name, change] of [
  ['missing snapshot', f => delete f.state.snapshot],
  ['incomplete checkpoint', f => delete f.state.snapshot.checkpoints['docs/backend/BACKEND_TASK_LEDGER.md']],
  ['wrong Run', f => f.state.runId = 'run_wrong'],
  ['changed binding', f => f.live.run.coordinator_handle = 'term_other'],
  ['changed generation', f => f.live.run.consumer_generation = 2],
  ['backend pre VR08', f => f.state.vr08Accepted = false],
  ['VR08 runtime pending', f => f.live.tasks[0].status = 'pending'],
  ['completed', f => f.state.completed = true],
  ['live worker conflict', f => f.live.workers[0].liveness = 'live'],
  ['unknown historical worker', f => f.live.workers[0].liveness = 'unverifiable'],
  ['changed checkpoint', f => f.put('docs/mobile/ORCA_RUN_STATE.md', 'new work')],
  ['changed source', f => f.put('mobile/App.tsx', 'changed')],
  ['new source file', f => f.put('mobile/src/new.ts', 'changed')],
  ['changed Git identity', f => f.put('.git/index', 'changed')],
  ['path escape', f => f.state.quotaEvidence.path = '../outside.json'],
  ['missing quota proof', f => f.state.quotaEvidence = null],
  ['unrelated quota event', f => {
    const path = 'docs/backend/evidence/usage-recovery-quota.json';
    const proof = JSON.parse(readFileSync(join(f.root, path)));
    proof.dispatchId = 'ctx_unrelated'; f.put(path, proof);
    f.state.quotaEvidence.sha256 = digest(readFileSync(join(f.root, path)));
  }],
]) test(`${name} refuses reservation and notification`, t => {
  const f = fixture(t); change(f); f.save();
  assert.equal(recover({ ...f.options, mode: 'precheck' }).status, 'SKIPPED');
  assert.equal(f.notifications.length, 0);
  assert.equal(readdirSync(join(f.root, 'docs/backend/evidence')).some(p => p.includes('-attempt-')), false);
});
test('eligible safe pause reserves once, delivers once, leaves authority and pause unchanged', t => {
  const f = fixture(t); const before = JSON.stringify(f.live);
  assert.equal(recover({ ...f.options, mode: 'precheck' }).status, 'RESERVED');
  assert.equal(recover({ ...f.options, mode: 'precheck' }).status, 'SKIPPED');
  const result = recover({ ...f.options, mode: 'deliver' });
  assert.equal(result.status, 'NOTIFIED_SAFE_PAUSED');
  assert.equal(result.receipt.result.message.id, 'msg_actual_receipt');
  assert.equal(recover({ ...f.options, mode: 'deliver' }).status, 'SKIPPED');
  assert.equal(f.notifications.length, 1);
  assert.equal(JSON.stringify(f.live), before);
  assert.equal(JSON.parse(readFileSync(join(f.root, 'docs/backend/USAGE_RECOVERY_STATE.json'))).status, 'SAFE_PAUSED_USAGE_LIMIT');
});
test('RunNow cannot reserve; prompt guard requires prior precheck reservation', t => {
  const f = fixture(t);
  assert.equal(recover({ ...f.options, mode: 'deliver' }).status, 'SKIPPED');
  assert.equal(f.notifications.length, 0);
});
test('failed actual send consumes attempt permanently without claiming delivered or retrying', t => {
  const f = fixture(t); recover({ ...f.options, mode: 'precheck' });
  let sends = 0;
  const opts = { ...f.options, mode: 'deliver', notify: () => { sends++; throw new Error('transport failure; unknown delivery'); } };
  assert.equal(recover(opts).status, 'FAILED_SAFE_PAUSED');
  assert.equal(recover(opts).status, 'SKIPPED'); assert.equal(sends, 1);
});
test('source change after reservation prevents delivery', t => {
  const f = fixture(t); recover({ ...f.options, mode: 'precheck' });
  f.put('mobile/App.tsx', 'new edits');
  assert.equal(recover({ ...f.options, mode: 'deliver' }).status, 'SKIPPED');
  assert.equal(f.notifications.length, 0);
});
