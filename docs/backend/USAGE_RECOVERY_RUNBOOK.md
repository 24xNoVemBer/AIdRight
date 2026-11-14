> CURRENT OWNER OVERRIDE afterVR08,14/11/2026: automation3bf8efcd-a070-4f65-83a5-1ff55101c9c6 is **DISABLED**, independently verified in docs/mobile/evidence/visual-recovery/vr08-automation-disabled.json. OWNER_REQUESTED_PAUSE; backend OWNER_HOLD, not activated. Prior enabled/next-run/verification prose below is historical setup evidence. Do not re-enable or arm/resume without explicit owner instruction. Old verifier --final expects enabled=true and is not the acceptance command for this intentionally disabled pause. No real quota recovery was tested.
# First AIde guarded Codex usage recovery

Administrative task `task_f60cab36b824`, dispatch `ctx_b1ec7a2e2468`, existing Run `run_ac9074bfef84`. This implements the owner-approved OPS-USAGE-RECOVERY task; it does not activate BR01 or accept VR08. The PM must independently review the receipts and implementation.

## Schedule and current state

- Automation: `3bf8efcd-a070-4f65-83a5-1ff55101c9c6`, **First AIde safe Codex recovery 04:15**.
- Daily **04:15 Asia/Ho_Chi_Minh (UTC+07:00)**; provider `codex`, fresh session, `--model gpt-6.1-sol`.
- Exact existing workspace selector: `identity:wt2:local:981e36f4-1960-465b-a892-770bbd3cc553`; workspace ID `19191ef6-cfda-4870-80bd-04c4ebf7fbe2::D:/project/First_AIde`. No new checkout or orchestration Run.
- Precheck: `node "D:/project/First_AIde/tools/backend/usage-recovery.mjs" precheck`, timeout 120 seconds. A nonzero exit/error/timeout skips the scheduled model launch; Orca records scheduled skips as `skipped_precheck`.
- Missed-run policy: `run_once_within_grace`, explicitly set to **1 minute** when enabled. A missed opportunity beyond that grace is left for the next daily schedule, subject to Orca's scheduler. This is a recurring schedule with conditional skips, not a quota reset timer.
- Configuration is verified by the CLI show/enable receipts and `usage-recovery-final.json`; those receipts, rather than this prose, establish the enabled flag and next instant. The next configured instant at delivery is **2026-11-15 04:15:00 +07:00 = 2026-11-14 21:15:00 UTC** (`1794690900000`).
- Recovery state remains **ACTIVE / NOT_PAUSED**, quota **UNKNOWN**, VR08 not accepted, backend **PENDING_VR08**. The current real precheck and prompt-delivery guard both return `SKIPPED`, exit 1, without Orca calls, mail, dispatch or model requests.

Orca and the host must be awake/running and able to execute Node and the configured provider. No Windows startup entry, service, Task Scheduler task, credential change or account/model substitution was installed. No real quota exhaustion was induced or tested. No automatic transfer of coordination or continuous-autonomy guarantee exists.

## What the guard checks

Only an explicit durable `SAFE_PAUSED_USAGE_LIMIT` state with `quota: CONFIRMED_USAGE_LIMIT`, a new UUID v4 `pauseEpoch`, accepted VR08, activated/incomplete backend, and a complete saved identity is eligible. Missing, malformed, active, completed, changed or unsafe data fails closed.

The snapshot hashes all four mobile/backend state and ledger files. Source inventory includes the mobile/web application, assets, tests and package/config files; tools; existing root files; `src`, `config`, `configs`, `design`, `tasks`, and contract/module docs. It detects changed, added and removed files in those scopes. Generated builds, node_modules and runtime caches are excluded; these are not source identity. Git identity is read directly from `.git/HEAD`, `.git/index`, applicable branch ref and packed refs; no Git command or mutation is issued. This prototype supports this exact ordinary `.git` directory checkout; a moved checkout, Git indirection, missing identity or junction/symlink fails closed.

Confirmed quota evidence must be scoped under `docs/backend/evidence/usage-recovery-*`, hash verified, identify Codex, task and dispatch, include an actual observed usage-limit error and its original raw-error hash, and precede the pause time. A network interruption, idle terminal, startup ambiguity, owner-reported reset, quota estimate or hypothetical future error is insufficient. Do not store tokens, account details or participant data in this evidence.

PM settlement evidence must assert accepted VR08, activated/incomplete backend, no ownership conflict, all workers settled, saved task/dispatch IDs and honest test state. The live guard independently checks VR08 runtime completion, existence of those IDs, the exact workspace, and the actual Run binding keys `id`, `coordinator_handle`, `consumer_generation`, `legacy`, `created_at`. `updated_at` and terminal idleness are not authority. It reads task-list, paged worker-list, run-show and worktree-show only; it never consumes a mailbox or claims the Run.

This implementation is conservative: **every returned Run worker** must have terminal state `released`, liveness `exited`, and a settled state (`succeeded`, `failed`, `stopped`). Old context-only/unverifiable workers therefore also block arming until the PM safely reconciles their actual ownership and Orca records. Never relabel unknown liveness as exited. The initial actual records contain historical unverifiable workers; current eligibility is intentionally false for this and the stronger ACTIVE/pre-VR08 gates.

At discovery, actual Run binding was `term_8874ce01-bff8-445d-afbb-fea1924f7d15`, consumer generation 1, legacy 0, created `2026-11-12T18:02:37Z`. This differs from the newer checkpoint's coordinator handle. The saved candidate records this discrepancy; it is **not an armed binding**. Future arming must freshly reconcile the real binding and checkpoint authority. This tooling never repairs, takes over or steals it.

## One attempt and one guarded notification

The scheduled precheck creates `usage-recovery-attempt-<pauseEpoch>.json` with atomic exclusive creation (`wx`, fsync) before returning 0. A second precheck cannot reserve the epoch again. Do not delete, reset, age out or steal markers. A crash after reservation, an unavailable provider, permission failure or failed Orca run spends that epoch's automatic opportunity; inspect actual run history and resume manually. Do not create a new epoch to retry the same quota incident.

The prompt first rejects ACTIVE/ineligible state. Its only permitted action on an eligible state is `node "D:/project/First_AIde/tools/backend/usage-recovery.mjs" deliver`. The helper repeats all guards and requires the existing reservation to match the exact state hash/binding/epoch. It exclusively creates a consumed marker before its single send; duplicate deliveries and ambiguous failures cannot retry. It revalidates immediately before sending and saves the actual CLI receipt in `usage-recovery-attempt-<epoch>-delivery.json`. A consumed failure has a separate failure record and remains SAFE_PAUSED.

Successful model response proves availability only at that moment. The helper sends a **status notification** to `run:run_ac9074bfef84`, which Orca routes to the verified bound primary, and records **NOTIFIED_SAFE_PAUSED**. It never writes RESUMED, changes product/checkpoints, dispatches, updates a task or transfers authority. Submission/queueing is not proof that the primary woke or resumed; the primary alone freshly rechecks availability, files, Git, task/dispatch ownership and acceptance gates. If the primary is gone/unwakeable or its binding changed, preserve SAFE_PAUSED and use manual owner resume.

These cooperative markers are not security fences for arbitrary CLI callers. In particular, **Run now / `automations run` bypasses precheck and itself launches a model request**. Do not use it as a retry. The prompt guard refuses an unreserved run, but cannot undo that request or authenticate which separately invoked model session saw an existing reservation. Only the scheduled path has the one-launch-per-epoch property; manually forcing runs or changing/removing markers defeats that policy and is outside this authorization. No manual RunNow smoke was performed; the actual ACTIVE prompt guard was exercised directly without launching a model.

## Save-before-arm procedure for the primary PM

1. After a **real confirmed essential Codex usage-limit error**, stop new dispatches. Preserve the exact sanitized error, observed time, affected task/dispatch IDs and failed run evidence. Do not infer quota exhaustion from network/startup/liveness uncertainty. If the model terminates before it can complete this procedure, leave ACTIVE/unarmed or the last SAFE_PAUSED snapshot intact and require manual resume.
2. Finish or gracefully stop only the exact owned workers using supported guarded Orca operations. Reconcile every actual dispatch, partial result and write owner; verify stop/exited/released evidence. A requested stop, timeout or idle is insufficient. This helper itself cannot stop anything or reconcile authority. Resolve current binding discrepancies before arming.
3. Save all four canonical files **first**: `docs/mobile/ORCA_RUN_STATE.md`, `docs/mobile/ORCA_TASK_LEDGER.md`, `docs/backend/BACKEND_EXECUTION_STATE.md`, `docs/backend/BACKEND_TASK_LEDGER.md`. Record SAFE_PAUSED_USAGE_LIMIT, accepted VR08 and actual backend activation, exact task/dispatch IDs and last stable source/Git identity, preserved failures/tests, partial files, ownership and next incomplete dependency. Do not mark passed tests that were not run or accepted phases that were not reviewed.
4. Under `docs/backend/evidence/usage-recovery-<epoch>-*`, save the sanitized raw quota error and a quota JSON with `provider: "codex"`, `kind: "CONFIRMED_USAGE_LIMIT"`, ISO `observedAt`, actual `taskId`, `dispatchId`, and `rawError: {path, sha256}`. The raw text must explicitly identify a usage/quota limit. Save a PM settlement JSON with `vr08Accepted: true`, `backendActivated: true`, `completed: false`, `noWriteOwnershipConflict: true`, `allWorkersSettled: true`, exact `taskIds`, exact `dispatchIds`, and nonempty human-readable `testState`; reference the original CLI settlement/acceptance receipts there. These are explicit PM attestations checked against current runtime, not facts invented by this worker.
5. Run `node tools/backend/usage-recovery.mjs snapshot` from this workspace. It writes **candidate only**, `usage-recovery-snapshot-candidate.json`, including source/checkpoint/Git hashes and live Run/workspace/tasks/workers. Review it and freeze a copy under the epoch evidence name. If any worker is live/unknown, VR08 is pending, sources/checkpoints changed, or the actual binding is wrong, **do not arm**. Correct the underlying condition with the existing primary or require manual resume; do not weaken the guard.
6. As the final save, atomically replace `USAGE_RECOVERY_STATE.json` with the schema below, using a fresh UUID v4 identifying this genuinely new confirmed pause. Copy `snapshot` and the five binding keys from the freshly reviewed candidate; hash the saved quota and settlement JSON bytes with SHA-256. Leave all files unchanged afterward. Subsequent source/checkpoint/Git changes invalidate eligibility and require fresh PM reconciliation; do not replace an already consumed epoch to force another probe.

```json
{
  "schemaVersion": 1,
  "status": "SAFE_PAUSED_USAGE_LIMIT",
  "pauseState": "SAFE_PAUSED_USAGE_LIMIT",
  "quota": "CONFIRMED_USAGE_LIMIT",
  "workspace": "identity:wt2:local:981e36f4-1960-465b-a892-770bbd3cc553",
  "runId": "run_ac9074bfef84",
  "pauseEpoch": "<fresh UUID v4 for this confirmed incident>",
  "pausedAt": "<actual ISO pause time after quota observation>",
  "vr08Accepted": true,
  "backendActivated": true,
  "completed": false,
  "binding": "<object: id, coordinator_handle, consumer_generation, legacy, created_at>",
  "snapshot": "<complete object copied from reviewed candidate.snapshot>",
  "quotaEvidence": {"path": "docs/backend/evidence/usage-recovery-<epoch>-quota.json", "sha256": "<SHA256>"},
  "settlementEvidence": {"path": "docs/backend/evidence/usage-recovery-<epoch>-settled.json", "sha256": "<SHA256>"}
}
```

This is a schema illustration, not executable/armed data: replace the placeholder binding and snapshot strings with actual objects. **Do not manually invoke precheck on an armed real epoch to validate it**: successful validation consumes its reservation before the scheduled launch. Use isolated fixtures to test policy. Let the daily scheduler perform the single attempt, and inspect its actual history. The helper deliberately has no automatic arming, retry, takeover or stale-marker deletion command.

## Inspection, disable and manual checks

Exact executable: `C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe`. Use the PowerShell call operator for direct commands:

```powershell
& 'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe' automations show 3bf8efcd-a070-4f65-83a5-1ff55101c9c6 --json
& 'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe' automations runs --id 3bf8efcd-a070-4f65-83a5-1ff55101c9c6 --json
# Primary MUST disable this exact automation when backend is accepted complete or recovery is unnecessary:
& 'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe' automations edit 3bf8efcd-a070-4f65-83a5-1ff55101c9c6 --disabled --json
```

Keep history/markers; do not remove/reset the automation. After actual resume the PM records ACTIVE / NOT_PAUSED and actual quota condition in recovery state, reconciles the canonical checkpoints itself, and either keeps conditional scheduling for future incidents or disables it when unnecessary. Never mark quota reset or backend ACTIVE solely because a notification arrived.

Manual safe test **while the real state is ACTIVE only**: `node tools/backend/usage-recovery-verify.mjs` must report 22 isolated tests PASS, syntax checks exit 0, real `precheck` exit 1 SKIPPED, and real `deliver` exit 1 SKIPPED. It writes `usage-recovery-verification.json`; no model request or message occurs. Do not run this verifier against an armed production pause, since its precheck test intentionally expects ACTIVE and would reserve an eligible epoch.

Initial test-first evidence: the minimal unimplemented guard failed all 21 initial assertions (exit 1); a later unrelated-quota regression failed 1/22 (exit 1), then was repaired. Final actual counts/exits are in verification evidence. These Node administrative scripts have no TypeScript/build pipeline or added dependencies; application render/build/device suites are outside this tooling change. Real scheduler launch under exhausted quota, provider recovery, permission prompts, message wake/delivery to a live primary, host sleep/restart and actual resumption/authority transfer were not tested. No transfer is implemented.

Files owned by this task are only `tools/backend/usage-recovery*.mjs`, its test, this runbook/state, and `docs/backend/evidence/usage-recovery-*`. No UI, Core, platform, contracts, package, CV, PM checkpoint or task-ledger file is edited. PM review and any future safe-pause arming remain human/coordinator decisions.

