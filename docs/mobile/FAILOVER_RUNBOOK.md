# Bounded failover observation and recovery

**Status: automatic failover NOT VERIFIED / NOT ENABLED.** This aid observes one Orca Run and records local metadata only. It does not monitor continuously, consume orchestration mail, dispatch agents, bind Runs, cancel work, or establish a fence against a direct CLI caller. Simulated policy transitions below are test fixtures, not evidence of a real coordinator handoff.

## What was observed

Checked on 2026-11-13 using the installed Orca CLI at `C:\Users\vinhle\AppData\Local\Programs\orca\resources\bin\orca.exe`.

- `orca status --json`: Orca 1.4.257, local runtime reachable and ready (`0e6e7cdc-f826-4cac-84c7-3ebb9085bc39`).
- `orchestration run-show --id run_ac9074bfef84 --full --json`: Run is still bound to coordinator terminal `term_8874ce01-bff8-445d-afbb-fea1924f7d15`.
- `terminal show --terminal term_8874ce01-bff8-445d-afbb-fea1924f7d15 --json`: terminal was connected and writable, not orphaned, with current output. Its preview included a `5h limit: 23% left` display. That percentage is **not** classified as quota exhaustion. This terminal is live; it was not transferred.
- `task-list` / `worker-list` showed active work in the same Run. No dispatch was made by this task.
- No Codex → Gemini → Codex transfer occurred. No model request was repeated and the prior synthetic Gemini fixture was parsed as JSON only; no generated code was executed.

The CLI metadata exposes terminal connectivity and output timestamps, but the inspected coordinator terminal record does not expose authoritative process-exit evidence. A stale timestamp, `connected: false`, an orphaned terminal, a timeout, a missing row, or an idle task queue must not be treated as proof that the primary coordinator stopped. No safe Run handoff or arbitrary direct-caller fence was established.

## Monitor

`tools/failover/Monitor.ps1` makes a finite set of read-only calls per sample: `status`, `orchestration run-show`, `terminal show`, `orchestration task-list`, and `orchestration worker-list`. It never invokes `orchestration check`, `run-use`, `dispatch`, or `worker-start`. The default is one sample; optional polling is capped at 12 samples and sleeps only inside the foreground PowerShell invocation. It writes a uniquely named JSON file under `tools/failover/observations/` and never writes the PM checkpoint or ledger. It omits terminal preview text from the saved JSON.

After reviewing the script, run one finite observation from the repository root:

```powershell
powershell -NoProfile -File tools/failover/Monitor.ps1
```

For two samples 10 seconds apart:

```powershell
powershell -NoProfile -File tools/failover/Monitor.ps1 -Samples 2 -IntervalSeconds 10
```

Classification is deliberately narrow:

- `POSSIBLE_QUOTA` requires explicit quota wording such as “reached your usage limit” or “quota exceeded”; a remaining percentage and reset display alone stays `UNKNOWN`.
- `NETWORK_ERROR` means Orca reports the runtime unreachable or the observed text explicitly reports a network connection failure. An unclassified CLI/read/JSON failure stays `UNKNOWN`.
- `TASKS_COMPLETED` means the observed task list is nonempty and every task is completed. `TASKS_IDLE` means every listed task is ready. Neither classification grants coordinator authority.
- Other or missing structured evidence stays `UNKNOWN`. `primarySafety` can report `LIVE` for a connected primary; the monitor always records `inactivityProof: UNKNOWN` because the available coordinator-terminal metadata has no verified exit field.

The monitor has not been started. PM attempted the default-policy command and Windows rejected it because script execution is disabled. Do not change or bypass execution policy to run this aid. It remains an optional foreground script for an already-permitted environment; no background process, service, startup entry, or scheduled task was created.

## Policy simulation

`tools/failover/Failover.Policy.ps1` contains pure classification and transition helpers. The assert script covers `SOL_ACTIVE`, `HANDOFF_PENDING`, `GEMINI_ACTIVE`, `RETURN_PENDING`, and `SAFE_PAUSED`; its positive path supplies synthetic owner confirmations and explicit synthetic exit evidence. The negative path refuses `HANDOFF_PENDING → GEMINI_ACTIVE` when primary inactivity is `UNKNOWN`. These inputs do not prove that Orca enforces a single coordinator or fences arbitrary CLI access.

## Manual reconciliation and resume

Use the exact installed CLI path in PowerShell. First take fresh, read-only snapshots; do not use preview age, quota percentage, task idleness, or disappearance alone as the inactivity gate:

```powershell
$Orca = 'C:\Users\vinhle\AppData\Local\Programs\orca\resources\bin\orca.exe'
& $Orca status --json
& $Orca orchestration run-show --id run_ac9074bfef84 --full --json
& $Orca terminal show --terminal term_8874ce01-bff8-445d-afbb-fea1924f7d15 --json
& $Orca orchestration task-list --run run_ac9074bfef84 --json
& $Orca orchestration worker-list --run run_ac9074bfef84 --json
```

The old primary is currently live, so **do not run `run-use` now**. Before any future resume, the responsible owner must independently verify actual old-coordinator process inactivity and reconcile its outstanding file/task ownership. The inspected Orca records do not currently provide that proof; if it cannot be obtained, pause and ask the owner rather than taking over.

Only after that proof and explicit owner designation, run the following from the newly designated coordinator terminal (replace the placeholder with that terminal's runtime-issued handle):

```powershell
& $Orca orchestration run-use --id run_ac9074bfef84 --from <new-coordinator-terminal-handle> --full --json
```

If `run-use` reports a binding conflict, stop and reconcile with the owner. Do not use `--takeover-legacy`, reset the Run, duplicate tasks, or dispatch based on this monitor. A successful `run-use` binds the Run; it does not by itself prove a prior coordinator stopped or that a stale agent is fenced. This dispatched worker cannot bind its own or ancestor Run.

## Verification record

Command:

```powershell
powershell -NoProfile -File tools/failover/tests/Failover.Tests.ps1
```

Historical worker result: exit `0`, 17 synthetic assertions, using a process execution-policy override. PM does not accept that as verification under the normal host policy. PM's direct default-policy invocation of both tests and monitor returned exit `1`: running scripts is disabled (`UnauthorizedAccess`). No policy was changed by PM. Current default-policy test/monitor execution is **BLOCKED**, and automatic failover remains **NOT VERIFIED / NOT ENABLED**.

The assertions cover quota wording versus an ordinary remaining percentage, network errors, idle/completed/unknown task states, live and stale/orphaned primary records, explicit exit-proof handling in the pure policy helper, safe simulated phase transitions, refusal to transfer without inactivity proof, and absence of watcher/mutation/background-process commands in the monitor. No atomic lease is used because a cooperative local lease cannot fence arbitrary direct CLI callers.

## Limits and human decision

- Automatic failover remains **NOT VERIFIED / NOT ENABLED**; no real transfer occurred.
- The quota interruption did not cause a Gemini takeover. After the owner's explicit resume, the same Sol terminal/Run binding and consumer generation were observed. Fresh authorized calls succeeded; no guessed reset timer was used as proof of recovery.
- The monitor's finite observations are not a scheduler, service, lock, or guarantee of uninterrupted work.
- There is no verified automatic single-authority handoff for this live Run. PM must decide whether to keep the current primary or, after independently proving inactivity and reconciling ownership, designate a new coordinator and manually attempt `run-use`.
- No physical device, model quota, Gemini handoff, or direct Figma access was tested by this work.

## New guarded schedule — 2026-11-14T07:53:41.9034559+07:00
Owner separately authorized Orca Scheduled Automations. Actual automation3bf8efcd-a070-4f65-83a5-1ff55101c9c6 enabled daily04:15 Asia/Ho_Chi_Minh, PM tested22 guards; see docs/backend/USAGE_RECOVERY_PM_REVIEW.md and USAGE_RECOVERY_RUNBOOK.md. This is a conditional finite Codex availability messenger to the existing bound primary, NOT a Codex/Gemini handoff or authority transfer. Prior failover NOT VERIFIED status remains correct. Current ACTIVE/notarmed state skips; real quota launch/wake/resume NOT TESTED. Ownership/unknown-worker conditions must be resolved before arming, no timestamp-based takeover. Disable after backend completion/no need.

