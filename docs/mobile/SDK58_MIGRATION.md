# Expo SDK 58 migration evidence

Scope: mobile dependency and configuration alignment for the existing training-only prototype; no medical, scoring, CV or web changes. Expo's [upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) and [upgrade guidance](https://github.com/expo/skills/blob/main/plugins/expo/skills/expo-upgrade/SKILL.md) were consulted along with the SDK [55](https://expo.dev/changelog/sdk-55), [57](https://expo.dev/changelog/sdk-57), and [58](https://expo.dev/changelog/sdk-58) release notes. SDK 55 drops legacy architecture; SDK 57.0.9+ addresses the documented Hermes memory regression; SDK 58 notes that iOS 27 window resizing can affect orientation locks. No native project directories were present or generated.

## Direct dependency snapshot

| Package | Before (declared) | After (installed) |
| --- | --- | --- |
| expo | ~54.0.0 (54.0.38 installed) | 58.0.25 |
| expo-asset | ~12.0.14 | 58.0.21 |
| expo-audio | ~1.1.1 | 58.0.12 |
| expo-camera | ~17.0.10 | 58.0.14 |
| expo-constants | ~18.0.14 | 58.0.16 |
| expo-file-system | ~19.0.24 | 58.0.13 |
| expo-keep-awake | ~15.0.8 | 58.0.4 |
| expo-screen-orientation | ~9.0.9 | 58.0.4 |
| expo-sharing | ~14.0.8 | 58.0.23 |
| expo-speech | ~14.0.8 | 58.0.4 |
| expo-status-bar | ~3.0.9 | 58.0.5 |
| react / react-dom | 19.1.0 / 19.1.0 | 19.3.0 / 19.3.0 |
| react-native | 0.81.5 | 0.88.1 |
| react-native-safe-area-context | ~5.6.0 | 5.11.1 |
| react-native-web | ^0.21.0 | 0.21.4 |
| @testing-library/react-native | ^13.3.3 | 13.3.3 |
| @types/jest / @types/react | 29.5.14 / ~19.1.10 | 30.0.0 / 19.3.0 |
| @types/node | transitive only | 26.6.6 direct |
| jest / jest-expo | ~29.7.0 / ~54.0.18 | 30.5.2 / 58.0.14 |
| react-test-renderer | ^19.1.0 | 19.3.0 |
| typescript | ~5.9.2 | 6.0.3 |

## Commands and outcomes

Node 24.18.0, Windows. `npm install expo@^55.0.0` and `npx expo install --fix` passed; `npx expo install expo@^57.0.0 --fix` passed with Expo 57.0.33; `npx expo install expo@^58.0.0 --fix` passed. Expo added sharing and status-bar plugins. The first native test run failed because the renderer was 19.2.3 while React was 19.3.0; `npm install --save-dev --save-exact react-test-renderer@19.3.0 @types/node` fixed alignment. TypeScript 6 required explicit Jest and Node types in tsconfig. PowerShell's script policy rejected `npm` in the sandbox; subsequent checks used `npm.cmd`.

- `npm.cmd run typecheck`: PASS.
- `npm.cmd run test:core`: PASS, 45 tests.
- `npm.cmd run test:native -- --runInBand`: initial concurrent run had one 5-second timeout; isolated rerun PASS, 28 tests in 6 suites.
- `npx.cmd expo install --check`: PASS, dependencies up to date.
- `npx.cmd expo-doctor@latest`: PASS, 20/20 checks.
- `npx.cmd expo export -p ios --clear --output-dir .expo-sdk58-export`: PASS, 671 modules bundled; temporary export removed. This is a JavaScript bundle, not native iOS compilation or a device test.

npm reported 23 audit findings (1 low, 22 moderate) and a pending install-script approval for `@parcel/watcher`; no forced audit fix or script approval was applied. Expo emitted color-environment warnings during export. No Expo Go device, camera, audio, orientation, persistence, or native build was verified by this migration.

For manual handoff, restart Metro with a cleared cache using `npm.cmd start -- --clear` from `mobile` (the coordinator owns the existing Metro terminal). On the owner's iPhone with the reported SDK 58 Expo Go, open the project and exercise the training warning, camera permission/denial recovery, mock session and fatal clearance, speaker test, orientation transitions, result persistence and export; record actual device and OS results. Medical review and independent technical review remain required.
