# M0 foundation review — scaffold and PM app logic

Task `task_2a1d4b5134de`, dispatch `ctx_53cb89fceab4`; independent reviewer Sol High #2. Reviewed 2026-11-13, local Asia/Saigon time. **Scaffold: accepted for M0. PM pure app logic: accepted for this bounded stage, with the nonblocking observations below.** No concrete P0/P1 defect was established in the reviewed snapshot. This is not final app acceptance, core-author approval of core, native integration acceptance, device verification, or medical approval.

## Scope and snapshot

Read repository instructions, README/root architecture, mobile architecture, task specs, CORE_API, acceptance inventory, CORE_QA, and the latest SCAFFOLD_EVIDENCE (including `ctx_6d98477ff8f0`). The mobile architecture and explicit owner/task instructions supersede the older browser-first/local-plan-approval proposals for this authorized review. Only this report was written; no source, tests, package files, App, Git staging, or commits were changed.

Reviewed scaffold package/lock/config/entrypoint, placeholder App as context, `src/app/flow.ts`, `src/app/demo.ts`, and both app test files. Branch was `feat/vinh-app-state-machine`, HEAD `30a4c4b13608e42faefbb67c824cae7d8695616d`; the checkout already contained dirty/untracked work. Core test execution below is compatibility evidence, not my independent approval of code I authored.

SHA-256 values were unchanged between initial inspection and the 01:28:15 local snapshot:

| File under `mobile/` | SHA-256 |
|---|---|
| `package.json` | `F23ABEB0A4506A2BC4E7385F8DDFC4F9AC1429E831328571D9BBFB58070450BF` |
| `package-lock.json` | `9A18FB582D58FF02796E64EA1241B6E63261A84F47B41E14EECA74CA37332D49` |
| `app.json` | `22A6A3F76AB9A384C815E79B08060D7D49AD93E99498CB86045647F3FBAD7B3B` |
| `tsconfig.json` | `7A5979D7A66BCF4A5F15D8B981150D169A8FF9A00A52331E597E96CBB402EDAA` |
| `index.ts` | `AC4606237E61D5761DBC2C698E27B4521F1E0DABF00C72C195F970C151905838` |
| `App.tsx` | `97AB3C04BCFB710C83CAFA6645D4B25379A0FCEA530370BC0EE015BA3769D999` |
| `src/app/flow.ts` | `754DCEA075BDD91608A41DEEBF4A2131AED54502AC291477B1ADBE5760B5E088` |
| `src/app/demo.ts` | `93165E74F7EAFE7E351099E981E110997A9D6242CF81F0E290FD522F39DFCF93` |
| `tests/app/flow.test.ts` | `395C1DF5BC86E634A4240D6741E6DF4CA7BC551FA3A25903CB2F7CE6FFE0BB18` |
| `tests/app/demo.test.ts` | `0B844C3D1A228371162FE96D0103F22D9379A6A0E35379DE982D3188E7BBF109` |

Concurrent downstream work appeared during review: `tests/platform/camera.native.test.tsx` was created at 01:28:12, after my typecheck/pure-test runs. It is outside this review and was neither reviewed nor executed. The typecheck result must not be attributed to that later native snapshot.

## Scaffold assessment

- **SDK route:** `package.json:16` selects Expo 54; installed Expo is 54.0.38, React/React DOM 19.1.0, React Native 0.81.5, renderer 19.1.0, and jest-expo 54.0.18. Fresh `npm.cmd ls --depth=0` matched Terra's exact dependency list without invalid-package errors. Installed `expo/bundledNativeModules.json` matches the SDK-specific packages/ranges. The [official Expo mismatch guide](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/) currently confirms SDK 54 as the Apple App Store Expo Go route and requires the project/Go SDK versions to match. Actual phone OS/Go compatibility remains NOT TESTED.
- **No microphone request in app config:** `app.json:13` blocks Android RECORD_AUDIO; camera/audio plugin options at lines 22–23 and 29–30 disable recording permission. Independently inspected installed camera/audio plugin source and `@expo/config-plugins/build/ios/Permissions.js`: `false` removes the iOS microphone usage key and avoids adding Android recording permission. The camera description at line 21 promises only a training preview. These checks concern project config; Expo Go has its own binary permissions. No native permission dialog/build was tested.
- **One root:** `package.json:5` points to `index.ts`; `index.ts:1–3` registers App once. There is no Router dependency/plugin/entry. The misleading `Using src/app ... Expo Router` log is explained by installed CLI `router.js:107–131` and `middleware/metroOptions.js:100–107`: generic Metro options discover that directory and log even for this entrypoint. No Router conversion is needed.
- **Orientation:** `app.json:6` uses `default`, allowing menus and training to choose orientation later. `supportsTablet: true` and `requireFullScreen: true` at lines 9–10 address the established iPad multitasking/locking configuration issue. Installed config-plugin code maps the latter to `UIRequiresFullScreen`; default orientation maps to portrait and landscape masks. Runtime locks, rejection handling, adaptive layout, and newer/resizable iOS environments still need native/device validation; the [orientation documentation](https://docs.expo.dev/versions/latest/sdk/screen-orientation/) explains platform limitations. Config alone does not establish working iPhone/iPad rotation, and project plist settings do not replace Expo Go's own native settings.
- **Bundle/Metro evidence:** Terra recorded SDK validator PASS, Doctor 18/18 PASS, iOS export PASS (583 modules), and Metro HTTP `/status` 200 on port 18954 with its own session stopped. I inspected the retained `dist/metadata.json` and its referenced 1,095,139-byte iOS JS artifact; it contains `115` and no `expo-router/entry` string. Entry/config inspection agrees with that evidence, so no duplicate export or Metro server was run. This remains a JavaScript bundle/HTTP proof, not native compilation or current app integration proof.
- **Test discovery:** `test:core` at package line 12 discovers core plus app tests; QA tests require the separate command below. Jest's line-37 pattern discovers `tests/**/*.native.test.ts(x)`. Terra's earlier no-tests failure is a pending downstream native/UI gate, not a scaffold failure or a pass. A native test appeared concurrently; its present behavior is outside this review. The documented 14 dependency advisories remain untriaged for release; I did not run an audit fix or establish an exploitable P0/P1 path.

## PM app logic and reproduced observations

The normal pure traces are deterministic with an injected clock and one-second ticks. Drowning finishes at 32,000 ms after five synthetic steps; warning starts/clears at 6,000/9,000 ms and fatal starts/clears at 14,000/18,000 ms. Seizure finishes at 11,000 ms with one synthetic step and fatal at 3,000/7,000 ms. Both results retain fatal history and null pass/score. `demo.ts:46` caps a delayed tick and `:53–55` dispatches at most one stage, avoiding a catch-up cascade. Automatic clearance is explicitly scripted mock presentation, not evidence that an unsafe physical condition cleared.

Background/tracking/camera/provider reasons block the presentation trace (`demo.ts:50`); synthetic fatal alone permits the scheduled demo clearance. The tests demonstrate manual mode, background without progress, tracking surviving fatal clearance, no long-tick cascade, stop idempotency, and a fresh trace identity. Flow guards reject invalid-screen actions, tagged old permission callbacks, and old countdown generations after home/back/suspend. Training suspend is intentionally a caller/controller responsibility: `flow.ts:65–68` only resets pre-training calibration/countdown. No root native AppState wiring exists in this snapshot.

No P0/P1 change is required for this bounded acceptance. The following concrete P2 issues should be hardened before relying on timer/callback cancellation in integration:

1. **Calibration lock generation survives check removal/recheck** — `flow.ts:55–62`. Reproduce: reach UI-05b with all checks set; retain its generation; clear `doll`, then immediately set it again; deliver the original `lock-ready` with that retained generation. Actual result is UI-06 with generation 3, even though the original lock was invalidated. This can shorten the fresh lock delay; it does not bypass the requirement that all checks are currently true. Increment the lock generation when a check changes/lock is invalidated, or use a dedicated lock token, and add the uncheck/recheck stale-lock test. Existing `flow.test.ts:24–34` checks unlocking but never delivers the cancelled callback.
2. **Untagged permission callbacks cannot be distinguished from the current request** — `flow.ts:20,37–39`. Reproduce: start, back, start again, then deliver the first request's `{type:'permission', granted:true}` without generation. Actual result is UI-03. Require the generation for asynchronous permission results and always carry the captured request generation. Existing `flow.test.ts:62–68` only exercises a tagged callback while already on welcome. No production permission caller exists here, so a current user-facing race is not established.

Additional verified pacing detail: after three active seconds of the first four-second demo stage, background for 30 seconds with ticks, resume, and tick one second. The step advances to `call`: `demo.ts:38,50–54` preserves partial stage time across pause. Paused time itself does not accumulate. This differs from the base controller's reset-on-resume script interval and should be made explicit in the eventual integration contract; if a fresh presentation wait is desired, reset the demo stage wait on recovery and add that case to `demo.test.ts:25–35`.

Late event envelopes retain session IDs through the core API, but `DemoSession.action`/`tick` are convenience calls against its current controller. Integration must capture and check the current session/generation before invoking delayed callbacks, and cancel timers/listeners on teardown; saving those method references alone does not bind an old callback to its old session. `resources-ready` is also an untagged action (`flow.ts:53–54`), so its eventual async caller needs the same lifecycle guard. These are explicit downstream requirements, not claims of already implemented native behavior.

## Commands and actual outcomes

All execution below used the existing installation; no installs/builds were performed.

| Command / check | Actual result |
|---|---|
| `npm run typecheck`, `npm run test:core` from mobile | Both initially blocked before execution by PowerShell's `npm.ps1` execution policy; exit 1. No policy changed. |
| `npm.cmd run typecheck` from mobile | PASS, exit 0 (`tsc --noEmit`), before concurrent native test appeared. |
| `npm.cmd run test:core` from mobile | PASS, exit 0; 26/26 (11 PM app tests + 15 core tests). |
| `node --test tests/qa/*.test.ts` from mobile | PASS, exit 0; 9/9; compatibility evidence only, no core self-approval. |
| `npm.cmd ls --depth=0` from mobile | PASS, exit 0; installed versions match scaffold evidence. |
| In-memory `node --input-type=module -` probes importing flow/demo | Exit 0; reproduced the stale lock, untagged permission, partial pause wait, and exact 32s/11s traces described above. No files written. |
| Retained bundle inspection with Node | Initial read used metadata path relative to mobile instead of dist and failed ENOENT; corrected `dist/` prefix, exit 0; artifact matches metadata. No bundling rerun. |
| `rg --files mobile/tests -g '*.native.test.ts' -g '*.native.test.tsx'` | Found the concurrently created camera native test. No native test run/result claimed. |

## Manual test and remaining decisions

On a compatible iPhone, start the SDK-54 Go route and verify the visible training-only/115 notice and safe areas. The current App is a placeholder, so stop that smoke test at the placeholder; countdown, camera, native audio, foreground recovery, orientation, persistence/export, and all full-screen flows cannot be accepted from it. After integration, repeat check removal/recheck near the lock deadline, back/restart during permission, background during countdown and training, overlapping tracking/fatal pauses, stop/retry with queued old callbacks, and both complete synthetic traces. Verify no microphone prompt, explicit camera-free labels, retained fatal history, and unassessed results.

Coordinator may accept this M0 foundation and continue assigned native/UI work. Resolve the two callback hardening observations and demo pause-pacing expectation before the separate integration review. Native/UI suite execution, current integrated bundle/render checks, physical iPhone/iPad behavior, medical wording/procedures, and Han's live-signal/privacy properties remain unverified; no medical or real CV acceptance is granted here.
