# Native adapter API (implementation in progress)

Import from `mobile/src/platform/index.ts`. Training only; camera preview does not supply AI signals. Physical devices are not yet verified.

- `CameraPreview({enabled, onStatus})`: rear preview, reports `idle | loading | ready | denied | unavailable | error`. It never requests permission; call `getCameraPermission()` or `requestCameraPermission()` from an explicit user action. Both return `{granted, canAskAgain}`. Keep the same component mounted across calibration/countdown/training; set `enabled` false when outside the region. Background releases the native preview; foreground rechecks permission and remounts. To retry an error, toggle `enabled` false then true. Handle status visibly.
- `speakerTest(): Promise<void>`, `speak(text, priority?: 'normal' | 'fatal'): Promise<void>`, `stop(): Promise<void>`: failures reject; fatal interrupts current audio. Speech is temporary Vietnamese output; no microphone or recording. Stop on leaving and handle rejections.
- `setTrainingOrientation(training): Promise<void>`: serialized landscape/portrait requests; failures reject on native. Web is a no-op. `useTrainingWakeLock(enabled, onError?)` owns the screen-awake tag while enabled and foregrounded, cleans it up on leave; report errors visibly.
- `loadResults(): Promise<SessionResult[]>`, `saveResult(result): Promise<void>`, `exportResult(result): Promise<'shared' | 'unavailable'>`, `clearResults(): Promise<void>`: local versioned JSON; validate inputs and stored data, reject failures. Session ID deduplication is idempotent. Explicit `exportResult` opens a share sheet only when available; integration should retain in-memory results if persistence fails and provide export as a user action.

All operations may reject on OS failure; callers must catch and offer recovery. No recording, upload, CV, clinical scoring, or medical approval is implied.

## Integration details and limits

The camera checks SDK availability and existing permission on each enable/foreground, but does not prompt. A grant or failure retry requires toggling `enabled` off then on; `onStatus('error', message)` includes permission and mount errors. `CameraView.active` is iOS-specific; unmounting handles release across platforms. The caller must own a stable preview region and catch permission calls.

`shared` means the system share sheet was invoked successfully, not that a recipient completed a share. The exported file is a JSON envelope in the app cache; it may remain there until OS cleanup. The file store uses a single synchronous overwrite, not a crash-atomic transaction, and file access can fail on web; keep the result in memory and surface failure. Results reject unknown fields and invalid schema, but callers must ensure string identifiers and timeline values contain no participant identifying information. Reusing an existing session ID is a no-op.

Audio `speak` resolves on completion or interruption and rejects speech errors; normal cues are ignored during active fatal speech. `speakerTest` resolves on completion or cancellation and rejects on timeout or startup failure. Both invoke `stop` before starting, and a fatal cue preempts a prior cue or speech; call `stop()` on teardown. `useTrainingWakeLock` has an asynchronous cleanup and reports activation/release errors using the latest callback. The orientation controller serializes requests; each returned promise reports that particular request's result.
