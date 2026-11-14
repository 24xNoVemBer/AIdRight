# VR05 independent PM disposition

Run `run_ac9074bfef84`; audit task `task_bd2c795cdbb7`, dispatch `ctx_600592b58a15`, completion `msg_006030e4f5fe`. Review date 2026-11-13 Asia/Saigon. Sol High is reviewer, Gemini remains implementation writer. No UI source edited by PM.

## Decision

ACCEPTED as a 26-frame and major-flow coverage inventory, WITH CORRECTIONS REQUIRED in existing VR06 `task_a92a0f8e652f`. The worker's blanket "100% PASS" means accounted-for coverage only; it does not certify all visual/functional/device gates. Five audit entries need independent disposition below. Do not repeat accepted VR01–04 work merely to inflate screenshots.

Independent checks: all 27 baseline non-UI entries (including existing tests/config) match baseline-source-manifest.json; independent16 QA SHA256 remains `6A5F3DFF12F2FAA77F93156692FF7D4B443E96F840F4A24136758834C0623F10`; all referenced app-render paths in 26-frame JSON exist. These checks do not prove every older render reflects later shared style changes. Current typecheck/core46/native57 evidence is accepted VR04 baseline; VR05 is read-only, not a new hardware test. Report's18 protected entries is its selected subset, not a reduction of protection.

## Stable issue decisions

| ID | PM assessment | Required action / acceptance |
|---|---|---|
| VR05-ISS-01 P2 | Verified hidden scroll affordance: TrainingScreens ScrollViews explicitly hide indicators, including fatal/normal/recovered/tracking; compact enlarged copy requires scrolling. | Fix appropriate scroll affordance without occluding text/controls. Targeted normal/fatal667x375 and844x390 stress proof plus pointer/negative checks. Native appearance NOT TESTED. |
| VR05-ISS-02 P2 | System font is documented fallback; brand-font difference remains genuine. No font asset presently bundled. | May defer with individual impact/recommendation: fallback preserves legibility/function; branded glyphs/wrapping remain limitation. No invented licensing blocker or owner-permission prerequisite. No dependency merely to close cosmetic issue. |
| VR05-ISS-03 P2 | REJECTED AS UNSUPPORTED. PM viewed actual `figma-UI02b-18-2.png` (node18:2): guide cards are plain text. No settings toggle/tri-fold graphic exists. | Correct report/JSON ledger to rejected-reference-error; retain history. Do not add invented artwork. Reassess guide text under ISS-06. |
| VR05-ISS-04 P3 | Web JSON download is an enhancement, not a broken agreed native share flow. Web truthfully reports unavailable; local history retained. Platform module protected. | DEFER OUT OF VISUAL SCOPE with impact/recommendation. Native share-sheet UAT required. No new download feature. |
| VR05-ISS-05 P3 | NOT REPRODUCED / DEVICE CHECK. App.tsx SafeAreaView already includes bottom edge on cameraRegion. Web6px is not proof native home-indicator collision. | Move to physical-device UAT limitation. Do not add insets.bottom twice without evidence. Record source fact, not speculative defect. |
| VR05-ISS-06 P1 | Independently verified intended Expo Go permission-denied recovery guidance is wrong/incomplete. Reproduction below. | Correct platform/host-aware instructions and provide safe native settings action on denied route; preserve retry/camera-free, handle settings rejection, add focused regression. No permission bypass. |

## VR05-ISS-06 — permission recovery defect

Source: `mobile/src/ui/PreparationScreens.tsx`, UI-02b around300–355, always renders Android Chrome and iPhone Safari/aA guidance, including Settings -> First AIde. Intended React Native Expo Go route is neither Safari nor necessarily a separately installed First AIde app. Denied screen has Retry and camera-free buttons but no settings action. `mobile/App.tsx` requestPermission around195–208 does not consume canAskAgain; Open Settings around330 only exists under cameraRegion, false on denied onboarding screen. Concrete recovery/navigation-content defect, not camera/CV assertion.

Reproduce: render App, press Start, mock/request camera returns `{ granted:false, canAskAgain:false }`. UI-02b offers retry which cannot show another system dialog; displayed browser/First AIde directions mismatch Expo Go host. Existing application test covers denial then camera-free, not permanent-denial settings recovery. Physical OS behavior NOT TESTED by PM.

Expected: native denied route explains preview only/no recognition and settings for hosting app (Expo Go or standalone as applicable); native Open Settings invokes existing supported Linking action with failure feedback; retry normally re-requests after user changes permission; camera-free stays operable. Web retains browser instructions without native-only promises. No microphone request, automatic permission changes, session start, inference or recording. Validate official platform/Expo docs before asserting exact OS labels.

Acceptance: focused denied/canAskAgain=false, native settings invocation/failure, camera-free recovery, no silent camera start and web/native copy distinction regressions. Updated denied web image and pointer path where available. Actual iPhone Settings navigation NOT TESTED. New UI regressions stay under mobile/tests/ui/**; existing app/core/platform and independent QA tests unchanged.

## Evidence accuracy required in VR06

- Correct26/26 to coverage accounted for with per-state platform limits, not universal visual PASS.
- Literal palette contrast rows are reference calculations, not measured DOM/native/global AAA compliance.
- Reused screenshots affected by global tokens/layout are historical references unless currentness established; source equivalence of one case does not prove shared styles unchanged. Refresh only affected after states.
- Hardware camera, safe area/Dynamic Type/share/audio/2m and clinical approval stay separate NOT TESTED/PENDING.
- No repeated tasks/Run, UI/core rewrite, speculative padding, fabricated Figma asset or invented medical result.

Next: dispatch existing VR06 after audit writer settled. Independently review changes/tests/evidence; reject under same task if needed. Then VR07 full current gates and VR08 fresh Metro launch/UAT handoff.
