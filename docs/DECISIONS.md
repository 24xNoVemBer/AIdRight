# First AIde — Decision Log (OPEN until approved)

**Convention:** `OPEN / APPROVED / REJECTED / SUPERSEDED` with decision owner, date and source link. Codex may **propose**, not approve on behalf of Han, Vinh or medical reviewer.

| ID | Decision to close | Owner(s) | Status | Proposed starting point |
|---|---|---|---|---|
| D01 | AI inference inside browser or external bridge? | Han + Vinh | OPEN | browser preferred; benchmark first |
| D02 | `hands_on_shoulders` available? | Han | OPEN | mock/manual fallback visibly labeled |
| D03 | How to count breaths without repeated confidence? | Han + Vinh | OPEN | distinct `breath_event`/cumulative count |
| D04 | Who resets compression count? | Han + Vinh | OPEN | one source of truth, no dual-reset |
| D05 | End after how many 30:2 cycles? | team + medical reviewer | OPEN | config-based, no guessed default |
| D06 | Camera/tracking lost: pause timers or just prompt? | Han + Vinh | OPEN | >2s guidance; pause policy unapproved |
| D07 | Final medical wording/steps and thresholds | medical reviewer | OPEN | draft only; no public release |
| D08 | Browser stack (TypeScript/Vite/framework) | Vinh | OPEN | inspect existing repo first |
| D09 | Test devices (Android/iPhone/browser versions) | Vinh + team | OPEN | select one of each |
| D10 | HTTPS local test path | Vinh | OPEN | inspect environment; no unnecessary backend |
| D11 | Audio voice recording and reviewer | team + medical reviewer | OPEN | temporary TTS for private tests |
| D12 | Storage/export shape and retention period | Vinh + team | OPEN | local JSON result, no raw video |
| D13 | Consent process + participant schedule | team | OPEN | adults only, consent before recording |
| D14 | Severity/score semantics and dedup policy | Vinh + medical reviewer | OPEN | fatal-ever => not pass; warnings no per-frame penalty |
| D15 | Exact scope of mock/demo vs live for 15/11 | Vinh + Han | OPEN | label each demo accurately |

## Decision record template

```md
### DXX — Short title
- Date:
- Status: OPEN | APPROVED | REJECTED | SUPERSEDED
- Owner(s):
- Context / options:
- Decision and why:
- Affected files/tests:
- Evidence/source:
```

## Process
- Confirm with correct owner before changing public clinical content, signal contract or scoring rules.
- After approval, update relevant spec + test cases in same change; mention the decision ID in commit/PR.
