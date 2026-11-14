# Current mobile acceptance — VR08 handoff

**READY FOR IPHONE UAT / OWNER_REQUESTED_PAUSE.** Current authoritative reports: [UX_UI_FINAL_ACCEPTANCE.md](UX_UI_FINAL_ACCEPTANCE.md), [VR08_IPHONE_UAT_HANDOFF.md](VR08_IPHONE_UAT_HANDOFF.md), [independent VR07](VR07_FINAL_QA.md). Physical iPhone/Android are NOT TESTED. Backend task_98e9ec665b1e is BLOCKED OWNER_HOLD, not automatically activated afterVR08.

## Actual software evidence

| Gate | Accepted current evidence | Scope |
|---|---|---|
| Source | PM hash reconciliation39files/0mismatches; protected17/non-UI27 intact; App SHA25663F762FB6B31D129383597757F1C35C77153E7E359FAB61CB10D83E3309E98C8 | Current uncommitted/untracked source, not HEAD alone |
| Typecheck/core/native | tsc exit0; core46/46; native71/71 in9suites; independent16 included in71 | Native services mocked |
| Dependency/build | dependencies up to date; Doctor20/20; web307modules/iOS674modules exports exit0 | iOS JS export, not physical install |
| Visual/interaction |26frame inventory accounted; accepted source/web repairs;12completion+6interruption cases,3result navigations, trusted pointer and real1.3x computed text stress | Chrome actual viewports; no blanket26visual/native/AA/2m claim |
| Launch infrastructure | current Metro/localhost+LAN/status/SDK58iOSmanifest/launchasset HTTP200 | Host-side evidence; phone routing/account still owner test |

Exact logs/hashes: root evidence/visual-recovery/vr07-r4-final-verification.json; docs/mobile/evidence/visual-recovery/vr08-source-check.json and vr08-runtime.json. Failed historical smoke attempts remain failed; accepted states are individually documented rather than a fabricated all-green aggregate.

## Screen/state coverage

UI01/02/02b onboarding/permission/recovery; UI03 selection/future-disabled; UI04/04b/04c setup/rotation/mock loading; UI05/05b manual calibration; UI06 countdown; UI07a-d/UI07 training; UI08/08b warning/tracking; UI09/09b fatal/clear/resume; UI10a/10/10b limited seizure demo; UI11a/11c completed/interrupted; UI11/11b results plus History/retry. Mapping and evidence-currentness are in VR05_COVERAGE_AUDIT.md and VR07_FINAL_QA.md. UI source is not proof of clinical correctness or hardware behavior.

## Remaining assessed issues

- P2 VR07-A05 default18px resume-label contrast3.382:1 below4.5.
- P2 VR07-V01 narrow enlarged decorative overlap/long stop label; content/actions remain reachable in measured cases.
- P2 system font differs from Be Vietnam Pro; no pixel-perfect certification.
- Web storage/export generic failure, in-memory result retained; native persistence/share remains NOT TESTED.
- Device safe-area/rotation/camera/audio/DynamicType/settings/2m pending.
- Shared completion has pre-existing drowning-context sentence after seizure demo; content remains DRAFT for owner/medical review. No approved procedure/threshold/scoring/CV.

## Physical owner gate

Record device/iOS/Go version, date, PASS/FAIL/BLOCKED and evidence against all28cases in VR08_IPHONE_UAT_HANDOFF.md. Require actual grant/deny/retry/settings, camera-free+preview, audio/TTS/priority, orientation/background, warning/fatal/multiple-pause/resume, stop/complete/retry, results/history/persistence/share and default/large text. Previous owner opening an older app does not accept this source. Never infer device PASS from web/Jest/Metro.

## Historical baseline preserved

The former SDK58 pre-Visual-Recovery map (28native tests/older smoke) is preserved at evidence/visual-recovery/vr08-pre-handoff-ACCEPTANCE.md. It is historical evidence, superseded by this map for current counts/readiness. No source, tests or historical failures were erased.
