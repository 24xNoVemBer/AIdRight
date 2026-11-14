# Han ↔ Vinh integration handoff

**Status:** interface boundary identified; live CV contract and provider are **not implemented**. Han owns camera perception, person/doll/pose/object detection and compression measurement. Vinh owns the app, session lifecycle and the adapter from validated provider output to semantic events. This handoff records requirements to agree before implementation; it does not approve model behavior or medical meaning.

## Current boundary

The app's [`CORE_API.md`](CORE_API.md) accepts validated semantic mock events, not frames or raw confidence packets. The published `SemanticProvider` type has `provenance: 'mock' | 'manual'`, `start(sessionId, emit)` and `stop()`, but there is currently **no live Han provider, raw-packet schema, capability negotiation, or confidence-to-event adapter**. App uses `createDemoSession()` and scripted/manual controls. `CameraPreview` in `src/platform/camera.tsx` only displays the rear camera preview and reports platform status; it does not produce perception signals.

The future data path is bounded to:

```text
Han-owned runtime and raw observations
  → Vinh-owned schema/freshness/session adapter
  → agreed semantic events with provenance and identity
  → existing core reducer and app/UI
```

Do not pass camera frames into the core or add a fake provider that labels preview or mock activity as live AI. Do not change `kill_test_1/` or Han-owned model/training assets as part of integration.

## Contract decisions required before a live provider

Han and Vinh should publish a versioned contract and examples before wiring a runtime. At minimum, agree:

- **Runtime and capability:** browser/web worker, native module, or another agreed local runtime; supported iPhone model/iOS version; whether it can run inside the selected SDK 54 Expo Go app. Declare capabilities explicitly (available signals, measurement support, readiness and failure reason). An unsupported capability is `unknown`/unavailable, never confidently negative. Do not infer on-device processing until the path is inspected and measured.
- **Version and session binding:** schema version; immutable session ID supplied at start; provider instance/epoch that changes on restart or reconnect; unique event ID; event/source provenance; monotonic `elapsedMs` or a documented source-clock mapping. Reject stale epochs, duplicate IDs, old-session callbacks, invalid ranges and regressing time. Do not use frame count or assumed FPS as a clock.
- **Freshness and health:** timestamp units and origin, maximum packet age, ordering policy, heartbeat/readiness, dropped-frame/outage detection, unknown-vs-negative semantics, retry/recovery sequence and cleanup/cancellation. Define what happens when person or doll tracking is missing, how long until guidance is emitted, and whether the session timer pauses. The pause/recovery policy is currently unresolved and requires Han + Vinh agreement.
- **Semantic event authority:** define edge/identity semantics and one count authority for every discrete action. A continuously high `mouth_to_mouth` confidence is **not** a breath count. Before any breath progression, provide distinct `breath_event` IDs or an agreed cumulative counter with reset/epoch semantics. Compression count likewise needs one authority (CV cumulative count with adapter deltas, or a documented reset/event contract); never count the same event in both provider and app. Until agreed, use only visibly labelled manual/mock progress.
- **Signal meaning:** publish units, ranges, calibration, unknown/missing states, quality/confidence meaning and hysteresis/freshness. Do not choose clinical thresholds, severity, prompts, step completion or clearance criteria in the adapter. `object_in_mouth` definition and its use for the one-error seizure demo require Han's signal definition and medical reviewer approval.
- **Latency and iPhone performance:** agree an end-to-end budget before implementation; measure capture-to-semantic-event latency, throughput, dropped/stale observations, memory/thermal behavior and recovery on the target physical iPhone. Report observed p50/p95 and worst-case against the jointly agreed budget. No numeric latency target or iPhone performance claim is established here.

The existing draft [`AI_SIGNALS.md`](../contracts/AI_SIGNALS.md) records unresolved signal details. [`DECISIONS.md`](../DECISIONS.md) D01–D07 and D15 remain owner decisions; this document does not close them.

## Expo / native runtime boundary

Current dependency set is Expo SDK 54 with Expo Camera 17 and the standard Expo native adapters. JavaScript web and iOS bundles have been reported passing, but physical iPhone installation and compatibility with the installed Expo Go build are **UNKNOWN / NOT TESTED**. For a JS provider using only modules already in Expo Go, validate matching SDK and test on the selected iPhone before claiming compatibility.

If Han's provider requires custom native code, a native library not bundled in Expo Go, or native configuration unavailable in Expo Go, Expo Go cannot exercise that provider. Han + Vinh must agree the runtime and target device first; the owner must then choose a development-build path. No build, service, account, or distribution action is authorized by this handoff. See Expo's [custom native code guidance](https://docs.expo.dev/workflow/customizing/) and [Expo Go compatibility guide](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/).

## Required handoff artifacts and sign-off

Before any real signal is wired into progression, Han should deliver:

1. Runtime/capability note and target iPhone/iOS combination.
2. Versioned raw schema with nominal, unknown, stale, out-of-order, duplicate, dropped-input and restart examples.
3. Contract for unique breath/compression event identity and count/reset authority, plus tracking-loss/recovery semantics.
4. Measured latency/reliability results on the target iPhone against the agreed budget; mock or desktop measurements do not substitute.
5. Han + Vinh approval of the adapter boundary and contract tests. Medical reviewer approval of any procedure, signal interpretation, prompt, threshold, severity or public medical claim before release.

Until these gates close, maintain the camera-free mock and label every manual action as synthetic/demo. A mock completion proves only that the software trace can reach its configured unassessed result.
