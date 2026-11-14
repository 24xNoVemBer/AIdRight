# M5 Visual QA

**Verdict: Pass for the supplied React Native Web renders.** No P0 or P1 visual defects were observed in the requested screenshots. This is a rendered layout review, not a native device or medical review.

## Evidence inspected

Viewed the actual PNGs at their supplied sizes:

- `welcome-390x844-final.png` and `welcome-320x740-final.png`
- `calibration-844x390-final.png`
- `training-844x390-final.png`, `warning-844x390-final.png`, `fatal-844x390-final.png`, and `tracking-844x390-final.png`
- `result-390x844-final.png` and `history-390x844-final.png`

Read `docs/mobile/evidence/visual-smoke.json`, `docs/mobile/DESIGN_HANDOFF.md`, and `docs/specs/2026-11-10-ui-ux-design.md`. The smoke record reports no overflow and no fake clock or battery in these web captures. Its warning, fatal, and tracking status bounds are within the 844×390 viewport; the reported boxes span x=28.7–514.7 and y=177.8–203.2 (screen coordinates).

## Findings

### P0 / P1

None observed. The 320×740 welcome screen keeps the safety copy and primary actions inside the viewport. The 844×390 calibration controls are readable and generously sized. Training metrics without readings show “Chưa đo”. Warning, fatal, and tracking states pair distinct symbols with text; the fatal capture clearly says the session is paused and uses a high-contrast red surface. Welcome and training captures include the training-only/DRAFT or simulation labels and the 115 instruction. No fake OS time or battery is visible.

History visibly retains the result while showing the persistence error: “Kết quả vẫn còn trong phiên này”. It does not claim a disk save. The visible result page is a viewport capture; its event list continues below the bottom edge, so scroll reachability was not established from this image alone.

### P2 / comparison limits

The handoff names Figma file `NXHHRTDV58TV5yHlfcYan9`, page `15:2`, but records that the requested Figma screenshot bytes were unavailable. Therefore this review uses the supplied V2 UX spec and handoff as its comparison boundary; it makes no pixel-level Figma-difference claims. The layout broadly follows those references: portrait entry/results, landscape training, a prominent prompt, and text-plus-symbol statuses.

These screenshots are React Native Web captures, not hardware. They do not establish 2 m legibility, native safe-area behavior, physical-device control sizing, or device orientation behavior. The web-only `expo-file-system is not supported on web` warning is expected; the visible in-memory history message is consistent with that limitation.
