# M3-CORE-QA — independent behavioral acceptance

Task `task_6164bc916518`, dispatch `ctx_31630de988f9`. This review tested the public API in `mobile/src/core/index.ts` independently of the implementation's original tests. Verdict: **accepted for pure mock-core behavioral acceptance**; separate code review and integration/native/medical gates remain outstanding.

## Files created

- `mobile/tests/qa/core-acceptance.test.ts` — nine public-API acceptance tests built with `node:test` and `node:assert/strict`, with no dependencies.
- `docs/mobile/CORE_QA.md` — this review and evidence.

## Verification

Node `v24.18.0`.

| Command | Result |
|---|---|
| `node --test mobile/tests/qa/core-acceptance.test.ts` | PASS — 9 tests, 9 passed, 0 failed. |
| `node --test mobile/tests/core/core.test.ts mobile/tests/app/flow.test.ts mobile/tests/qa/core-acceptance.test.ts` | PASS — 30 tests total, 30 passed, 0 failed. This includes all 21 existing core/root-flow tests (including the six root-flow tests) and the nine new acceptance tests. |

The new tests exercise fatal priority on the last step in both event orders, independent fatal/tracking pauses, duplicate synthetic progress IDs, malformed/stale/unknown signal-shaped input, wrong-step batches, script pause/resume and no-catch-up behavior, retry identity, idempotent stop, serialized result fields, null score/pass, and rejection of unknown config fields/score operators.

## Root navigation audit

Read-only review of `mobile/src/app/flow.ts` and all six tests in `mobile/tests/app/flow.test.ts` found **no P0/P1 navigation defect**. The reducer gates countdown and permission navigation by generation when the callback carries a generation; suspend invalidates calibration/countdown work, clears checks, and stale countdown completion is ignored. Existing six tests cover camera denial/camera-free routing, check-list gating, countdown generations, suspend invalidation, stale permission with a generation, and the limited seizure route.

One integration caveat, below P1 on current evidence: `permission.generation` is optional, and an untagged stale permission callback is accepted while the flow is on `UI-02` or `UI-02b`. Reproduction: start (`UI-01` → `UI-02`), back (generation increments), start again (`UI-01` → `UI-02`), then deliver the first request's `{type:'permission', granted:true}` without `generation`; it navigates to `UI-03`. No production caller is present in `mobile/App.tsx` or `mobile/src`, so impact is unverified. Root integration should always attach the captured request generation.

## Limits and handoff

These checks establish only deterministic pure-core behavior. They do not validate React/Expo lifecycle, camera permissions or processing, device audio, persistence, UI recovery, clinical correctness, or any medical claim. No core regression failed; code changes still await the separate reviewer required by the task.
