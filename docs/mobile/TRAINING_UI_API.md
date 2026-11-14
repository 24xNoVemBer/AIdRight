# Training UI API (draft)

Import `TrainingScreen`, `ResultScreen`, and `HistoryScreen` from `mobile/src/ui/TrainingScreens`. All are presentational; the root owns camera, session clock, effects, navigation and persistence.

- `TrainingScreen`: `state: SessionState`, `demoControlsOpen: boolean`, `onToggleDemoControls`, `onNext`, `onWarningStart`, `onWarningClear`, `onFatalStart`, `onFatalClear`, `onTrackingPause`, `onTrackingResume`, `onStop`, `onContinue`, `onFinish`; optional `seizureDemo?: boolean` selects the one-error demo label. `onNext` is disabled while any pause reason exists. Callbacks represent synthetic input only; root must explicitly clear fatal and separately resolve other pause reasons.
- `ResultScreen`: `result: SessionResult`, `onRetry`, `onHome`, `onExport`, `onHistory`; optional `seizureDemo?: boolean` labels the limited demo. Results always display unassessed metrics and assessment.
- `HistoryScreen`: `results: readonly SessionResult[]`, optional `error?: string | null`, `onSelect(result: SessionResult)`, `onHome`.

Callbacks are zero-argument unless noted. Parent should place the training screen above its persistent camera preview; its surface is translucent. All timing comes from the supplied core snapshot. No camera, scoring or clinical inference is performed here.
