# First AIde — Architecture (DRAFT / PROPOSED)

**Owner:** Vinh (application/integration), reviewed with Han (computer vision). **Status:** architecture proposal, **not** evidence of existing implementation.

## 1. Goals and non-goals

### Round 1 goals — GROUNDED
- Browser-based phone app (initially one Android + one iPhone target), rear camera over HTTPS.
- Child drowning training sequence with audio prompts, monitoring and result screen.
- Seizure demonstration with one dangerous-action signal (`object_in_mouth`).
- Safe integration with Han's signals; local result file for test session; no raw video uploaded.

### Not in current sprint
- Full offline mobile distribution, school/classroom dashboard, certificates, payment, 6 modules, production-ready inference everywhere.

## 2. Proposed logical architecture

```mermaid
flowchart TD
  Camera[Phone camera / getUserMedia] --> CV[Han: Computer Vision provider]
  CV --> Adapter[Signal Adapter / validate + normalize]
  Mock[Mock Signal Provider] --> Adapter
  Adapter --> Rules[Rule Evaluator / debounce + events]
  Config[Versioned module JSON] --> Rules
  Config --> SM[State Machine / session lifecycle]
  Rules --> SM
  SM --> Audio[Audio Manager / metronome]
  SM --> UI[Phone UI / state-driven rendering]
  SM --> Results[Local session results / export]
  Config --> Audio
```

The **adapter boundary** is fixed conceptually; whether Han runs Web MediaPipe/ONNX in-browser or via another runtime **must be decided** with Han. Do not silently introduce a server just to bypass integration difficulty.

## 3. Component responsibilities

| Component | Owner | Input | Output | Notes |
|---|---|---|---|---|
| Camera UI | Vinh | user permission | media stream/status | HTTPS; browser limitations |
| CV provider | Han | camera frames | raw signal packet | model/measurements Han owns |
| Signal Adapter | Vinh + Han contract | raw packet | validated normalized packet | reject bad data; preserve timestamps |
| Rule Evaluator | Vinh | packet + module rules | semantic events | duration threshold, debounce, step scope |
| State Machine | Vinh | events + module config | immutable/equivalent state snapshot | no direct CV or DOM dependency |
| Audio Manager | Vinh | prompt IDs, priority | audio/bip playback | fatal preemption and cooldown |
| UI | Vinh | state | screen/scores/alerts | from 2 m, landscape for training |
| Results | Vinh | session history | local result JSON/export | no raw video |
| Dataset orchestration | Vinh, Han labels | consent + capture plan | controlled data session | user identity codes, separate storage |

## 4. Lifecycle sketch

`WELCOME → PERMISSIONS → SCENARIO → CAMERA_SETUP → COUNTDOWN → TRAINING → RESULTS`

During TRAINING, keep separate **domain state** (`currentStep`, counters, error history) and **interruption state** (`running`, `paused_fatal`, `paused_signal_lost` — final policy OPEN). A fatal event does not reset step or erase history.

## 5. Module configuration

A module declares `module`, `version`, `steps`, `done_when`, `errors`, `prompt` identifiers and `pass_rule`. **Schema is not approved yet.** Sample fields in project assignment are examples, not fully executable specification. Validate before load and reject unknown/invalid fields (don't ignore dangerous unknown rules).

## 6. Data storage, timing and failure modes

- Use monotonic elapsed time from the active session for `for_s`; ignore/reject out-of-order timestamps according to agreed contract.
- Avoid assuming 15 FPS delivery is exact; missing packets/camera loss must have an explicit policy.
- Maintain event idempotency / edge semantics for discrete breaths and compression counts.
- Test if browser TTS/autoplay needs a user gesture; preload recorded audio for final demo once medically reviewed.
- On permission denial, unsupported browser, camera rotation or low visibility, show recovery instructions rather than silently advancing.

## 7. Technology decision (PROPOSED, NOT INSTALLED)

Start with existing repo stack. If no app exists, prioritize **TypeScript + Vite + simple web UI**, with minimal dependencies. A framework (React, Vue, etc.) must be justified by current UI complexity and existing team skills. Browser tests may use Playwright when the app exists. No backend is required for mock-driven prototype by default.

## 8. Validation gates

1. Mock-driven core: deterministic 5-step scenario and fatal recovery tests.
2. Real browser: HTTPS camera + audio on test phones.
3. Han integration: contract agreement + real signals + latency and false-alert tests.
4. Human usability and medical review before any public demonstration presented as validated.

Related: `docs/contracts/AI_SIGNALS.md`, `docs/modules/DROWNING_STATE_MACHINE.md`, `docs/DECISIONS.md`, `docs/TEST_PLAN.md`.
