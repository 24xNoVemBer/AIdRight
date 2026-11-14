# Mobile prototype implementation boundary

Owner directive in the current autonomous run authorizes `mobile/` as a React Native + Expo application. Older browser-only and per-task approval proposals remain historical and are superseded for ordinary local implementation. `web/` remains unchanged reference/fallback. No clinical approval is implied.

## Demonstration route

Current target is **Expo SDK58**, matching the owner's reported physical-iPhone Expo Go58. Installed Expo58.0.25, React19.3.0 and RN0.88.1 were aligned through Expo tooling; Node24.18.0. The earlier SDK54 selection was contradicted by the actual Metro version-mismatch message and newer official upgrade/release guidance. See [SDK58_MIGRATION.md](SDK58_MIGRATION.md) and [FINAL_TECHNICAL_ACCEPTANCE.md](FINAL_TECHNICAL_ACCEPTANCE.md). No membership, TestFlight, account action or paid distribution was used.

Sources read 2026-11-13:
- https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/
- https://docs.expo.dev/versions/latest/
- https://expo.dev/go

Actual iPhone OS and complete Expo Go build number still need owner recording; supported SDK58 was owner-reported. Prepare the SDK58 QR and keep actual physical-device compatibility **NOT TESTED** until observed. The older mismatch page still describes App Store SDK54 and conflicts with [newer upgrade guidance](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) and [SDK58 release notes](https://expo.dev/changelog/sdk-58); it is not the sole authority for this decision. Do not publish, use paid services or sign into accounts.

## Small module boundaries and file ownership

- Terra: scaffold, package/lock/config/entrypoint, then native services when assigned.
- Sol #2: pure TS `mobile/src/core/` and `mobile/tests/core/`; no React Native imports in core.
- Gemini: `mobile/src/ui/` design tokens/shared UI and later screen components, only assigned paths.
- Luna: `docs/mobile/ACCEPTANCE.md` and separately assigned QA tests; read-only other code.
- PM: this document, task specs, checkpoints and later App integration after Terra releases it.

Use one shared checkout to retain untracked design/spec/reference files. Strict non-overlapping paths instead of new worktrees. No other worker may edit manifest/navigation/shared contracts without ownership transfer.

## Runtime

Single root owns navigation and a session controller. Camera is mounted once for calibration → countdown → training. Unmount/release on leaving that region or background, recover explicitly on foreground. Rear preview only; no microphone/record/upload. Camera failure can lead to an explicitly labelled camera-free mock demo, never pretend preview or CV is available.

Core receives typed, runtime-validated semantic mock events, not camera frames or confidence-derived physical counts. Configuration is versioned and demonstration-only. It may label the five existing draft UI steps; progression is synthetic control/script, not asserted medical correctness. Unknown metrics and clinical score/pass remain null/not assessed; fatal history prevents any pass.

Native adapters: Expo Camera, Speech/Audio, Screen Orientation, Keep Awake, safe-area context, AppState. No business server/auth/database. Results are local non-identifying JSON with history and explicit export action. No default upload.

The core owner publishes exported signatures and examples in `docs/mobile/CORE_API.md` before consumers implement. Prefer immutable reducer + a small mock controller; include session/event identity, monotonic elapsed time, multi-reason pauses, fatal priority, invalid input diagnostics, timeline and idempotent termination. No speculative live CV implementation; document future provider requirements.

## Verification and review

Each implementation: typecheck + relevant positive/fault tests → independent reviewer → integration. Native bundle/Metro proof differs from device proof. Mobile web renders may supply layout/screenshots but cannot prove iOS camera/audio/orientation. Keep direct visual verification PENDING when unavailable. Do not repeat completed tests without changes, failures or an evidence gap.

## Coordinator recovery

Orca 1.4.257 advertises supervised worker reports, retained Run bindings, saved session resume origins and stop/release helpers. These are capabilities, not a tested PM failover. There is no verified single-authority coordinator handoff procedure for this run. Sol #2 must not take over automatically. Resume by reconciling checkpoint, Git, Run/tasks/workers and current coordinator before dispatch.

Quota is UNKNOWN until a reliable indicator is actually available. Never change accounts or start sessions to bypass usage limits. Bounded tasks, no duplicate dispatches, preserve partial outputs and mark quota blockers accurately.
