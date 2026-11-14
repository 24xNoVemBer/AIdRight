# Native V2 design handoff

## Scope and source

This handoff maps the native Expo shell to the V2 design. The authoritative reference is Figma file `NXHHRTDV58TV5yHlfcYan9`, page `15:2` (“Vòng 1 – v2 (12/11)”), read through a read-only Figma session. The source spec is [`docs/specs/2026-11-10-ui-ux-design.md`](../specs/2026-11-10-ui-ux-design.md); implementation boundaries and runtime constraints are in [`ARCHITECTURE.md`](ARCHITECTURE.md).

Figma MCP metadata was read for the page and all 26 top-level frames. Metadata confirms names, node IDs, dimensions and selected text labels. Screenshot requests for `16:2`, `23:2`, `30:2` and `40:2` returned short-lived Figma asset URLs, but not image bytes available for visual inspection here. Direct visual verification is therefore **PENDING**; there is no native/web render to compare and no screenshot comparison has passed.

## Screen inventory

Figma reference dimensions are portrait `390×844` for menu/permission/result screens and landscape `844×390` for the training flow. Implement native layout with safe areas and responsive sizing rather than fixed screenshot coordinates.

| Flow | Figma frames | Native responsibility |
|---|---|---|
| Welcome and permission | `16:2` 01 Chào và an toàn; `17:2` 02 Quyền camera; `18:2` 02b Chưa có quyền camera | Welcome/safety disclosure, camera permission request, denied-permission recovery. Request camera only; no microphone prompt. |
| Scenario and setup | `19:2` 03 Chọn tình huống; `20:2` 04 Hướng dẫn đặt máy; `21:2` 04b Xoay ngang điện thoại; `22:2` 04c Đang tải bộ nhận diện; `23:2` 05 Căn chỉnh – chưa thấy vai; `24:2` 05b Căn chỉnh – đang khóa vị trí | Drowning training is available; seizure is explicitly a demo; other modules are disabled as “Sắp có”. Explain that model/resource loading and calibration are simulated until those native services exist. |
| Training | `25:2` 06 Kịch bản và đếm ngược; `26:2`–`29:2` 07a–07d initial steps; `30:2` 07 Bước 5 – Ép tim, đúng nhịp; `31:2` 08 Bước 5 – Ép tim, cảnh báo chậm; `32:2` 08b Mất khung – tạm dừng; `33:2` 09 Lỗi chết người – nhấc búp bê; `34:2` 09b Đã sửa – tiếp tục; `35:2` 10 Co giật – lỗi vật vào miệng; `36:2` 11a Hoàn thành 5 chu kỳ; `37:2` 11c Phiên đã dừng | Landscape, dark training surface, one high-salience prompt, large metrics, state icon plus state text, audible prompt mirrored on screen. Recoverable warnings and fatal interruption are distinct states. The fatal state pauses the current step; only an explicit cleared/recovered state resumes it. |
| Demo and results | `38:2` 10a Co giật – chuẩn bị demo; `39:2` 10b Co giật – kết quả demo; `40:2` 11 Kết quả – chưa đạt; `41:2` 11b Kết quả – đạt | Keep the seizure path clearly labelled as a demo. Results preserve event history; unknown metrics and clinical assessment remain “Chưa đo” / “Chưa đánh giá”. A session with fatal history must never display a pass result. |

## Native layout and visual rules

- Use the token exports in [`mobile/src/ui/tokens.ts`](../../mobile/src/ui/tokens.ts). Colors match the V2 palette; spacing and radii provide a deliberate 4-point native scale where the spec has no named token values.
- Portrait is for menus, permission, preparation and results. Request landscape for the training region and keep the primary prompt legible at a distance; use the reference sizes of 52 pt prompt, 72 pt count, 48 pt rate, 20 pt top row and at least 14 pt supporting text as starting points, then constrain them for the available window.
- Use the platform status bar and safe-area insets. Do not recreate Figma's sample `9:41`, signal or battery labels as app content. Choose status-bar visibility/style per screen with the root app; do not draw fake device chrome.
- Pair every status color with a distinct icon/shape and text label. Maintain clear contrast on both the light `menu` and dark `training` surfaces. Disable unavailable actions semantically and visually, with accessible disabled state.
- Keep the training-only warning prominent and retain the emergency instruction from the existing approved product copy. Reuse existing wording; this handoff does not add procedure instructions or clinical claims.
- Be Vietnam Pro is the preferred face in the design spec, but no bundled font asset was verified. Use the platform system face now (iOS system font / Android Roboto). Switch to Be Vietnam Pro only after an asset is included and loaded by the app.
- Do not state that video is processed on-device until the runtime property is confirmed. For the prototype, explain camera use without making unverified privacy claims.

## Suggested shared component contracts for PM integration

These are prop suggestions, not implemented components. Keep procedure copy in versioned module configuration and metrics typed as nullable/unassessed values.

| Component | Suggested props |
|---|---|
| `ScreenFrame` | `variant: "menu" | "training"`; `orientation: "portrait" | "landscape"`; `children`; `safeArea?: boolean` |
| `ScenarioCard` | `title`; `description`; `availability: "ready" | "demo" | "comingSoon"`; `selected?`; `disabled?`; `onPress?` |
| `SetupStatus` | `phase: "loading" | "calibrating" | "locked" | "unavailable"`; `label`; `detail?`; `simulated?: boolean` |
| `TrainingHUD` | `stepLabel`; `statusIcon`; `statusLabel`; `prompt`; `elapsedLabel`; `compressionCount: number | null`; `rate: number | null`; `metricLabel?`; `paused?` |
| `SessionNotice` | `severity: "warning" | "fatal" | "recovered" | "lost"`; `icon`; `title`; `body`; `actionLabel?`; `onAction?` |
| `ResultSummary` | `result: "notAssessed" | "demoComplete"`; `fatalOccurred`; `events`; `metrics` where unavailable values are `null`; `onRepeat?`; `onExit?` |

Do not derive counts or assessment in these presentation components. A null metric should render as “Chưa đo”; an unassessed outcome should render as “Chưa đánh giá”. Training steps can be driven by the separately owned config/state-machine API.

## Disabled and simulated surfaces

- Classroom role, join/code entry, classroom view and not-yet-built modules remain visible only as disabled “Sắp có” affordances; no navigation or submission action.
- Resource/model loading and camera calibration UI are demonstrative placeholders until the underlying native service reports a real state. Label these states as simulated; do not show a fake camera preview, detection success, metric or completion.
- Native camera, audio, orientation and wake-lock behavior still needs device verification. This document records layout intent only and does not certify those capabilities.

## Verification and remaining evidence

- Figma page metadata directly inspected: top-level frames `16:2` through `41:2` (26 screens), dimensions and names are recorded above; key selected frame content and hierarchy were returned for the full page.
- Screenshot requests made for `16:2`, `23:2`, `30:2`, `40:2`; Figma returned hosted PNG URLs, with no locally inspectable image payload. Visual inspection remains pending.
- No native screens or screenshot comparison exist yet. Verify layout on an actual Expo render after PM integration, including portrait/landscape rotation, safe areas, font scaling, status bar and disabled controls.
