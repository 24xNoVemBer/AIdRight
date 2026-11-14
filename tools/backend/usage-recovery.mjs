import { readFileSync, writeFileSync, openSync, closeSync, fsyncSync, existsSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, relative, isAbsolute, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';

export const RUN = 'run_ac9074bfef84';
export const WORKSPACE = 'identity:wt2:local:981e36f4-1960-465b-a892-770bbd3cc553';
export const CLI = 'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe';
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const STATE = 'docs/backend/USAGE_RECOVERY_STATE.json';
const EVIDENCE = 'docs/backend/evidence/usage-recovery-';
const CHECKPOINTS = ['docs/mobile/ORCA_RUN_STATE.md', 'docs/mobile/ORCA_TASK_LEDGER.md',
  'docs/backend/BACKEND_EXECUTION_STATE.md', 'docs/backend/BACKEND_TASK_LEDGER.md'];
const sha = data => createHash('sha256').update(data).digest('hex');
const requireSafe = (ok, reason) => { if (!ok) throw new Error(reason); };
const json = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));

// Never follow symlinks/junctions to evidence or source outside this checkout.
function scoped(root, path) {
  requireSafe(typeof path === 'string' && path.length > 0 && !isAbsolute(path) &&
    !path.split(/[\\/]/).some(p => p === '..' || p === '.' || p.includes(':')), 'unsafe relative path');
  const target = resolve(root, path);
  const parts = relative(root, target).split(/[\\/]/);
  let cursor = root;
  for (const part of parts) {
    cursor = join(cursor, part);
    if (existsSync(cursor)) requireSafe(!lstatSync(cursor).isSymbolicLink(), 'symlink/junction refused');
  }
  requireSafe(!relative(realpathSync(root), existsSync(target) ? realpathSync(target) : target).startsWith('..'), 'path outside checkout');
  return target;
}
const hashFile = (root, path) => sha(readFileSync(scoped(root, path)));

export function buildIdentity(root) {
  const checkpoints = Object.fromEntries(CHECKPOINTS.map(path => [path, hashFile(root, path)]));
  const sources = {};
  const ignored = new Set(['node_modules', '.expo', '.cache', 'dist', 'playwright-report', 'test-results', '.git']);
  function scan(path) {
    const full = scoped(root, path);
    if (!existsSync(full)) return;
    if (lstatSync(full).isDirectory()) {
      for (const name of readdirSync(full).sort()) if (!ignored.has(name)) scan(`${path}/${name}`);
    } else sources[path] = hashFile(root, path);
  }
  for (const path of ['mobile', 'web', 'tools', 'src', 'config', 'configs', 'design', 'tasks', 'docs/contracts', 'docs/modules']) scan(path);
  for (const name of readdirSync(root).sort()) {
    if (lstatSync(join(root, name)).isFile()) scan(name);
  }
  requireSafe(sources['mobile/App.tsx'] && sources['mobile/package.json'], 'missing application source');
  const git = {};
  for (const path of ['.git/HEAD', '.git/index', '.git/packed-refs']) git[path] = existsSync(scoped(root, path)) ? hashFile(root, path) : null;
  requireSafe(git['.git/HEAD'] && git['.git/index'], 'missing Git identity');
  const head = readFileSync(scoped(root, '.git/HEAD'), 'utf8').trim();
  if (head.startsWith('ref: ')) {
    const ref = `.git/${head.slice(5)}`;
    requireSafe(ref.startsWith('.git/refs/heads/'), 'unexpected Git ref');
    git[ref] = existsSync(scoped(root, ref)) ? hashFile(root, ref) : null;
    requireSafe(git[ref] || git['.git/packed-refs'], 'missing Git branch ref');
  }
  return { checkpoints, sources, git };
}

export function orca(args) {
  const result = JSON.parse(execFileSync(CLI, [...args, '--json'], {
    cwd: ROOT, encoding: 'utf8', windowsHide: true, timeout: 20000, maxBuffer: 4_000_000,
  }));
  requireSafe(result.ok === true, 'Orca did not confirm success');
  return result;
}
export function observeLive() {
  const run = orca(['orchestration', 'run-show', '--id', RUN, '--full']).result.run;
  const workspace = orca(['worktree', 'show', '--worktree', WORKSPACE]).result.worktree;
  const tasks = orca(['orchestration', 'task-list', '--run', RUN, '--brief']).result.tasks;
  const workers = [];
  let cursor;
  const seen = new Set();
  do {
    const args = ['orchestration', 'worker-list', '--run', RUN, '--limit', '100'];
    if (cursor) args.push('--cursor', cursor);
    const page = orca(args).result;
    requireSafe(Array.isArray(page.workers) && !page.truncated, 'incomplete worker observation');
    workers.push(...page.workers);
    cursor = page.nextCursor;
    requireSafe(!cursor || !seen.has(cursor), 'repeated worker cursor');
    if (cursor) seen.add(cursor);
  } while (cursor);
  return { run, workspace, tasks, workers };
}
function evidence(root, item) {
  requireSafe(item?.path?.startsWith(EVIDENCE) && /^[a-f0-9]{64}$/.test(item.sha256), 'missing scoped evidence');
  requireSafe(hashFile(root, item.path) === item.sha256, 'changed evidence hash');
  return json(scoped(root, item.path));
}
function validate(root, state, observe) {
  requireSafe(state.schemaVersion === 1 && state.status === 'SAFE_PAUSED_USAGE_LIMIT' &&
    state.quota === 'CONFIRMED_USAGE_LIMIT', 'ACTIVE / NOT_PAUSED or unconfirmed quota');
  requireSafe(state.workspace === WORKSPACE && state.runId === RUN, 'wrong workspace or Run');
  requireSafe(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(state.pauseEpoch), 'missing unique UUID pause epoch');
  requireSafe(state.vr08Accepted === true && state.backendActivated === true && state.completed === false, 'pre-VR08, inactive backend or completed');
  requireSafe(Number.isFinite(Date.parse(state.pausedAt)), 'missing pause time');
  requireSafe(isDeepStrictEqual(state.snapshot, buildIdentity(root)), 'missing, incomplete or changed checkpoint/source/Git snapshot');
  const quota = evidence(root, state.quotaEvidence);
  requireSafe(quota.provider === 'codex' && quota.kind === 'CONFIRMED_USAGE_LIMIT' && quota.taskId && quota.dispatchId &&
    Number.isFinite(Date.parse(quota.observedAt)) && Date.parse(quota.observedAt) <= Date.parse(state.pausedAt), 'unconfirmed Codex quota evidence');
  requireSafe(quota.rawError?.path?.startsWith(EVIDENCE) && hashFile(root, quota.rawError.path) === quota.rawError.sha256, 'missing raw quota error');
  requireSafe(/(?:usage limit|quota (?:exceeded|exhausted)|usage_limit_reached)/i.test(readFileSync(scoped(root, quota.rawError.path), 'utf8')), 'not a recognized usage-limit error');
  const settled = evidence(root, state.settlementEvidence);
  requireSafe(settled.vr08Accepted === true && settled.backendActivated === true && settled.completed === false &&
    settled.noWriteOwnershipConflict === true && settled.allWorkersSettled === true &&
    Array.isArray(settled.taskIds) && settled.taskIds.length > 0 && Array.isArray(settled.dispatchIds) &&
    settled.testState?.length > 0, 'incomplete PM settlement/test evidence');
  requireSafe(settled.taskIds.includes(quota.taskId) && settled.dispatchIds.includes(quota.dispatchId), 'quota event outside settled pause');
  const live = observe();
  requireSafe(live.workspace?.identity?.key === WORKSPACE.slice(9) &&
    resolve(live.workspace.path) === resolve(root), 'changed workspace identity');
  for (const key of ['id', 'coordinator_handle', 'consumer_generation', 'legacy', 'created_at']) {
    requireSafe(state.binding?.[key] !== undefined && state.binding[key] === live.run?.[key], `changed Run binding: ${key}`);
  }
  requireSafe(live.run.id === RUN && typeof live.run.coordinator_handle === 'string' && live.run.coordinator_handle.length > 0, 'missing bound primary');
  requireSafe(Array.isArray(live.tasks) && live.tasks.some(t => t.id === 'task_b20d1e7d8e2e' && t.status === 'completed'), 'VR08 runtime gate not complete');
  requireSafe(!live.tasks.some(t => /^BR.?08/i.test(t.title ?? '') && t.status === 'completed'), 'backend completed; disable automation');
  requireSafe(settled.taskIds.every(id => live.tasks.some(t => t.id === id)), 'missing saved tasks');
  requireSafe(Array.isArray(live.workers) && live.workers.every(w =>
    ['succeeded', 'failed', 'stopped'].includes(w.state) && w.liveness === 'exited' && w.terminalState === 'released'), 'unsettled, unknown or conflicting worker');
  requireSafe(settled.dispatchIds.every(id => live.workers.some(w => w.dispatchId === id)), 'missing saved dispatches');
  return live;
}
function exclusive(path, value) {
  const fd = openSync(path, 'wx');
  try { writeFileSync(fd, `${JSON.stringify(value, null, 2)}\n`); fsyncSync(fd); } finally { closeSync(fd); }
}

export function recover({ root = ROOT, mode, observe = observeLive, notify } = {}) {
  let consumedPath;
  try {
    requireSafe(mode === 'precheck' || mode === 'deliver', 'invalid recovery mode');
    const bytes = readFileSync(scoped(root, STATE));
    const state = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    validate(root, state, observe);
    const marker = `${EVIDENCE}attempt-${state.pauseEpoch}`;
    const reservationPath = scoped(root, `${marker}.json`);
    const reservation = { status: 'RESERVED', pauseEpoch: state.pauseEpoch, stateHash: sha(bytes),
      runId: RUN, binding: state.binding, reservedAt: new Date().toISOString() };
    if (mode === 'precheck') {
      requireSafe(sha(readFileSync(scoped(root, STATE))) === sha(bytes) &&
        isDeepStrictEqual(state.snapshot, buildIdentity(root)), 'pause or source changed during precheck');
      exclusive(reservationPath, reservation);
      return { status: 'RESERVED', pauseEpoch: state.pauseEpoch };
    }
    const saved = json(reservationPath);
    requireSafe(saved.status === 'RESERVED' && saved.pauseEpoch === state.pauseEpoch && saved.stateHash === sha(bytes) &&
      saved.runId === RUN && isDeepStrictEqual(saved.binding, state.binding), 'not this eligible reservation');
    // Consumption precedes delivery: crashes and ambiguous sends require manual reconciliation, never a retry.
    const consumed = scoped(root, `${marker}-consumed.json`);
    exclusive(consumed, { ...reservation, status: 'CONSUMED_SAFE_PAUSED', consumedAt: new Date().toISOString() });
    consumedPath = consumed;
    // Reconcile once more immediately before the only notification, without consuming mail.
    validate(root, state, observe);
    requireSafe(sha(readFileSync(scoped(root, STATE))) === sha(bytes), 'pause changed before send');
    const body = `Codex responded at ${new Date().toISOString()}; availability proven only at this instant. Pause epoch ${state.pauseEpoch} remains SAFE_PAUSED_USAGE_LIMIT. No takeover or dispatch occurred. Bound primary must independently recheck availability, all four checkpoints, Git/source identity, actual tasks/dispatches and file ownership before resuming existing work; if primary is gone or unwakeable, manual resume is required. Reservation: ${marker}.json.`;
    const receipt = notify ? notify(body) : orca(['orchestration', 'send', '--to', `run:${RUN}`,
      '--type', 'status', '--subject', 'Codex availability observed; guarded resume review required', '--body', body]);
    requireSafe(receipt?.ok === true, 'notification not acknowledged');
    exclusive(scoped(root, `${marker}-delivery.json`), { status: 'NOTIFIED_SAFE_PAUSED', observedAt: new Date().toISOString(), receipt });
    return { status: 'NOTIFIED_SAFE_PAUSED', receipt };
  } catch (error) {
    const result = { status: consumedPath ? 'FAILED_SAFE_PAUSED' : 'SKIPPED', reason: error.message };
    if (consumedPath) {
      try { exclusive(`${consumedPath}.failure.json`, result); } catch { /* Consumed marker still blocks retries. */ }
    }
    return result;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  if (mode === 'snapshot') {
    // Read-only candidate; the PM saves evidence and arms STATE separately, as the final operation.
    const candidate = { snapshot: buildIdentity(ROOT), observations: observeLive(), capturedAt: new Date().toISOString() };
    const path = `${EVIDENCE}snapshot-candidate.json`;
    writeFileSync(scoped(ROOT, path), `${JSON.stringify(candidate, null, 2)}\n`);
    console.log(JSON.stringify({ status: 'CANDIDATE_ONLY_NOT_ARMED', path, capturedAt: candidate.capturedAt,
      binding: candidate.observations.run, sourceFiles: Object.keys(candidate.snapshot.sources).length }, null, 2));
  } else {
    const result = recover({ mode });
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.status === 'RESERVED' || result.status === 'NOTIFIED_SAFE_PAUSED' ? 0 : 1;
  }
}
