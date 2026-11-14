# VR07 R4 — independent software acceptance with assessed P2 limits

**ACCEPT measured software visual readiness. VR07-L01 is resolved; release the existing VR08 task for owner handoff.** No reproducible unresolved P0/P1 remains in the tested available software scope. The P2 contrast/composition exceptions below remain open. This does not approve public release, clinical content or physical iPhone/Android behavior. Backend stays OWNER_HOLD.

Independent reviewer `term_be127493-054c-46e0-9be1-24a6521a6797`; task `task_032b112444db`; actual dispatch `ctx_3221dfade7ac`; coordinator `term_2bef669a-54aa-4f71-a5e6-0d8d682e99fc`. Date2026-11-14 Asia/Saigon; command timestamps UTC. Candidate: Gemini SAME VR06 `task_a92a0f8e652f`, settled dispatch `ctx_2be5bf016510`, completion `msg_a386364f2423`, per current R4 specification. No UI authorship or helper workers. Historical rejection: `docs/mobile/evidence/visual-recovery/vr07-r3-rejected/VR07_FINAL_QA.md`.

## Scope, source and assertions

Deliberate writes: this report, `docs/mobile/VR07_FINAL_QA.md` and new root `evidence/visual-recovery/vr07-r4-*` evidence only. Standard Playwright CLI also generated local `.playwright-cli` session logs/snapshots. No product/test/package/independent-QA, checkpoint, ledger, backend, Git state, Figma, medical meaning, paid/cloud/publication edits. No permission grant, recording, participant media or emergency call.

Branch read from `.git/HEAD`: `feat/vinh-app-state-machine`; HEAD `30a4c4b13608e42faefbb67c824cae7d8695616d`. Product files are untracked, so HEAD alone is insufficient. Full identities/diff: `vr07-r4-source-audit.json`, `vr07-r4-candidate.diff`, `vr07-r4-r3-comparison.json`.

| File | SHA256 |
|---|---|
| `mobile/App.tsx` | `63F762FB6B31D129383597757F1C35C77153E7E359FAB61CB10D83E3309E98C8` |
| New `mobile/tests/ui/completion-reachability.test.tsx` | `6193DD7C07468BEA57CD4456CB375E4C37A37EE1E9D8D862A7550B4E51F2F3A4` |
| Independent16 QA | `6A5F3DFF12F2FAA77F93156692FF7D4B443E96F840F4A24136758834C0623F10` |

Fresh audit: **17/17 protected**, **27/27 baseline non-UI** unchanged; independent16 intact. Since R3 only App changed among previously recorded source files; completion test is new. `vr07-r4-app-from-r3.diff` reconstructs old App from preserved baseline/diff, reproducing exact R3 SHA `1D85BAB559B5B7E0FC739CEB78AE81731C1476F3EE8AA382884FE8D869A89609`. Changes are ScrollView import/wrappers, responsive completion arrangement and completion/interruption styles. Callbacks, permission generation guards, timers, resources, session/result logic and clinical wording are unchanged. Final manifest verifies source stability.

No existing behavioral assertions were removed since R3. New tests exercise both App completion routes and resume/results, but ScrollView-prop assertions are not geometry proof. The third test named resume/finish only presses resume; browser proof independently covers finish. The earlier label-only contrast test is not credited as color evidence. No weakening of domain assertions or fabricated physical outcomes found.

Current `CORE_API.md` mock contract is preserved: mock/manual provenance, validated events, synthetic progress, unknown physical metrics, `assessment:not_assessed`, `score:null`, `pass:null`, independent pause reasons, explicit fatal clearance/history, stopped/completed distinction and new retry identity. No live CV or confidence-derived physical count. Fresh fault-path suites cover malformed/stale/duplicate input, late callbacks, fatal precedence and recovery. This is software contract acceptance, not medical approval.

## Fresh commands and results

Windows PowerShell, Node24.18.0. Each full command array, cwd, UTC times, exit and output is retained in `vr07-r4-<gate>-command.json` and `.log`. Wrapper: `python evidence/visual-recovery/vr07-r4-run.py <gate>` from repository root; underlying commands below run from `mobile`.

| Gate / command | Actual outcome |
|---|---|
| `node node_modules/typescript/bin/tsc --noEmit` | Exit0 |
| `node --test tests/core/*.test.ts tests/app/*.test.ts tests/qa/*.test.ts tests/platform/policy.test.ts` | Exit0, **46/46**,0 failed/skipped |
| `node node_modules/jest/bin/jest.js --runInBand` | Exit0, **71/71**, **9/9 suites** |
| Same Jest with `tests/qa/visual-recovery-contract.native.test.tsx --runInBand --verbose` | Exit0, **16/16**; included in complete suite too |
| `node node_modules/expo/bin/cli install --check` | Sandbox exit1/EACCES preserved as `deps-sandbox*`; authorized same-command retry exit0/up to date |
| `node C:/Users/vinhle/AppData/Local/npm-cache/_npx/89957a0324271eeb/node_modules/expo-doctor/build/index.js` | Exit0, **20/20** |
| Expo CLI `export --platform web --output-dir ../evidence/visual-recovery/vr07-r4-web` | Exit0,307 modules,two JS bundles |
| Expo CLI `export --platform ios --output-dir ../evidence/visual-recovery/vr07-r4-ios` | Exit0,674 modules,Hermes JS; no device launch |
| `python evidence/visual-recovery/vr07-r4-audit.py` | Exit0,protected17/non-UI27/independent16 match,26 reference frames |
| `python evidence/visual-recovery/vr07-r4-browser-run.py acceptance` | Final exit0/CLI exit0, **12 completion + 6 interruption cases**, **3 result navigations**, no execution errors |

Browser uses installed `C:/Users/vinhle/AppData/Roaming/npm/playwright-cli.cmd -s=vr07-r4-sol run-code --filename=evidence/visual-recovery/vr07-r4-acceptance.js`, a new named Chrome session at127.0.0.1:19007. Existing `node tools/mobile/vr-pm-static.mjs evidence/visual-recovery/vr07-r4-web 19007` serves the fresh isolated export; port was absent before start. Raw actual rectangles/ancestor clipping, five interior hit points, trusted wheel/pointer events, scroll offsets, typography/colors, screenshots and destination text: `vr07-r4-acceptance-measurements.json`. Its passed flag is the **behavior gate**, not a global contrast/AA verdict.

Infrastructure/review failures remain honest: initial restricted `orca` resolution failed; same executable succeeded under authorized escalation. Attempts1–3 used my nonexistent fatal-heading selector; a Python/PowerShell Unicode edit had failed to change it, diagnosed and corrected by direct patch. Attempt4 measured six cases but rejected points3px inside rounded bounding corners (outside the painted button), therefore did not click and timed out waiting for results. Final points are inside the actual rounded shape; target identity, ancestor clipping, trusted-event and destination assertions remain. Four failed attempts are preserved `vr07-r4-attempt1-*` through `attempt4-*`; none count as product PASS. No product edits, installs or security-policy changes.

## VR07-L01 closure: actual scroll, text and pointer behavior

Both drowning and limited seizure reach completion through real UI/manual synthetic controls after a fatal event is explicitly cleared. Each module: **844×390 default/1.3×,667×375 default/1.3×,390×844 default,320×740 at1.3×**. Actual text-leaf font size **and line height**, including nested safety text, grow at least1.29×. No layout overrides, font-scaling suppression, DOMclick, force click, coordinate compensation or full-page substitute.

All12 cases establish heading initially within clip; warning, complete regular safety text and115 independently reachable; CTA within clip; five interior points hit the intended action. Trusted positive mouse wheel changes intended scroller at enlarged landscape and reveals safety. Heading then scrolls off normally: not all content fits simultaneously. At320×740 enlarged, actual trusted pointerdown/up/click on `Xem kết quả` navigates into truthful results for **both modules**.

Representative drowning values (seizure independently repeats shared view):

| Viewport/text | Initial heading y | Reached CTA y | Reached115 y | ScrollTop at safety |
|---|---|---|---|---|
|844×390 /1|40..74|165..213|252..271|0,content fits |
|667×375 /1|40..108|236..284|343..362|0,required text/actions already fit |
|844×390 /1.3|44.80..133.20|231.80..281.80|352.80..377.80|**57**,trusted positive wheel |
|667×375 /1.3|44.80..133.20|216.80..266.80|337.80..362.80|**72**,trusted positive wheel |
|390×844 /1|205..273|401..449|508..527|0 |
|320×740 /1.3|65.59..198.20|425.30..475.30|598.30..623.30|0,text/actions fit |

Actual viewport before/safety/action images: `vr07-r4-{drowning,seizure}-completion-<width>x<height>-<scale>-*.png`. Inspected representative844/667/390/320, both results, compact/enlarged interruption and history. Completion CTA measures240×48 in default landscape; no blocking overlay at sampled hit points. These replace R3's inaccessible completion proof.

All six interruption sizes prove resume/finish reachable. Trusted resume returns to retained fatal state; provider resume does not erase fatal. Final enlarged667 trusted finish reaches `Phiên đã dừng` with fatal history retained, never clinical pass. Current history/result text preserves unassessed/unmeasured and mock/draft labeling. History visibly reports storage failure and retains in-memory result; no persistent-storage PASS.

## Contrast and individually assessed P2 limits

Actual font size/weight/family, foreground alpha, ancestor-composited background and opacity are recorded. Sampled ancestors have opacity1. Normal threshold4.5:1;3 only at24px regular or18.667px bold and above. No whole-app/native/2m AA claim.

| Affected sample | Measured ratio / threshold | Disposition |
|---|---|---|
| Completion title/body/prompt/CTA | White on `#0A7C6D` or inverse, **5.101**;3 for28px/900 title,4.5 for normal text | PASS sampled |
| Safety text/115 | `#9A3412` on `#FFF7ED`, **6.882/4.5** | PASS sampled |
| Completion check glyph | White on composited `[54.1,147.58,135.28]`, **3.672/3** | PASS sampled |
| Interruption heading/body/finish | **18.723/3**, **12.611/4.5**, **18.723/4.5** | PASS sampled |
| **VR07-A05 P2: interruption resume label, default text** | White on `#0F9D8A`, **3.382/4.5**, **18px/800**. At1.3×,23.4px bold qualifies for3 and passes. | **Known FAIL, assessed/deferred**, not AA PASS. Reduced font crossed large-text threshold. Readable/actionable in captures and trusted tests; no blocked action or concealed safety/fatal text. Recommend existing darker brand token or qualifying typography in bounded later UI work. |

| Remaining issue | Assessment |
|---|---|
| VR07-V01 P2, narrow enlarged composition | At320×740/1.3× decorative check intrudes into safety card's lower blank/right area; actual safety words/115 and action stay readable/reachable. Interrupted finish label wraps to many lines, each word/action remains visible/clickable. Recommend nonshrinking illustration spacing and stacked narrow actions later; no observed P1 obstruction. |
| VR05-ISS-02 P2 | System-font fallback; brand glyph/wrapping fidelity remains different. Actual fallback was measured, not Be Vietnam Pro/native equivalence. |
| VR05-ISS-04 P3 / web feedback P2 | Unchanged filesystem/storage/export limitation: R3 actual export gave generic failure; current history again shows save failure and in-memory recovery. No export/download/persistence PASS. Native storage/share UAT pending. |
| VR05-ISS-05 P3 | Native home indicator/safe area NOT TESTED; no speculative duplicate inset. |
| Shared draft completion context | Pre-existing drowning-context sentence also appears after seizure demo, unchanged by R4. Flag to owner/medical reviewer; no clinical correctness or procedure approval granted. Do not present DRAFT content as validated. |

These P2 exceptions are retained explicitly, not hidden by test/bundle success. They do not reproduce the prior P1 inability to reach/read safety and continue. Software acceptance is qualified accordingly; future fixes need affected verification.

## Coverage, reference comparisons and reuse

`vr07-r4-reused-evidence-hashes.json` verifies **144/144** R3 artifact hashes and records original manifest hash. Source-identical C01 preview/no-AI copy, A01–04 contrast, E01 three trusted denied routes, integrated Settings/stale metadata, normal/fatal/tracking/recovered geometry stay CLOSED in their measured scope. Final complete regressions/export checks are fresh.

26 local Figma-reference frames /43 historical render entries remain hashed. Inspected all five R3 comparison sheets: onboarding/denial/selection/setup/rotation/loading, calibration/lock/countdown, all drowning steps/CPR, warning/tracking/fatal/recovered, seizure prep/error/result, completed/interrupted, fatal/clean results. **Local verified references, no live Figma access.** Historical wrong-state/occluded UI05b/UI09b/UI10/UI11a images remain historical, not current PASS. Accepted R3 current captures cover unaffected states; R4 refreshes affected completion/interruption/results/history. No26-frame recapture or false native fidelity claim.

R3 smoke retained helper failures and real deferred export failure, so reuse is of individually measured accepted states, not a newly green full script. Affected Figma composition retains brand completion/check illustration and dark interruption/two actions, with smaller text and explicit truthful mock/training/results copy. Font/narrow composition differences remain assessed above.

## Platform verdict and owner handoff

**Web:** affected behavior PASS in measured Chrome sizes; sampled completion contrast PASS; interruption resume default-label contrast P2 FAIL/deferred; storage/export limited. **Mocked native:**71/71 and independent16 PASS. **Physical iPhone/Android: NOT TESTED** for camera/Settings/orientation/safe area/Dynamic Type/audio/storage/share/2m/participant usability. iOS JS export is not native launch. Clinical acceptance remains owner/medical reviewer only.

Owned Chrome `vr07-r4-sol` closed exit0. Only owned QA server session89472 interrupted (termination exit1); port19007 listener check returned no rows. No other worker/server stopped. Final source/evidence/report hashes and cleanup: `vr07-r4-final-verification.json`.

Next decision: PM may proceed with **existing VR08 owner handoff**, carrying these P2 exceptions and device/medical checklist. Finish that handoff then PAUSE/report per owner directive; backend remains held. This worker does not dispatch VR08, approve release or edit the ledger.
