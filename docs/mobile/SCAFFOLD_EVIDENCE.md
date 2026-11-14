# Expo scaffold evidence

Task `task_a0d10b678094`, dispatch `ctx_008f1955def6`. Scope: SDK 54 foundation; temporary App released to PM on reporting. No physical iPhone tested.

## Dependencies

Installed exact versions (`npm ls --depth=0`): expo 54.0.38, react/react-dom 19.1.0, react-native 0.81.5, react-native-web 0.21.4, expo-asset 12.0.14, expo-audio 1.1.1, expo-camera 17.0.10, expo-constants 18.0.14, expo-file-system 19.0.24, expo-keep-awake 15.0.8, expo-screen-orientation 9.0.9, expo-sharing 14.0.8, expo-speech 14.0.8, expo-status-bar 3.0.9, react-native-safe-area-context 5.6.2; dev: TypeScript 5.9.3, @types/react 19.1.17, jest 29.7.0, jest-expo 54.0.18, @types/jest 29.5.14, @testing-library/react-native 13.3.3, react-test-renderer 19.1.0. Use `npm ci` in mobile; lockfile pins the resolved graph.

Native APIs for later integration: `CameraView` and `useCameraPermissions` from expo-camera; `useAudioPlayer` from expo-audio and `speak`/`stop` from expo-speech; `lockAsync`/`unlockAsync` from expo-screen-orientation; `activateKeepAwakeAsync`/`deactivateKeepAwake` from expo-keep-awake; `SafeAreaProvider`/`SafeAreaView` from safe-area-context; `File`/`Paths` from expo-file-system and `shareAsync` from expo-sharing. Consult SDK 54 docs for lifecycle and platform details before use. No adapters are implemented here.

Camera and audio plugins both set `microphonePermission: false` and `recordAudioAndroid: false`, with Android `RECORD_AUDIO` blocked. Inspected SDK 54 installed camera/audio plugin implementations and config-plugins iOS permission helper: false deletes the iOS usage key, and false avoids plugin Android recording permission. This is config inspection, not a native build/device permission test. Expo Go has its own binary permissions. Orientation defaults to unrestricted; iPad requires full screen to support future orientation locking.

## Verification

- `npx expo install --check`: PASS, dependencies up to date.
- `npx expo-doctor --verbose`: PASS, 18/18 after installing SDK-matched expo-asset and expo-constants. Initial run was 16/18, missing asset peer and duplicate asset/constants; corrected.
- `npm run typecheck`: PASS after the demo implementation landed; an intermediate run failed with TS2307 and consequent TS7006 errors while that file was absent.
- `npm run test:core`: PASS 26 tests after the demo implementation landed; an intermediate run had 21 passed and 1 failed while that file was absent. Test script includes core and app tests. QA tests are separate and not run here.
- `npm run test:native`: FAIL, no matching native tests yet. Jest expects `tests/**/*.native.test.ts(x)` and does not silently pass without tests. Owners should name component tests accordingly and rerun.
- `npx expo export --platform ios --output-dir dist --no-bytecode --max-workers 2`: PASS, 583 modules and JS bundle. This verifies bundling, not native compilation or device behavior. Expo logs an automatic `src/app` Router-root detection despite this entrypoint not using Router.
- `npx expo start --offline --port 18954 --max-workers 2`: started on previously unused port; `GET /status` returned HTTP 200; stopped only that command's session. An initial attempt combining --offline with --localhost was rejected by CLI, corrected.
- `npm audit --omit=dev --json`: 14 advisories (1 low, 11 moderate, 2 high); no automatic audit fix performed. Review dependency advisories before release.

`expo install` initially returned an error after npm changed the CLI it was running; subsequent check and Doctor passed. Initial unrestricted React test renderer install failed peer resolution; installed renderer 19.1.0 matching React instead.

Manual smoke when a compatible iPhone is available: from mobile run `npm ci`, then `npx expo start --go`, scan its QR with the iPhone Expo Go SDK 54 build, and confirm the training-only/115 text and safe-area status bar render. Camera, audio, rotation, background behavior and permissions are NOT TESTED on hardware. Clinical content and actual camera-processing privacy remain unverified.

## Scaffold follow-up

Task `task_579e5faaee2d`, dispatch `ctx_5034a7d2b33f`: after the app demo implementation landed, `npm run typecheck` passed and `npm run test:core` passed all 26 tests on the requested rerun. Native component tests are expected in later UI/platform tasks; the existing `test:native` no-tests failure remains documented above. `mobile/App.tsx` ownership is released to PM.

Dispatch `ctx_6d98477ff8f0`: reconciled the existing scaffold without overwriting it; current `npm run typecheck` and `npm run test:core` both passed, the latter with 26 tests. App ownership remains with PM.
