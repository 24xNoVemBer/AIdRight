---
name: first-aide-state-machine
description: Design, implement, test or review First AIde training session state machine, warning/fatal error lifecycle, config-driven step transitions and scoring; use for Vinh's domain-logic tasks, not CV inference.
---

# First AIde State Machine

1. Read `AGENTS.md`, `docs/modules/DROWNING_STATE_MACHINE.md`, `docs/contracts/AI_SIGNALS.md`, `docs/DECISIONS.md` and actual code. The docs are drafts; prioritize approved repo decisions.
2. Reconstruct current states and invariants. Keep camera/CV, State Machine and rendering separable; choose smallest complete change.
3. Validate all config rules and reject unknown conditions. Keep timing based on elapsed seconds, not frame count.
4. Warning: no pause; deduplicate prompt/penalty according to config. Fatal: preempt, latch, pause, clear then resume same step; preserve fatal history in result.
5. Distinguish confidence samples from **distinct events**: never turn a continuous `mouth_to_mouth` confidence into multiple breaths by frames alone. Flag unresolved contract.
6. Write deterministic unit tests for in-order steps, wrong-step event, 0.2s vs 0.7s fatal, duplicate events, error clearance, invalid config, signal loss and final `no_fatal` rule.
7. Run actual tests and report command/output, changed files, remaining risks and a concise event trace. Do not touch medical wording, Han model or deployment without approval.
