# First AIde — Repository Instructions (DRAFT)

> This file is prepared for review before being added to the actual repository. Follow existing repo instructions if they conflict; surface the conflict before editing.

## Mission and boundaries
- First AIde is a **training-only** first-aid practice app, not a live emergency tool.
- Round 1: child drowning practice flow and **one** seizure-related error demo. No classroom dashboard, production mobile app or extra modules until specifically approved.
- **Vinh:** application, config-based state machine, UI, audio, scoring, results, orchestration and capture-session coordination.
- **Han:** camera perception, person/doll/pose/objects, compression measurement and CV-derived signals.
- **Medical reviewer:** must approve procedures, prompts, thresholds and public medical claims before release. Do not edit medical meaning autonomously.

## Read before editing
1. `README.md` (actual repo source of truth), then `ARCHITECTURE.md`.
2. For data changes: `docs/contracts/AI_SIGNALS.md` and `docs/DECISIONS.md`.
3. For state machine: `docs/modules/DROWNING_STATE_MACHINE.md` and `docs/TEST_PLAN.md`.
4. For task scope: `tasks/VINH_BACKLOG.md`; for workflow: `docs/CODEX_WORKFLOW.md`.
5. Inspect current `git status`, relevant callers, tests, config and existing conventions. Do not assume these draft paths already exist in repo.

## Engineering rules
- Prefer the smallest complete change, reuse existing code, and avoid dependencies without a concrete need.
- Keep **CV inference**, **signal interpretation**, **state transition**, **UI/audio** and **result persistence** separately testable. Do not over-abstract: a few modules are sufficient for the prototype.
- Never let the state machine consume camera frames directly; it consumes validated data/events through an adapter.
- Module steps, thresholds, severities and prompt IDs belong in **versioned module config**, not buried in UI code.
- Do not infer *breath counts* from a continuously high `mouth_to_mouth` confidence. Require a defined distinct-event contract or use visibly labeled mock/manual test input.
- Handle noise, dropped input, duplicate events, timing, camera permission failure and recovery deterministically.
- Fatal errors pause and resume the current step **after clearance**; fatal history remains in results. No passed result if a fatal error occurred in the session, as specified by current draft.
- Use clear local timestamps/monotonic elapsed time per session; do not assume frame rate is fixed.

## Definition of done for a code task
- State exact files changed and why; link to requirement/decision.
- Tests cover the normal flow plus at least one negative/fault path; run typecheck/build if available.
- Report actual commands and pass/fail outcomes; never claim unrun checks passed.
- Give a human-readable manual test and state unverified behavior.
- Do not touch Han-owned model or training scripts unless explicitly authorized.
- Do not commit, push, merge, publish, deploy or install third-party hooks without approval.

## Privacy and safety
- No raw participant videos, consent forms, identifying metadata or secrets in Git.
- Training clips only from consenting adults, stored separately from code; no public upload by default.
- Camera processing on-device is a **design requirement**, not a verified current property. Do not claim it until confirmed.
- Preserve a prominent training-only warning and emergency-number instruction in the UX.

## Codex output format
- Summary; files touched; tests run (with results); risks/assumptions; next human decision.
- When a contract or medical behavior is unresolved: **STOP at the boundary**, offer minimal alternatives and request owner approval. Continue work on independent mocked components where possible.
