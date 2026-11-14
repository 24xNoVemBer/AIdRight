# Usage recovery configuration — independent PM acceptance

Reviewed 2026-11-14 Asia/Saigon after actual completion `msg_5626d25830ab`, task `task_f60cab36b824` / dispatch `ctx_b1ec7a2e2468`. Sol worker authored tooling; Sol#1 independently read guard/config/runbook and ran current verification. This is administration, not backend or physical-device acceptance.

**ACCEPTED: actual scheduled automation enabled and fail-closed guards verified. NOT VERIFIED: real exhausted-quota scheduler launch, primary wake and resumed work. NOT ARMED: current state is ACTIVE/NOT_PAUSED, quota UNKNOWN, VR08/backend activation false.**

- Automation `3bf8efcd-a070-4f65-83a5-1ff55101c9c6`, daily04:15 `Asia/Ho_Chi_Minh`, Codex `gpt-6.1-sol`, existing workspace. Direct fresh `automations show` confirms enabled=true, existing workspace ID, RRULE `FREQ=DAILY;BYHOUR=4;BYMINUTE=15` and precheck; direct history is empty, not a successful future run.
- Next actual configured instant: **2026-11-15 04:15 +07:00**, **2026-11-14 21:15 UTC**, epoch1794690900000. Host clock at review was2026-11-14 07:48–07:52+07, so the next daily occurrence is tomorrow. This is a schedule, not evidence quota resets then. Missed-run grace1minute; Orca and host must be awake/running.
- Independent `node tools/backend/usage-recovery-verify.mjs --final` exited0 at2026-11-14T00:51:25.406Z:22 isolated guard tests PASS,3 syntax checks exit0; real ACTIVE precheck and deliver each intentionally exit1 SKIPPED, no mail/dispatch/model launch. Actual enabled/timezone/nextRunAt/runs rechecked in that verifier. Author evidence copied to worker-verification/worker-final JSON before PM rerun.
- One reservation per confirmed pause epoch, exclusive consumed marker before a single send, changed source/checkpoint/binding and unsafe/missing state refusal. No automatic reset/marker deletion, retry loop, new Run, account substitution, Windows service/task or authority takeover. RunNow bypasses scheduler precheck; do not use it as a quota retry. No RunNow or real exhaustion was induced.
- Successful scheduled model response would establish availability at that instant; helper only notifies **the bound existing Run coordinator**. Notification acceptance/queueing is not RESUMED. Primary must reconcile actual tasks/files/usage before dispatching. If it is gone/unwakeable, manual recovery remains required.

## Explicit safety/functional limits

Actual stored Run binding is `term_8874ce01-bff8-445d-afbb-fea1924f7d15`, generation1. New worker preambles/checkpoints refer to `term_2bef669a-54aa-4f71-a5e6-0d8d682e99fc`; this mismatch has not been treated as permission to bind/take over. Future arming must reconcile actual owner/binding before saving a pause. Automation does not solve primary ownership or claim an automatic handoff.

Eligibility conservatively requires every observed Run worker settled/exited/released, including historical retained unknown entries. Those entries currently block safe arming; do not falsify exits or close user-owned resources merely to make the guard pass. VR08 itself is still pending, independently sufficient to skip. An abrupt coordinator/model exit before saving and arming also leaves manual resume necessary. These are fail-closed limitations, not evidence that end-to-end recovery has worked.

The runbook's exact save-before-arm sequence and schema are mandatory. Do not run verification/precheck against an armed production pause for testing: eligible precheck consumes its one opportunity. Isolated fixtures cover that policy. No product/UI/core/platform/contracts/packages/medical/CV files were edited by this administrative task; no Git mutation/publication occurred.

At backend acceptance or no further recovery need, PM must run and verify:

```powershell
& 'C:/Users/vinhle/AppData/Local/Programs/orca/resources/bin/orca.exe' automations edit 3bf8efcd-a070-4f65-83a5-1ff55101c9c6 --disabled --json
```

Keep history and markers. See USAGE_RECOVERY_RUNBOOK.md and current verification/final JSON for commands, paths and exact guard state. Continue healthy existing VR07, then accepted VR08, then pending BR01; no backend dispatch was authorized early by this configuration acceptance.
