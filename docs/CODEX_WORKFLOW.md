# Codex Workflow — Vinh / First AIde

## One task = one bounded change

1. **Audit:** read actual relevant repo files and `git status`; identify unknowns and existing conventions.
2. **Plan:** show goal, non-goals, existing code to reuse, touched files, proposed tests, decisions/risks.
3. **Approve:** Vinh reviews the plan; only ask team/Han for cross-ownership contracts. No autonomous medical decisions.
4. **Implement:** small complete change; avoid sweeping refactors, framework migration, speculative libraries.
5. **Verify:** unit tests + typecheck/build + browser/manual tests as applicable; negative test for high-risk behavior.
6. **Explain:** explain data path and 1–2 representative functions. Vinh demonstrates understanding, not just copies output.
7. **Review diff:** `git diff --stat`, `git diff`, `git status`; only commit after user/team approval.

## Task card template

```md
TASK ID: VXX
Goal:
Scope (files/behaviors):
Non-goals:
Inputs/outputs:
Constraints (Han-owned code, medical wording, privacy):
Acceptance cases:
Tests to run:
Deliverables:
Open decisions/dependencies:
```

## Choose Codex work mode

- Read-only analysis for repository audits, external skill security review and architecture alternatives.
- Plan-first for State Machine, integration boundary and config schema.
- Implementation for an **approved** task; locally test before merging.
- Code review focused on real bugs, correctness and regression risks. Do not use review as a replacement for real phone testing.

## Why not install many skills immediately

Project `AGENTS.md` = persistent principles; `.agents/skills/*/SKILL.md` = **conditional workflows**; task prompts = temporary constraints. Avoid repeating the same 200 lines in all three places. The skill should only activate for relevant tasks.

## Useful commands on Windows PowerShell

```powershell
git status --short
git branch --show-current
git log -3 --oneline
git diff --stat
git diff --check
node --version
npm --version
# Once package.json exists: inspect scripts first
Get-Content package.json
```

Never blindly run `npm install`, `git clean`, repo scripts, external curl pipelines or skills installation without reviewing scope and source.

## Recommended learning checkpoint

After every feature ask Codex: “Explain this change's event path, state invariant, one failure scenario and how to reproduce its test. Show exact file/functions.” Reproduce at least one test yourself before accepting.
