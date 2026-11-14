// Only the named First AIde automation; native argv avoids PowerShell JSON/quote stripping.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { orca, ROOT, WORKSPACE } from './usage-recovery.mjs';

const NAME = 'First AIde safe Codex recovery 04:15';
const RECEIPT = join(ROOT, 'docs/backend/evidence/usage-recovery-automation-create.json');
const prompt = `You are a finite Codex availability probe and messenger for First AIde, never its coordinator. Your response proves availability only now, not a reset time or remaining percentage.
FIRST read D:/project/First_AIde/docs/backend/USAGE_RECOVERY_STATE.json. If status is not SAFE_PAUSED_USAGE_LIMIT, quota is not CONFIRMED_USAGE_LIMIT, VR08/backend activation is not true, or completed is not false, return SKIPPED and end without mail or dispatch.
Otherwise run exactly: node "D:/project/First_AIde/tools/backend/usage-recovery.mjs" deliver
This helper repeats checkpoint/source/Git, confirmed quota evidence, current Run binding, settled-worker and reservation checks; it consumes only the precheck reservation before at most one notification to run:run_ac9074bfef84. If SKIPPED or FAILED_SAFE_PAUSED, preserve it and end. Do not run precheck yourself, create or change any reservation, retry delivery, reset markers, edit recovery state, or claim RESUMED. Only a NOTIFIED_SAFE_PAUSED receipt establishes notification submission; it does not establish primary wake or resumed work.
RunNow bypasses Orca precheck and cannot create an eligible reservation. Do not make up a pause event to test. No product/checkpoint/ledger edits, Git operations, mailbox check/inbox, run-create/run-use, dispatch/task-update/worker-start/stop, new Run/worktree, permission bypass, model/account substitution or authority transfer. Honor permission prompts; if blocked, end SAFE_PAUSED and report the real error.
The existing bound primary alone must freshly reverify availability, all four mobile/backend checkpoints and ledgers, Git/source identity, actual task/dispatch state and write ownership before ordinary work. A changed binding fails closed. If primary is gone or unwakeable, remain SAFE_PAUSED with manual resume required. Return only the actual helper result and stop.`;
const config = ['--name', NAME, '--trigger', 'daily', '--time', '04:15', '--timezone', 'Asia/Ho_Chi_Minh',
  '--workspace', WORKSPACE, '--provider', 'codex', '--fresh-session', '--extra-agent-args=--model gpt-6.1-sol',
  '--precheck', 'node "D:/project/First_AIde/tools/backend/usage-recovery.mjs" precheck',
  '--precheck-timeout', '120', '--missed-run-grace-minutes', '1', '--prompt', prompt, '--disabled'];

function save(name, value) {
  writeFileSync(join(ROOT, `docs/backend/evidence/usage-recovery-${name}.json`), `${JSON.stringify(value, null, 2)}\n`);
}
function call(name, args) {
  save(`${name}-request`, { args, requestedAt: new Date().toISOString() });
  try {
    const receipt = orca(args);
    save(name, receipt);
    return receipt;
  } catch (error) {
    save(`${name}-error`, { message: error.message, stdout: error.stdout?.toString(), stderr: error.stderr?.toString() });
    throw error; // Unknown mutation outcome: inspect list/show; never retry blindly.
  }
}
function automation(receipt) { return receipt.result.automation ?? receipt.result.item; }
function storedId() {
  if (!existsSync(RECEIPT)) throw new Error('Missing create receipt; inspect list before any mutation');
  const row = automation(JSON.parse(readFileSync(RECEIPT, 'utf8')));
  if (!row?.id || row.name !== NAME) throw new Error('Unrecognized scoped create receipt');
  return row.id;
}
const mode = process.argv[2];
let result;
if (mode === 'configure-disabled') {
  const list = call('automation-list-before', ['automations', 'list']);
  const matches = list.result.automations.filter(row => row.name === NAME);
  if (matches.length) throw new Error('Existing named automation found; inspect and reuse exact target, never blindly create/edit');
  result = call('automation-create', ['automations', 'create', ...config]);
} else if (['show', 'runs', 'enable', 'disable'].includes(mode)) {
  const id = storedId();
  const shown = call('automation-inspect', ['automations', 'show', id]);
  const row = automation(shown);
  const workspace = orca(['worktree', 'show', '--worktree', WORKSPACE]).result.worktree;
  if (row?.name !== NAME || row.workspaceMode !== 'existing' || row.workspaceId !== workspace.id ||
      workspace.identity.key !== WORKSPACE.slice(9) || row.runContext?.path !== 'D:/project/First_AIde' ||
      row.agentId !== 'codex' || row.extraAgentArgs !== '--model gpt-6.1-sol' || row.reuseSession !== false ||
      row.timezone !== 'Asia/Ho_Chi_Minh' || row.rrule !== 'FREQ=DAILY;BYHOUR=4;BYMINUTE=15' ||
      row.precheck?.command !== config[config.indexOf('--precheck') + 1] || row.prompt !== prompt) {
    throw new Error('Scoped automation configuration/target changed; stop');
  }
  if (mode === 'enable' || mode === 'disable') {
    result = call(`automation-${mode}`, ['automations', 'edit', id, '--missed-run-grace-minutes', '1', mode === 'enable' ? '--enabled' : '--disabled']);
  } else if (mode === 'runs') result = call('automation-runs', ['automations', 'runs', '--id', id]);
  else result = shown;
} else throw new Error('Use configure-disabled, show, runs, enable or disable; no arbitrary CLI calls');
console.log(JSON.stringify(result, null, 2));
