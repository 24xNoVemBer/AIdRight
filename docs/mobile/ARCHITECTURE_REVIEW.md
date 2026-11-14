# M0-CORE implementation and architecture review

Status: implementation evidence and review notes, **not independent approval**. PM/Luna must inspect and test; another assigned worker must review. Task `task_cd46fb7fa328`, dispatch `ctx_574654b5ad91`, worker terminal `term_f1ebf1d1-8e44-466c-8f84-a5503c903709`.

## Boundary and requirement mapping

The explicit M0-CORE dispatch and `docs/mobile/ARCHITECTURE.md` supersede the historical browser-only stack, B1a writer ownership and ordinary local approval gate in backend plan §19 / `docs/CODEX_WORKFLOW.md`. This work preserves the medical/Han approval boundary: it implements none of the clinical confidence, sustained-duration, breath, compression, scoring, clearance hysteresis or cycle-count proposals. Existing UI step names are draft display metadata. A single synthetic progress event completes a demo step; it is never evidence that the named action was performed.

The design follows backend plan §§8/9, `docs/modules/DROWNING_STATE_MACHINE.md` software invariants, `docs/TEST_PLAN.md` ST-01/02/05/06/08/09/10, and decisions D03/D04/D05/D06/D07/D14. ST-03/04/07/11's confidence/duration policies remain unresolved and are not silently implemented as detectors. Warning activation/clearance is demonstrated explicitly, without audio reminder timing or per-frame scoring.

## Files and exported API

All eight files are new within the assigned scope; pre-existing changes and other workers' files are preserved.

| File | Purpose |
|---|---|
| `mobile/src/core/types.ts` | JSON-shaped domain/config/events/results; future semantic-provider seam |
| `mobile/src/core/config.ts` | Strict versioned config validator and immutable synthetic draft config |
| `mobile/src/core/session.ts` | Validated immutable reducer, monotonic time, fatal priority, independent pauses, results |
| `mobile/src/core/mock-controller.ts` | Injected clock, manual controls, deterministic tick script, retry and stop |
| `mobile/src/core/index.ts` | Public exports |
| `mobile/tests/core/core.test.ts` | Real core behavioral tests using only Node built-ins |
| `docs/mobile/CORE_API.md` | API signatures and integration example, published before implementation |
| `docs/mobile/ARCHITECTURE_REVIEW.md` | This evidence, remaining risks and owner decisions |

Public values/functions: `DEMO_CONFIG`, `validateConfig`, `startSession`, `reduceSession`, `finalizeSession`, `createMockController`. Exported types: `Source`, `PauseReason`, `Diagnostic`, `ModuleConfig`, `ValidationResult`, `SessionIdentity`, `SemanticEvent`, `TimelineEntry`, `SessionResult`, `SessionState`, `Clock`, `MockAction`, `MockController`, `SemanticProvider`. Exact signatures and consumer example are in `CORE_API.md`.

## Event path and invariants

Manual control or explicit tick → semantic envelope → runtime validation/dedup → session reducer → frozen snapshot/result. The reducer never reads frames or imports native/UI modules. No live provider or Han wire schema is fabricated. `SemanticProvider` describes the future seam only; Han's adapter still requires independently agreed raw validation, producer epochs/sequence and session-clock mapping, freshness/gaps, capability and distinct-event semantics.

Events contain schema/session/event IDs, source and finite elapsed milliseconds. Foreign sessions, unknown fields/types/rules/steps, duplicate transport/progress IDs and decreasing times cannot progress. No missing input means correct. Accepted event IDs and synthetic action IDs deduplicate session-wide. A single batch can complete at most the step active at entry; it cannot cascade through future steps. Valid fatal activation anywhere in a batch preempts all progress, including a progress event preceding it in input order and a fatal cleared in that same batch.

`pauseReasons` is a set represented as an immutable array. `fatal:<ruleId>` is removed only by that rule's clearance; tracking/background/camera/provider reasons clear individually. A batch starting paused cannot progress even if clearance arrives in it. Warnings have one activation record until explicitly cleared and do not pause. Fatal history survives clearance and completion. Demo results always have `assessment:'not_assessed', score:null, pass:null`; completion is separately `completed` or `stopped`. No clinical pass can be emitted.

The controller owns no timers, subscriptions or native resources. Tick advances at most one scripted step, with no catch-up burst. Pause time does not accumulate active training time or scripted progress; interruption/recovery restarts the wait interval, including both delivered in one batch. Stop freezes one final result and is idempotent. Retry replaces the snapshot using a previously unused controller-local session ID; callers must retain any prior result before retry and own globally unique IDs. External callbacks must dispatch envelopes retaining their captured session ID; imperative `action`/`tick` target the current session and must not be called by orphan timers from a prior session.

## Actual verification

Host Node: `v24.18.0`; no dependencies added or installed.

| Command/check | Actual result |
|---|---|
| `node --test mobile/tests/core/core.test.ts` before implementation, API skeleton only | Exit 1: 13 tests, 0 passed, 13 failed (missing behavior; initial assertions and unimplemented controller methods) |
| Same command after first implementation | Exit 0: 13 passed, 0 failed |
| `node web/node_modules/typescript/bin/tsc --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --allowImportingTsExtensions mobile/src/core/index.ts` first run | Exit 1: TS2339, callback lost event-union narrowing; corrected with local narrowed event |
| Same strict typecheck after correction | Exit 0, no diagnostics |
| Node tests after adding batched interruption regression | Exit 1: 14 passed, 1 failed; script advanced too soon after pause/recovery delivered together |
| Node tests after fixing interruption reset | Exit 0: 15 passed, 0 failed, including ten independent synthetic sessions |
| `npm.cmd run test:core --prefix mobile` after scaffold manifest appeared | Exit 0: 15 passed, 0 failed; Node emits `MODULE_TYPELESS_PACKAGE_JSON` because the scaffold manifest does not declare a module type |
| `npm.cmd run typecheck --prefix mobile` | Exit 1: `'tsc' is not recognized`; mobile dependencies/compiler are not installed yet. Independent strict core typecheck above passes |
| `git diff --check` plus explicit trailing-whitespace scan of all eight scoped files | Exit 0; scoped whitespace PASS |

Tests exercise complete order/retry, last-session callback rejection, fatal/completion order permutations, fatal-clear same batch, fatal plus tracking and addressed clearance, event/action dedup, wrong/future step, no batch cascade, malformed/missing/stale input, clocks, warning lifecycle, immutable config/results, config schema/operator/ID/ref/time rejection, stop twice, background/script recovery, and completed fatal history without a pass.

Core typechecking uses the already-installed web TypeScript executable only; no web source/config/output is changed. Expo/mobile package installation and its project build are Terra's scope and were unavailable during the initial core check; its new manifest's typecheck failure is reported above rather than waiting for installation. The typeless-package warning is left for Terra's module-format choice; this worker does not edit manifests. The web Playwright suite launches a web build and writes outside this worker's allowlist, so it is not run for this mobile-only task. Core has no bundler requirement and the Node suite runs independently of Expo. No phone, preview, audio, native permission, camera, orientation, persistence/export, or live-CV behavior is verified by these tests.

## SDK and native lifecycle risks for integration

- The mobile architecture currently selects Expo SDK 54. Terra must validate the exact Expo/RN/native package matrix with the installed SDK tooling and the actual iPhone's Expo Go/OS version. This pure core proves no SDK/native compatibility or App Store availability claim.
- Root integration must own exactly one session controller, timer and AppState listener, including React development remount cleanup. Cancel stale timer/subscription/audio callbacks on retry/stop/unmount. Async provider callbacks must retain session IDs rather than relabel old events with the current ID.
- On background, record the background pause before teardown, stop tick scheduling and release camera/audio/orientation/keep-awake resources through their owning adapters. Do not infer foreground readiness; explicitly recover the addressed reasons. A mock controller cannot know the app is backgrounded until the native adapter sends that event.
- Camera permission denial, device interruption, preview unmount/reacquisition and rear-camera selection need actual Android/iPhone tests. Preview does not prove inference. Camera-free fallback must be visibly labelled mock; do not auto-mark tracking as measured or declare on-device processing verified.
- UI/audio priority must derive fatal/error state from the snapshot/config, interrupt queued speech/metronome on fatal/pause/stop and cancel old completions. Core records lifecycle but does not prove audio playback, voice availability, silence recovery or device audio-session behavior.
- Use `performance.now()` or an equivalent monotonic clock and an ISO wall time with zone/offset for display/history; do not use wall-clock deltas for progression. Provider clocks require mapping before event delivery. Large scheduling gaps advance at most one synthetic step and never establish measured correctness.
- Results are plain non-identifying JSON data. Root owns local persistence/export and user-visible failures; no persistence or upload is implemented. No raw video, frames, landmarks or participant metadata enter this core.
- This is a short-session demo: event-ID sets and diagnostics grow for the session and immutable snapshots copy those arrays. Long-duration/high-rate producer ingestion needs measured limits and an approved bounded retention/queue policy; this is not a throughput benchmark or production CV adapter.

## Human review / remaining decisions

Manual integration check once App is wired: start the labelled mock demo, advance one step, activate `demo_fatal` and tracking loss, clear only fatal and verify the same step stays paused, recover tracking and verify the same step resumes, finish the script and verify “not assessed” with retained fatal history, retry, then stop twice. Background mid-step, wait, foreground/recover and verify no skipped steps or progress catch-up. These native/manual checks remain NOT TESTED.

PM/Luna should inspect/test this implementation and assign the independent code review; this worker cannot approve its own code. Vinh chooses native recovery/timer/UI/result integration. Han/Vinh and the medical reviewer retain all pending signal, physical-count, medical wording, threshold, score/pass and release decisions. Preserve a prominent training-only warning and the emergency-number instruction in the eventual UI; the pure core does not render that UX.
