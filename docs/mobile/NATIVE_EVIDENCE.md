# Native adapters evidence

Task `task_7b3272480d09`, dispatch `ctx_58669ed0d3fe`. API and integration requirements: `docs/mobile/NATIVE_API.md`; architecture: `docs/mobile/ARCHITECTURE.md`. Implemented in `mobile/src/platform/{camera.tsx,audio.ts,resources.ts,results.ts,policy.ts,index.ts}`, `mobile/assets/speaker-test.wav`, tests under `mobile/tests/platform/`, and this document. No manifest, App, core, or UI changes made by this task.

- `npm run test:native -- --runInBand`: PASS 3 suites, 9 tests; camera permission error/denial/unavailability and background, cue interruption/failure, wake cleanup/failure. SDK modules mocked; no device evidence.
- `node --test tests/platform/policy.test.ts`: PASS 5 tests; orientation serial/race and recovery, audio priority and failure, storage validation/deduplication/failure recovery.
- `npm run test:core`: PASS 26 tests before final camera availability change (independent files).
- `npm run typecheck`: PASS before concurrent UI test appeared; latest FAIL in `tests/ui/training.test.tsx` TS2307 for `../../src/core` and `../../src/ui/TrainingScreens`, with consequent TS7006 at line 32. This is outside assigned files and must be rerun after the UI owner finishes. No native adapter errors reported in that run.
- `npx expo export --platform web --output-dir dist --max-workers 2`: PASS, but App did not import these adapters at export time; it does not verify platform implementation or hardware.
- `git diff --check`: PASS for tracked changes; new files are untracked in shared checkout.

The SDK 54 documentation URLs redirected to latest on this host; verified the installed SDK 54 package type declarations and implementations for `CameraView.isAvailableAsync`, iOS-only `active`, camera permissions, Expo Audio `createAudioPlayer`, event status, player release, orientation and filesystem. Config suppresses recording permissions as documented in scaffold evidence. No microphone, recording or upload API is used.

Manual device test, NOT RUN: on a compatible iPhone explicitly request camera; confirm denied and recovery, rear preview persists across camera region transitions, backgrounds release camera and foreground rechecks; run speaker test, normal and fatal speech, verify fatal interruption; move between menu and camera region to check orientation and keep-awake cleanup; save, reload, export through share sheet, and clear a synthetic non-identifying result. Physical camera, audio, orientation, permissions, interruption handling and persistence remain NOT TESTED. These adapters have not had independent review. See API doc for persistence, share and privacy limits.

## Reverification for dispatch `ctx_6ba5fc1a5cb5`

The adapter implementation, tests, API contract and WAV asset were already present in the shared checkout when this dispatch began. This dispatch inspected them against the current `SessionResult` and installed Expo SDK 54 declarations; it did not independently implement or approve those earlier changes. Network documentation was not accessed under this dispatch's no-web constraint.

- `npm.cmd run test:native -- --runInBand`: PASS, 6 suites and 28 tests, including camera permission/background, audio interruption/failure and wake-lock cleanup/failure tests.
- `npm.cmd run test:core`: PASS, 42 tests, including orientation sequencing/failure and result storage validation/deduplication/failure recovery.
- `npm.cmd run typecheck`: PASS.
- `git diff --check`: PASS for tracked changes only; the mobile files remain untracked in this shared checkout.

The installed `expo-camera` declarations include permission APIs, `CameraView.isAvailableAsync`, mount-error handling and iOS-only `active`; `expo-audio` includes `createAudioPlayer`, playback status events and player removal. This is local SDK evidence, not a physical-device test. The device procedure above remains NOT RUN, and independent review remains outstanding.
