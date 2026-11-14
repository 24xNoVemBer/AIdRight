# Han ↔ Vinh: AI Signal Contract (DRAFT — sign-off required)

**Owners:** Han (producer / signal semantics), Vinh (consumer / adapter). **Status:** PROPOSED. **Không sửa tên trường một phía.**

## 1. Mục đích và ranh giới
Han trả về quan sát/tín hiệu từ camera; Vinh quyết định bước, lỗi, UI, lời nhắc và kết quả theo quy tắc. AI detector **không** cần biết đang ở bước nào; State Machine **không** đọc ảnh.

## 2. Packet mẫu từ tài liệu phân công

```json
{
  "t": 12.47,
  "person_found": true,
  "doll_found": true,
  "signals": {
    "doll_lifted": 0.92,
    "hands_on_chest": 0.10,
    "head_tilted": 0.05,
    "mouth_to_mouth": 0.00,
    "object_in_mouth": 0.00
  },
  "compression": { "active": false, "rate_bpm": null, "count": 0 }
}
```

- `t`: elapsed seconds (sample assignment; monotonicity/reset policy OPEN).
- `signals`: confidence 0..1; threshold and duration from module config, not hardcoded in Han model.
- `compression.rate_bpm`: instantaneous/estimated rate? window and null semantics **OPEN**.
- `compression.count`: described as accumulated count inside cycle, but also reset when cycle changes; **ownership of reset is ambiguous**.
- Packet target around 15 Hz, **not a guarantee**. Timeout/drop handling required.

## 3. Critical gaps — do not guess

| ID | Gap | Why it blocks realistic integration | Provisional strategy |
|---|---|---|---|
| C-01 | `hands_on_shoulders` in step config but not packet | Cannot confirm reaction check by AI | mock manual confirmation, explicitly labeled |
| C-02 | `mouth_to_mouth` is continuous confidence, not distinct breath events | Cannot count exactly 5 or 2 without repeated/false increments | require `breath_event` edge/count or agreed signal processing |
| C-03 | `compression.count` reset owner | Duplicate counts or desynchronization between modules | choose one authority: CV cumulative + adapter delta, or explicit reset command |
| C-04 | `object_in_mouth` visibility/definition | Seizure demo false positives / unsafe claims | define precise event + camera constraints |
| C-05 | runtime/integration mode | Direct browser library? Web worker? bridge? latency/performance | test on agreed Android/iPhone |
| C-06 | timestamp, packet order, unknown status | Duration thresholds and pause behavior unreliable | monotonic session clock, out-of-order policy |
| C-07 | person/doll lost >2 s handling | UX and domain timers unspecified | non-destructive guidance pause policy to approve |
| C-08 | confidence calibration and hysteresis | flicker false fatal alerts | thresholds and `for_s`, optionally clear threshold |

## 4. Proposed TypeScript interface (illustrative, not approved schema)

```ts
export interface RawSignalPacket {
  t: number; // seconds since session start
  person_found: boolean;
  doll_found: boolean;
  signals: Record<string, number>;
  compression: {
    active: boolean;
    rate_bpm: number | null;
    count: number;
  };
}
```

Validate finite numbers, bounds, required fields, timestamps, missing data, unknown signal keys. Unknown does **not** mean confidently negative; document the behavior.

## 5. Semantic event contract — proposal

`RawSignalPacket → SignalAdapter → RuleEvaluator → {type, time, payload}`. Examples:
- `ERROR_STARTED('lifted')`, `ERROR_CLEARED('lifted')`
- `STEP_CONDITION_MET('head_tilted')`
- `BREATH_DETECTED(eventId)` **only if Han and Vinh agree on edge semantics**
- `COMPRESSION_DETECTED(countId)` **only with a clear count authority**
- `TRACKING_LOST`, `TRACKING_RECOVERED`

## 6. Contract test matrix

- Correct packet (nominal), delayed packet, non-monotonic packet, out-of-range confidence, missing fields.
- Signal 0.9 for 0.2 s must not trigger `for_s=0.5`; >=0.5 s continuous must trigger once; short false gaps policy TBD.
- Repeated breath/count notifications must not increment twice.
- `doll_found=false` >2 s must issue guidance; **pausing timer** is a pending decision.
- Reconnect after temporary CV outage without resetting session by default.

## 7. Sign-off

- [ ] Han confirms transport/runtime on target phones.
- [ ] Han confirms signal names, ranges, confidence meaning, available FPS.
- [ ] Han + Vinh choose event/count semantics for breaths and compressions.
- [ ] Han + Vinh agree on tracking-lost and recover policy.
- [ ] Vinh version-locks schema; both add contract tests.

**Không công bố demo AI thật trước khi xác minh số liệu thực tế.**
