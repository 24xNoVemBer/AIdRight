---
name: first-aide-signal-contract
description: Review or integrate the Han-to-Vinh camera signal API, sample packet validation, mock/live adapter, compression and breath event semantics, timestamp handling, and contract tests in First AIde.
---

# First AIde Signal Contract

1. Read `docs/contracts/AI_SIGNALS.md`, `docs/DECISIONS.md` and producer/consumer code in actual repo. Label any field or behavior not explicitly agreed with Han **OPEN**.
2. Produce compact schema table and compatibility assessment before code changes. Version the contract when any field/event meaning changes.
3. Validate types/ranges (`confidence` 0..1, finite time/count), missing data, monotonic time, packet loss and duplicate samples.
4. Keep CV provider and app adapter separate; do not alter Han-owned code. In mock mode, flag simulated events conspicuously.
5. Count breaths/compressions only with a documented authority and event/idempotency rule. Do not infer from presence confidence alone.
6. Add contract tests and an example packet; report what is mock verified, live verified or unresolved. Require Han+Vinh approval for breaking contract changes.
