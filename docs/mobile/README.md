> Current14/11/2026: VR01–08 READY FOR IPHONE UAT with assessed P2; owner physical testing NOT TESTED. Development pauses after handoff and backend is OWNER_HOLD. Use [VR08 iPhone handoff](VR08_IPHONE_UAT_HANDOFF.md) for the current Metro/QR/account steps and28case checklist. Source/web/mocked evidence is separate from device acceptance.
# First AIde mobile prototype

This is a **training-only, draft Expo demonstration**, not a live emergency tool or medically approved first-aid instruction. If a real person needs help, call **115**. The current app runs deterministic mock scenarios, with optional camera preview; the preview is not computer vision, and a completed mock is never a medical pass. Current SDK58 acceptance and the precise iPhone checklist are in [`UX_UI_FINAL_ACCEPTANCE.md`](UX_UI_FINAL_ACCEPTANCE.md).

## Start on an iPhone

Prerequisites: Node.js/npm, this repository, and Expo Go on the iPhone. Dependencies are already locked in `mobile/package-lock.json`.

In PowerShell, from the repository root:

```powershell
Set-Location mobile
if (-not (Test-Path node_modules)) { npm.cmd ci }
npm.cmd start -- --go --lan --port 8081 --max-workers 2
```

The help command checks the locally installed Expo CLI's flags before using them. `npm.cmd` avoids PowerShell's `npx.ps1` script-policy issue; the verified start command launches Expo Go mode over LAN on port 8081 and prints a QR code. Keep the server terminal open. Put the iPhone and computer on the same Wi-Fi/LAN, open the iPhone Camera app, scan the QR, and tap the Expo Go link. If iOS asks, sign in to the same Expo account in Expo Go and the CLI; this task does not sign in for you. If the LAN cannot reach the computer, consult the installed `npx.cmd expo start --help` and Expo's connection guidance before selecting a different connection mode.

This project now uses Expo SDK **58** (installed Expo **58.0.25**, React Native **0.88.1**, React **19.3.0**). It was migrated through Expo tooling to match the owner's reported **Expo Go SDK58**, preserving application source/features. The current server manifest reports `sdkVersion:58.0.0` and `runtimeVersion:exposdk:58.0.0`. See [`SDK58_MIGRATION.md`](SDK58_MIGRATION.md) and the official [upgrade walkthrough](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/). Physical iPhone compatibility remains **NOT TESTED** until the owner opens this updated project on that phone. Record the actual Go/iOS version and complete error text if a mismatch remains.

The earlier SDK54 App Store assumption is superseded by the owner's Go58 report, the actual Metro mismatch and newer official SDK58 guidance. Expo Go can use only the native libraries included in its installed app. If Han's future provider needs a native library or native configuration not included in Expo Go, integration crosses the [Expo development-build boundary](https://docs.expo.dev/workflow/customizing/) and requires an agreed target runtime and separately approved build path. No EAS, TestFlight, App Store submission or paid service was used.

To stop the local development server, use `Ctrl+C` in its terminal.

## Two-minute owner walkthrough

The exact screen text can vary with platform rendering. Both traces use synthetic/manual events only.

1. Tap **Bắt đầu**; confirm the training-only and 115 warning. On the permission screen tap **Demo không cần camera** (or deny camera first and use the same recovery option). Choose drowning, continue through placement/rotation/resource placeholder, manually tick shoulders, doll and lighting, and wait for the short ready/countdown steps.
2. After the countdown, the training trace starts automatically. Do not tap the **Tạm dừng kịch bản** playback button unless you intend to pause it. The deterministic drowning trace takes about **32 seconds**: synthetic warning → clear, synthetic fatal pause → clear, then step progression to mock completion. Verify the fatal pauses on the current step and its event stays in history. The trace's pacing is presentation timing, not a medical threshold.
3. Open the result, then **Lịch sử**, select the result and tap **Xuất kết quả**. Return and try **Thử lại**; retry creates a new session. In another run, use internal controls to start/clear warning and fatal, pause/resume tracking, or **Dừng** / continue to view an interrupted result. These controls are visible test fixtures, not detected actions.
4. Select the seizure demo and complete its one-item preparation. Its trace also starts automatically after countdown; the single synthetic fatal event, clear and mock completion take about **11 seconds**. Check the demo-only result, then repeat History/Export. In preparation, run **Thử loa** and confirm you hear it or see failure feedback.
5. To inspect foreground recovery, start a training run, background the app, return, and explicitly tap **Tiếp tục sau khi quay lại**. The session should not advance while backgrounded. To inspect permission recovery, begin again, deny the system prompt, and use retry/settings or the camera-free route.

Results are local demonstration JSON when the platform storage API is available; export is an explicit user action and opens the platform share sheet when available. A successful share-sheet invocation does not confirm delivery. In the current React Native Web smoke, `expo-file-system` reports unsupported: the app retains the result in memory and shows a persistence warning. History selection remains usable; export reports an unavailable/failure status on that platform. Native filesystem persistence has not been tested. Current physical iPhone permission, camera, speaker, orientation, background, filesystem and share-sheet behavior is **NOT TESTED**; see [`ACCEPTANCE.md`](ACCEPTANCE.md) for the complete manual/device gate.

The current final report is [`UX_UI_FINAL_ACCEPTANCE.md`](UX_UI_FINAL_ACCEPTANCE.md). [`IMPLEMENTATION_REPORT.md`](IMPLEMENTATION_REPORT.md) preserves the earlier SDK54 delivery history; it does not establish current compatibility. Use the **Expo SDK58 iPhone UAT** terminal's QR while that server is alive; the verified advertised URL is `exp://192.168.2.10:8081` and can change with the network. Do not launch a second Metro on8081.

## Evidence limits

The source has automated mock/core/UI/native-adapter tests and web/iOS JavaScript bundle evidence, but that does not verify a native build or a physical iPhone. No live AI/CV provider, recording, video upload, or camera-derived scoring is present. Local processing is a design intent, not a verified device privacy claim. Procedure, prompt, threshold, severity and public medical language remain draft until a medical reviewer approves them.

