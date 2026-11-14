# Drowning Module — State Machine Spec (DRAFT)

**Owner:** Vinh. **Source:** assignment's five-step flow and diagram. **Medical status:** NOT REVIEWED; software behavior only. **Do not call this a certified clinical protocol.**

## 1. States: avoid mixing UI and domain logic

- Session screen phase: `welcome | permissions | scenario | setup | countdown | training | results` (names PROPOSED).
- Training machine: `currentStepId` + `mode = running | paused_fatal | paused_tracking` (tracking pause OPEN).
- Persistent session records: `fatalEverOccurred`, error timeline, elapsed time, step score, counters and module config version.

## 2. Five sequential steps (GROUNDED design draft)

| ID | UI name | Completion rule from assignment | Known issue |
|---|---|---|---|
| `check` | Kiểm tra phản ứng | `hands_on_shoulders >= 0.7` for 1 s | signal absent from sample packet |
| `call` | Gọi 115 | manual confirm | large temporary button; voice future scope |
| `airway` | Ngửa đầu, nâng cằm | `head_tilted >= 0.7` for 1 s | confidence semantics to confirm |
| `breaths` | 5 hơi thổi đầu tiên | count 5 distinct breaths | raw continuous signal cannot count events |
| `cycle` | 30 ép : 2 thổi | repeat as config defines | number of cycles to finish OPEN |

No backwards step transitions in the normal training path. After fatal fix, resume **same step**; do not skip or reset.

## 3. Error types and expected UI

| Error | Signal/condition | Severity in assignment | Behavior |
|---|---|---|---|
| `lifted` | `doll_lifted >= 0.8` continuously >=0.5 s | fatal | interrupt audio, red warning, pause, wait clear |
| `rate_slow` | `rate_bpm < 100` in `cycle` | warning | queue prompt, no pause |
| `rate_fast` | `rate_bpm > 120` in `cycle` | warning | queue prompt, no pause |
| `no_tilt` | `mouth_to_mouth` without `head_tilted` in relevant steps | warning | queue prompt, no pause |
| `object_in_mouth` | seizure demo signal | fatal | separate seizure module config; red warning |

**Important:** `for_s` is continuous elapsed time, **not N frames**. One active error must not deduct points on each incoming frame; deduplicate via event lifecycle. Warn at most once/10 seconds per error as draft; fatal reminder every 3 seconds as draft. All durations are proposed thresholds until reviewed.

## 4. Transition algorithm (illustrative, no code dependency)

1. Validate packet, handle unknown/missing tracking state.
2. Rule evaluator updates duration windows and active errors.
3. Process fatal priorities before step-completion events.
4. On fatal start: keep `currentStepId`, set `mode=paused_fatal`, record fatal occurrence and timestamp; stop metronome and interrupt prompt.
5. While fatal: ignore completion events, allow only clearance (define clear hysteresis with Han).
6. On fatal cleared: set `mode=running`, preserve step, counters and fatal history; issue appropriate return instruction.
7. If running and current step condition met: advance to **next** configured step only once.
8. End result based on configured finish rule and `pass_rule`; if fatal previously occurred, `pass=false`.

## 5. Example scenarios

```mermaid
stateDiagram-v2
  [*] --> check
  check --> call: reaction condition
  call --> airway: manual confirm
  airway --> breaths: head tilt condition
  breaths --> cycle: 5 distinct breaths
  cycle --> results: configured finish rule
  check --> paused_fatal: fatal detected
  call --> paused_fatal: fatal detected
  airway --> paused_fatal: fatal detected
  breaths --> paused_fatal: fatal detected
  cycle --> paused_fatal: fatal detected
  paused_fatal --> check: clear, if saved=check
  paused_fatal --> call: clear, if saved=call
  paused_fatal --> airway: clear, if saved=airway
  paused_fatal --> breaths: clear, if saved=breaths
  paused_fatal --> cycle: clear, if saved=cycle
```

## 6. Test invariants

- No skipped steps, no double advances, no advancement during fatal.
- Error activation only after sustained threshold; cancel short spikes.
- Fatal clears → resumes exact previous step without wiping history.
- Fatal at any time → final session `Chưa đạt` even if numeric score high.
- Compression count and breath event cannot double-count on duplicate packets.
- Timeouts, invalid config and missing camera produce understandable recoverable behavior.
- Config version stored in result, so two sessions can be compared.

## 7. Unresolved clinical and engineering questions

Refer to `docs/DECISIONS.md` for definitive list; **do not implement fake certainty**. Team must get medical review before publishing first-aid instructions.
