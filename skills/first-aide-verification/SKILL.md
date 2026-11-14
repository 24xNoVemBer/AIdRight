---
name: first-aide-verification
description: Review, test or accept First AIde changes with reproducible evidence, mock-vs-live honesty, mobile camera/audio smoke checks, privacy safeguards and medical review gates.
---

# First AIde Verification

1. Read `AGENTS.md`, `docs/TEST_PLAN.md` and the exact changed code. List the requirement and affected callers/config/tests first.
2. Check high-risk invariants: fatal error pause+resume, no score pass after fatal, no phantom step transition, no double count, invalid/missing data handling, no unapproved medical wording.
3. Run focused tests; then typecheck/build if scripts exist. For web UI, validate HTTPS mobile permission/audio and large-distance readability manually; if not physically run, mark NOT TESTED.
4. Check privacy: no raw video, participant identity, consent form or secret in commits/logs; no network upload added without authorization.
5. Separate evidence tiers: static review; mock-unit PASS; browser PASS; real-phone PASS; Han-live integration PASS; medical reviewer approval. Never collapse them into one generic PASS.
6. Report findings prioritized by severity, file/line, reproduction, actual test commands/results, unverified work and a minimal fix proposal. Do not deploy or commit.
