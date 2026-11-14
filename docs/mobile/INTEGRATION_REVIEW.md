# M5 integrated application review

Task `task_fd41485f7fab`, dispatch `ctx_14b7c0bc0dd9`. Reviewed 2026-11-13, Asia/Saigon; current source snapshot 07:41 +07:00. **Verdict: ACCEPTED for the reviewed integration source and tested storage recovery paths. The repaired P1 has passing component and integrated regressions; no current P0/P1 was reproduced.**

## Scope and independence

Reviewed the implemented `mobile/App.tsx`, `src/app/{flow,demo}.ts`, native platform modules, preparation/training/result/history UI and primitives, package/config/exports, all six Jest test files, flow/demo/policy tests, and the independent core acceptance evidence. Read repository instructions, README/root and mobile architecture, published core/native/UI APIs, FOUNDATION_REVIEW, acceptance inventory, native evidence, task/workflow documents, and draft signal/medical decision boundaries.

I authored the core. Running its tests here establishes integration compatibility only; **this report does not independently approve the core**. Independent core behavioral evidence remains `CORE_QA.md` (nine external acceptance tests) and the coordinator's separate inspection. The previous missing-module/typecheck failure in NATIVE_EVIDENCE is historical: all relevant modules are present and the current checks below pass.

Only `docs/mobile/INTEGRATION_REVIEW.md` was written by this reviewer. Since the earlier snapshot, the owner changed `TrainingScreens.tsx`, its UI tests, and `application.native.test.tsx`; I inspected and reran verification on that current state. I did not edit source/tests, runner, package, model/training scripts or other reports. No Git commands, installs, remote writes, publishing, Expo Doctor or duplicate exports were performed. The current dispatch's explicit no-Git/ordinary-local-review authorization takes precedence over older workflow proposals to inspect Git or seek plan approval. No helper agents were used.

## Mandatory repair

### Repaired P1 — Storage errors previously hid retained results

**Location:** `mobile/src/ui/TrainingScreens.tsx:86`; error producer and retained data at `mobile/App.tsx:77–90`, history integration at `:259–261`, result export at `:264`.

This defect was reproduced against the original resumed snapshot: any load/save error suppressed every result row, including valid in-memory rows. The owner has repaired it: `HistoryScreen` now renders the error alongside rows (`TrainingScreens.tsx:87–89`), and `training.test.tsx` checks that an in-memory result remains visible when persistence fails. The previous save-failure → History → Export reproduction no longer describes current source.

**Original-snapshot reproduction (historical):**

1. Use a local mocked platform where `loadResults()` resolves `[]` and `saveResult()` rejects `Error('disk full')`.
2. Start → camera-free demo → drowning → equipment ready → manually check all three calibration items → wait for lock/countdown → allow the synthetic trace to complete.
3. Open the result, then tap **Lịch sử**.
4. Actual: the result was visible before navigation and saving was attempted exactly once. History now displays `Chưa lưu được vào máy. Kết quả vẫn còn trong phiên này; hãy thử xuất JSON.` and only **Trang chủ**. There are zero result-selection/export controls. The instruction to export cannot be followed from this page.

The fault was reproduced in an in-memory Node/React renderer with TypeScript-transpiled actual application/UI modules, fake monotonic timers, and mocked native ports; no source/test files were created or changed. The final probe exited 0 and logged `saves=1, result visible=true` before History, then `JSON recovery error visible=true, buttons=1` on History. This is software recovery evidence, not a disk-full device test.

The owner added the requested presentational repair and regression. This follows NATIVE_API's requirement to retain in-memory results and offer explicit export after failure.

Integrated regressions are now present and passed in `application.native.test.tsx`: failed save → History → retained result → Export asserts the exact retained result is passed to export; failed initial load → completed seizure → History → Export asserts the exported module identity. The existing component test also verifies that a retained row is visible alongside its warning. Together these cover the previous P1 route and recovery.

## Verified integration findings

- **Foundation fixes:** `flow.ts:20,37–39` now requires and matches permission generation; `:57–59` advances generation on a changed calibration check. The current regression tests reject untagged/stale permission results and an old lock callback after uncheck/recheck. App permission/resource/lock/countdown callers carry captured generations; effect cleanup cancels their timers. I verified the fixes as present and passing; I did not rerun the coordinator's historical RED experiment.
- **Session timers and navigation:** App owns countdown and training intervals, captures the driver/session identity for ticks (`App.tsx:130–163`), and removes intervals on effect cleanup. Stop/result/retry use the current driver, clear the old UI state on retry, and create a fresh session identity. Flow invalidates pre-training checks/countdown on suspend/back. The current integrated happy-path test reaches an unassessed result, saves once and retries at calibration. The pure trace tests exercise stop idempotency, long-tick limits and fresh identity; they do not prove native scheduling.
- **Camera ownership:** one root CameraPreview element persists across the normal calibration/countdown/training route (`App.tsx:294`); its key changes only on explicit retry. Leaving the region, camera-free mode or background disables it. The adapter releases CameraView when disabled/backgrounded, checks availability and permission on enable/foreground, and guards pending availability/permission work with `alive` (`camera.tsx:14–22`). Denial/error/unavailability provide visible retry/settings/camera-free controls. The preview uses the rear camera and never requests permission itself. Ready clears only the camera pause reason (`App.tsx:180–185`); foreground alone clears neither background nor tracking.
- **Independent pause recovery:** an additional actual-Application renderer probe created tracking pause, backgrounded for 60 seconds, foregrounded and tapped explicit resume. Snapshot before resume was `pauseReasons:["tracking","background"], currentStepId:"check"`; afterward it was `["tracking"]`, still `"check"`. Thus explicit foreground resume preserves the other reason and current step. Native background dispatch/camera reacquisition remain device-unverified.
- **Synthetic behavior and claims:** demo timing belongs to the presentation trace, not medical thresholds. Drowning models warning/start/clear plus fatal/start/clear; seizure has one synthetic step/error trace. Manual controls explicitly create synthetic events. Camera-free disclosure is visible at the root; training/results say mock/draft/no AI, metrics say unmeasured, assessment remains unassessed with null score/pass, and fatal history is retained. Welcome/training/results preserve training-only and 115 text. I found no implemented live-CV, clinical-pass or verified on-device-processing assertion in this source scope. Scripted clearance is a mock event, not proof a physical hazard cleared.
- **Native audio/resources:** audio policy serializes stops, invalidates stale queued starts and protects an active fatal prompt from normal prompts. Adapter tests cover fatal cue interruption, observable speech/startup errors and resource release. App catches speaker/guidance failures, stops audio on background/leave, serializes orientation requests through the adapter, and uses foreground-scoped wake ownership. Installed SDK camera and keep-awake signatures match the calls. These are source/mock findings; volume, silent mode, voice availability, native rotation and actual screen-awake behavior are not established.
- **Persistence/export:** the store serializes load/save/clear/export, validates schema, deduplicates session IDs, and catches a failed queue item before later work. A separate in-memory store probe stalled initial load, queued two distinct session saves, released load, and confirmed both IDs remained; explicit export returned `shared` for the mocked share invocation. App merges late-loaded history with current in-memory items. The P1 above is in presenting retained data after failure, not loss in this successful queue probe. Export is an explicit tap, JSON only; `shared` means the share sheet was invoked, not delivery. File overwrite is not crash-atomic, and cached export retention remains the documented native limitation.
- **UI/layout:** reviewed scroll containers, responsive training columns, safe-area ownership, disabled future/classroom affordances, labels and presentational callback boundaries. **Layout review remains source-only.** Existing `*-before.png` files and the coordinator's ongoing final captures were not accepted here as current rendered verification. This report makes no 2 m readability, clipping, visual-fidelity or physical safe-area claim.

## Commands and actual outcomes

All application commands ran from `D:\project\First_AIde\mobile` against the existing installation. Each full suite was run once.

| Command | Actual result |
|---|---|
| `npm.cmd run typecheck` | PASS, exit 0; `tsc --noEmit`. |
| `npm.cmd run test:core` | PASS, exit 0; 42 passed, 0 failed: five demo, eight flow, fifteen original core, five policy and nine external core acceptance tests. |
| `npm.cmd run test:native -- --runInBand` | PASS, exit 0; six suites, 26 tests, zero snapshots. Includes both UI `.test.tsx` files and app/camera/audio/resources `.native` files. |
| `npm.cmd run test:native -- --runInBand tests/app/application.native.test.tsx` | PASS, exit 0; current targeted integration suite, 8/8 tests including both failed-storage recovery paths. |
| `node` with in-memory renderer harness supplied through PowerShell stdin | Final fault probe exit 0; reproduced the P1 save-error/history failure above using actual Application/UI modules. Final lifecycle probe exit 0; inspected actual TrainingScreen state before/after explicit foreground resume. Native services and host elements were mocked. |
| `node --input-type=module -` with in-memory `createResultStore`/demo-result probe supplied through PowerShell stdin | PASS, exit 0; initial load plus two queued saves retained IDs `a,b`; explicit mocked export returned `shared`. No persistence files written. |
| `Get-FileHash ... -Algorithm SHA256` | Captured current App/UI/test hashes at 07:41 +07:00. The owner made further App/UI/test changes after the original 01:50 snapshot; flow remains unchanged. |

Exploratory renderer-harness setup attempts failed before the final reproductions: a top-level `babel-preset-expo` was unavailable, PowerShell stdin replaced literal Unicode labels, and a numeric button selector matched Back. I switched to the already-installed TypeScript transpiler and label patterns; no dependency or product code was changed. One intermediate lifecycle output searched full UI/timeline text and therefore still found historical `background`; the final probe inspected the current `pauseReasons` prop directly, as reported above. These harness issues are not application-suite failures. React's existing test renderer emitted its deprecation notice.

Snapshot anchors (SHA-256):

| File | Hash |
|---|---|
| `mobile/App.tsx` | `C7C5A24EF958ED386BA300046B6E890F8C339C880322C8324E20C8B094D3FAD8` |
| `mobile/src/app/flow.ts` | `5D0B1A016917A0618061A53653974D95C80901227FCB128AD8E62FE4006DD535` |
| `mobile/src/ui/TrainingScreens.tsx` | `C5785F8C61446F564C43DEB3F8D97688FD7D538FAAAE207B63576EF835DB8BA8` |

## Manual check and next owner decision

The requested integrated storage recovery regressions pass. On a compatible physical iPhone, run both complete synthetic scenarios, deny/retry camera, back/restart during permission and countdown, uncheck/recheck near lock expiry, background with overlapping camera/tracking/fatal reasons, explicitly resume, stop/retry, test fatal audio interruption, rotate, and save/reload/share. Confirm prominent draft/training-only/115 wording and no microphone request or fake measurements throughout the exercised routes.

**Next decision:** no software repair is required by this review. Final current iOS/web export and rendered screenshot assessment belong to the coordinator's separate gate. Physical iPhone/Android behavior, Expo Go device compatibility, native filesystem/share-sheet failure behavior, true CV/Han contracts, verified on-device privacy/performance and clinical wording/procedures remain **NOT TESTED or pending owner/medical approval**. No live provider or medical semantics were added or approved by this review.
