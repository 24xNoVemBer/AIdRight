# First AIde — Test Plan / Quality Gates

**Purpose:** prevent mock-only success from being reported as real model success. **Owner:** Vinh, Han for CV verification.

## Gate 0 — Repo and spec readiness
- [ ] Read actual repo, branch/working tree and installed dependencies.
- [ ] `docs/contracts/AI_SIGNALS.md` pending decisions recorded.
- [ ] Draft clinical text and module config clearly marked not medically approved.

## Gate 1 — Pure state-machine unit tests (mock; no camera)

| ID | Input | Expected |
|---|---|---|
| ST-01 | valid sequence of five step completion events | each transition exactly once, configured order |
| ST-02 | completion event for a later step | ignored, no skip |
| ST-03 | `doll_lifted` 0.92 for 0.2s | no fatal |
| ST-04 | `doll_lifted` 0.92 for 0.7s | exactly one fatal record, paused on same step |
| ST-05 | fatal cleared | resumes saved step, fatal history retained |
| ST-06 | fatal before result | `pass=false` even with high score |
| ST-07 | repeated high warning confidence | prompt throttled, no repeated per-frame deductions |
| ST-08 | duplicated breath/count events | counts once (once event contract defined) |
| ST-09 | out-of-order/invalid/missing packet | rejected or handled according to approved policy |
| ST-10 | invalid module config or unknown `done_when` | explicit validation failure, no silent pass |
| ST-11 | signal disappears for >2s | prescribed guidance, no phantom transition |
| ST-12 | empty/no camera/permission denied | screen recovers or communicates failure safely |

## Gate 2 — Web app smoke tests
- [ ] Typecheck, unit test, build commands all actually executed with results logged.
- [ ] Open over HTTPS on test Android and iPhone; camera rear selection, denial and retry tested.
- [ ] User gesture unlocks browser audio; speech/bip visible/correct even if autoplay blocked.
- [ ] Readability at 2 m, landscape training screen, no critical tap mid-exercise except agreed call confirmation.
- [ ] Figma 01–11 mapped (do not assume access to private Figma link without permission).

## Gate 3 — Han integration (requires real implementation)
- [ ] Real camera signal packet follows agreed contract; file/schema version pinned.
- [ ] Validate timing, dropped frames, duplicates, drift and low-light behavior.
- [ ] At least one complete real-doll flow and one fatal-trigger→clear flow recorded in test log.
- [ ] Distinguish detection precision/recall and end-to-end UX correctness.
- [ ] DO NOT report MAE 1.88 from four reference clips as validated live-camera performance.

## Gate 4 — Session and pilot
- [ ] 10 successive sessions without hang; each produces one result with errors/scores/duration/config version.
- [ ] Result export inspected for raw video and personal data leakage.
- [ ] Pilot participants adult, consent collected separately; team/medical safety review.
- [ ] Record deviations and unresolved errors without fabricating pass status.

## Reporting format for each Codex task

```md
Task: ...
Files changed: ...
Tests executed: `...` => PASS/FAIL (actual output summary)
Manual check: ...
Not tested: ...
Dependencies/decisions: ...
Next owner action: ...
```
