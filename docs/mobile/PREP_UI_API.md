# Preparation UI API

`PreparationScreen` is presentational. The parent supplies safe-area insets, navigation, camera ownership, audio and timers. The parent mounts camera preview persistently behind transparent calibration/countdown screens; optional `preview` must not create a second camera.

Props: `screen` is `UI-01 | UI-02 | UI-02b | UI-03 | UI-04 | UI-04b | UI-04c | UI-05 | UI-05b | UI-06 | UI-10a | future`; optional `message`, `speakerStatus`, `countdown` (3, 2, 1 or null), `isLandscape`, `preparing`, `checks` (shoulders, doll, light, default false), and `preview`. Optional callbacks: `onStart`, `onRequestCamera`, `onRetryCamera`, `onCameraFreeDemo`, `onChooseScenario(scenario: 'drowning' | 'seizure')`, `onContinue`, `onBack`, `onSpeakerTest`, `onToggleCheck(key)`, `onOpenHistory`, `onOpenFuture`. Classroom and future controls remain disabled regardless of callbacks. The parent owns simulated lock timing and cancels it on unchecked input; continuation requires all checks.

`Button` accepts `label`, `onPress`, `disabled`, `variant` (`primary`, `secondary`, `quiet`); `Card` accepts children and optional style; `Badge` accepts text and optional tone (`brand`, `muted`, `warning`); `SafetyNotice` displays the existing training-only / 115 warning. `textStyles` supplies reusable title, heading, body, small and caption styles. No native service is called by these components.
