# First AIde — Nghiên cứu kiến trúc backend và kế hoạch triển khai

Ngày đánh giá: **12/11/2026, Asia/Saigon**. Mốc prototype: **15/11/2026**; Vòng 1: 10–25/11/2026; MVP theo README: 12/2026–4/2027.

**Chế độ: PLAN AND DOCUMENTATION ONLY.** Đây là đề xuất để Vinh duyệt, không phải quyết định đã được thông qua, mã backend đã triển khai hay xác nhận chuyên môn y tế. Phiên làm việc này chỉ tạo tài liệu này; không giao việc triển khai, sửa frontend/CV, cài package, đổi nhánh, commit hoặc deploy.

Quy ước dùng xuyên suốt:

| Nhãn | Ý nghĩa |
|---|---|
| **VERIFIED** | Đọc được trực tiếp trong mã/tài liệu hoặc có kết quả lệnh trong đợt audit này. Xác minh một tài liệu có câu đó không đồng nghĩa chức năng hay tính đúng y khoa đã được xác minh. |
| **PROPOSED** | Thiết kế, chính sách kỹ thuật hoặc thứ tự làm việc được đề xuất trong báo cáo; chưa được owner duyệt. |
| **OPEN** | Thiếu quyết định, hợp đồng, bằng chứng thiết bị hoặc phê duyệt chuyên môn. |
| **NOT IMPLEMENTED** | Không thấy phần triển khai tương ứng trong snapshot mã nguồn được kiểm tra; không suy diễn về code bên ngoài workspace hoặc công việc Antigravity chưa ghi vào đây. |

## 1. Tóm tắt điều hành — Executive Summary

**PROPOSED — Chọn Option A cho prototype 15/11: Application Core TypeScript trong trình duyệt, chạy bằng Mock Provider có nhãn, không cần server backend nghiệp vụ.** Giữ Vite, TypeScript strict và Vanilla DOM đang có. Camera preview thật không biến phiên mock thành AI thật. Dựng adapter để sau này thay provider mà không viết lại UI.

**VERIFIED — Nền hiện có:** `web/` có UI-01–UI-06, xin quyền và xem trước camera, checklist thủ công, countdown và test Playwright. `kill_test_1/` có CLI phân tích video lưu sẵn để ước lượng nhịp ép; chưa có provider tín hiệu trực tiếp nối với web. **NOT IMPLEMENTED:** core huấn luyện, config module thực thi, rule engine, fatal lifecycle, audio huấn luyện, chấm điểm, lưu/xuất kết quả và bridge/API nghiệp vụ.

**OPEN — Không thể cam kết trọn luồng AI thật ngày 15/11.** Contract chưa chốt cách đếm hơi thổi, đếm ép, thời gian, mất tracking; code Python chưa chứng minh streaming hay chạy trên điện thoại. Chỉ mở B7 khi Han cung cấp producer và bằng chứng đáp ứng contract. Option B là nhánh thí nghiệm có điều kiện, không phải cách mặc định để kịp hạn. Option C phù hợp để xem xét khi MVP thực sự cần lớp học/đồng bộ, không phải tiền đề cho vòng lặp phản hồi tại máy.

**OPEN — Xung đột quan trọng phải giải quyết ở B0:** spec UX v2 cho tự sang bước sau timeout, tự qua bước gọi 115 và kết thúc theo 5 chu kỳ/6 phút; spec state machine và decision log vẫn để completion mở hoặc xác nhận thủ công. Không chuyển các mô tả UI này thành luật y khoa đã duyệt. Có thể làm hạ tầng thuần túy bằng fixture tổng hợp trong lúc chờ.

**PROPOSED — Đường găng trước 15/11:** B0 → B1 → B2/B3 → B4 và audio tối thiểu → kết quả có provenance + xuất JSON → B6 + kiểm thử điện thoại. Chấm điểm số học, lịch sử IndexedDB và CV thật được tách khỏi điều kiện chứng minh engine mock. Nếu scope này không đủ thời gian, Vinh chọn giảm phạm vi trình diễn; không giả lập thành tuyên bố AI thật hoặc kết quả y khoa đạt.

## 2. Hiện trạng repository đã kiểm chứng — Verified Repository State

### 2.1. Snapshot và nguồn bằng chứng

**VERIFIED:** nhánh khi audit là `feat/vinh-app-state-machine`, HEAD rút gọn `30a4c4b` (`UI v2: sửa màn Vòng 1 theo review độc lập`). Working tree đã có `.gitignore` sửa và nhiều file chưa được Git theo dõi, gồm `web/`, starter-kit docs, prompts, skills và tasks. Không xem chúng là thay đổi do báo cáo này tạo. Trạng thái branch/commit không bao hàm toàn bộ nội dung hiện có trên đĩa.

**VERIFIED:** toàn bộ đường dẫn bắt buộc trong yêu cầu đều tồn tại. Chỉ thấy `AGENTS.md` tại root, không thấy hướng dẫn AGENTS lồng trong phạm vi mã/tài liệu đã quét. Ba project skill nằm ở `skills/first-aide-*`, không phải `.agents/skills/` như một số hướng dẫn starter-kit mô tả. Không cài/chuyển chúng trong đợt này.

| ID | Nguồn đọc trực tiếp | Bằng chứng và giới hạn |
|---|---|---|
| E01 | [README.md](../../README.md) | Sứ mệnh training-only, phân vai, kill test 8 clip, mốc Vòng 1/MVP. Có mô tả tầm nhìn lớp học/on-device, không chứng minh đã làm. |
| E02 | [AGENTS.md](../../AGENTS.md), [ARCHITECTURE.md](../../ARCHITECTURE.md), [START_HERE.md](../../START_HERE.md) | Quy tắc repo và kiến trúc ghi rõ DRAFT/PROPOSED; starter kit tự ghi chưa phản ánh code. |
| E03 | [PROJECT_SCOPE.md](../PROJECT_SCOPE.md), [VINH_BACKLOG.md](../../tasks/VINH_BACKLOG.md) | Scope Vòng 1, fallback mock, deadline. Checkbox chưa đánh dấu không chứng minh việc chưa tồn tại nếu code đã có. |
| E04 | [AI_SIGNALS.md](../contracts/AI_SIGNALS.md), [DECISIONS.md](../DECISIONS.md) | Sample packet và C-01–C-08, D01–D15 đều cần owner chốt. Không có schema thực thi được duyệt. |
| E05 | [DROWNING_STATE_MACHINE.md](../modules/DROWNING_STATE_MACHINE.md), [TEST_PLAN.md](../TEST_PLAN.md) | Năm bước nháp, fatal pause/clear/resume, ST-01–ST-12, các quality gate. |
| E06 | [CODEX_WORKFLOW.md](../CODEX_WORKFLOW.md), [SECURITY_PRIVACY.md](../SECURITY_PRIVACY.md) | Approval trước implementation, giới hạn y khoa, dữ liệu và quay người lớn có đồng ý. |
| E07 | [spec UX v2](../specs/2026-11-10-ui-ux-design.md), [design/screens.html](../../design/screens.html) | Spec v2 12/11 và nguồn HTML tĩnh, thêm timeout, recovery, kết thúc phiên. HTML có hình camera/pose minh họa; không phải inference. |
| E08 | [spec UX cũ](../2026-11-10-ui-ux-design.md), [Figma handoff](../ui/FIRST_AIDE_FIGMA_HANDOFF.md), [Batch 1 audit](../ui/BATCH1_FIGMA_GAP_AUDIT.md) | Bản cũ/handoff có các luật và đường dẫn dự kiến khác code hiện tại; các tuyên bố Figma/test là hồ sơ từ tài liệu, không được chạy lại trong audit này. |
| E09 | [package.json](../../web/package.json), [tsconfig.json](../../web/tsconfig.json), `web/package-lock.json` | `vite` 8.3.8, `typescript` 7.0.2, `@playwright/test` 1.65.0 được khai báo; không có runtime framework/backend dependency trong manifest. |
| E10 | [app.ts](../../web/src/app.ts), [camera.ts](../../web/src/camera.ts), [view-model.ts](../../web/src/view-model.ts), [screens.ts](../../web/src/screens.ts), `web/src/main.ts` | Điều hướng mock, camera preview, countdown, contracts UI hiện hành. |
| E11 | `web/src/components/{Button,SafetyCallout,ScenarioCard}.ts`, `web/src/styles/`, `web/index.html` | DOM/CSS thuần, safety notice và nhãn giả lập; không có engine huấn luyện trong các component này. |
| E12 | `web/tests/{welcome,batch,fidelity}.spec.ts`, `web/tests/camera-mock.ts`, `web/playwright.config.ts` | 14 test definition, 4 viewport project, Chromium kênh Edge, camera bị mock. Không phải Safari/iPhone thật. |
| E13 | [cpr_rate.py](../../kill_test_1/cpr_rate.py), [scan.py](../../kill_test_1/scan.py), [labels.csv](../../kill_test_1/labels.csv) | CLI video, nhịp peaks/FFT, 8 hàng nhãn; không có live endpoint, event stream hoặc các detector nguy hiểm. |
| E14 | `.gitignore`, `prompts/00-repo-audit.md` đến `prompts/06-create-general-skills.md`, `docs/SKILLS_GUIDE.md`, `skills/first-aide-*/SKILL.md` | Quy trình/đề xuất, không phải implementation. Video/model bị loại khỏi Git; không dùng media hoặc hồ sơ cá nhân làm dữ liệu báo cáo. |

**Giới hạn audit:** dựa trên source trong workspace tại thời điểm đọc. Không tái xác minh Figma riêng tư/Claude artifact, không mở video người tham gia, không suy ra nội dung assignment DOCX trong `local_docs/` là quyết định đã ký. Không có phiên thử điện thoại hay benchmark live do Han cung cấp trong đợt này. Antigravity đang làm UI theo thông tin Vinh; không coi trạng thái code đọc được là trạng thái cuối công việc của Antigravity.

### 2.2. Phân loại capability

| Capability | Trạng thái tại snapshot | Chi tiết |
|---|---|---|
| UI onboarding/setup/countdown | **VERIFIED, code** | `ScreenId` chỉ có UI-01–UI-06. Co giật và các thẻ tương lai disabled. |
| Camera preview | **VERIFIED, code; thiết bị thật OPEN** | `getUserMedia`, `audio:false`, rear camera `ideal`, secure-context check, denial/retry, track-ended, stale request cleanup, video muted/playsInline. `ideal` không bảo đảm camera sau thực sự được chọn. |
| Checklist thấy người/búp bê/sáng | **VERIFIED, mock thủ công** | `MockCheckId`; checkbox trong UI-05. Không có detector ánh sáng/người/búp bê. |
| Countdown và lifecycle giao diện | **VERIFIED, code** | Dùng `performance.now()`, phát `first-aide:countdown-complete`; **dừng camera**, ở UI-06. Tab ẩn/pagehide dừng preview và đưa về UI-02. Đây chưa phải pause/resume domain. |
| ViewModel huấn luyện | **NOT IMPLEMENTED** | Có `BatchViewModel` với `source:'mock'`; `TrainingUIViewModel` trong handoff chỉ là mẫu tài liệu, khác interface thật. |
| Engine, module JSON, audio, results | **NOT IMPLEMENTED** | Không thấy core module thực thi, signal provider/validator, session/result repository, metronome/TTS manager. |
| Server/database/API | **NOT IMPLEMENTED** | Không thấy server nghiệp vụ hay bridge Python trong mã đã kiểm tra. Vite dev/preview là công cụ phục vụ frontend. |
| Python ước lượng nhịp | **VERIFIED, thuật toán batch** | Pose một người → y cổ tay → resample → bandpass → peaks/FFT; scanner tìm cửa sổ ứng viên. Không đo độ sâu ép. |
| Accuracy/live/mobile/offline hoàn chỉnh | **OPEN** | README ghi kết quả clip; không có kết quả live trong audit. Chưa có service worker/cache model/audio để chứng minh chạy offline sau reload. |

### 2.3. Nguồn thiếu và xung đột cần trình owner

Không thiếu file bắt buộc; **thiếu artifact thực thi/bằng chứng:** config/schema module đã duyệt, signal schema version đã ký, Real Provider, định nghĩa distinct breath event, producer compression counter, audio được duyệt, test core, result schema, log thiết bị/latency, bằng chứng medical sign-off. Không thấy file model `.task`/clip trong thư mục kill test tại snapshot; README chỉ hướng dẫn tải riêng.

| Xung đột | Bằng chứng | Hệ quả và cách xử lý đề xuất |
|---|---|---|
| Scope README rộng hơn sprint | README có dashboard/6 module; E02/E03 loại chúng khỏi Round 1 | Giữ chúng ở backlog MVP; không mở backend lớp học trong B1–B7. Không sửa README. |
| UX hai bản cùng tên | `docs/2026-11-10-ui-ux-design.md` là v1; `docs/specs/...` ghi v2; handoff dùng copy Figma khác link README | Vinh/Antigravity xác nhận nguồn giao diện hiện hành; không xem nhãn “CHÍNH THỨC” trong handoff là medical approval. |
| Hands-free và gọi 115 | State spec/handoff: manual confirm; v2: tự qua 5 giây, không chạm | **OPEN** D07/D15: timeout không phải bằng chứng đã thực hiện; nếu duyệt chỉ ghi simulated/unobserved. |
| Timeout bước và hoàn tất | v2: nhắc 10s, sau 20s ghi “không thấy” rồi sang bước; 5 chu kỳ hoặc tối đa 6 phút. D05 vẫn OPEN | Không cho unknown thành đúng. Tách `skipped_unobserved` khỏi `completed`; timeout kết thúc cần outcome riêng, không tự pass. |
| Calibration/clearance | Handoff: đủ 1.5s, clear `doll_lifted<0.2`; v2: đủ 2s, lock ROI, trở lại ROI 1s + màn 1.5s | Thiếu shoulders/lighting/ROI contract. Han + Vinh chốt semantics; thresholds chuyên môn cần reviewer. |
| Breath/count authority | Handoff gợi ý rising edge, `count % 30`; contract chưa chốt | Không triển khai confidence-edge như hơi thổi thật hay modulo như cycle thật. Xem §10/§12. |
| Điểm/đạt | Handoff gợi ý >80 và “còn lỗi”; state spec/AGENTS/v2 giữ fatal-ever | Bất biến draft: fatal-ever không pass; trọng số, ngưỡng và tiêu chí pass còn OPEN. Không dùng điểm mẫu 82/100 làm công thức. |
| Tracking/retry | v2 có 2s/10s/30s và quay calibration; draft D06 còn OPEN; handoff “tập lại phần sai” khác v2 “tập lại” | Phải chốt lifecycle, clock và kiểu retry trước B4/B6; không tự bỏ bước cho phiên đánh giá mới. |
| Stack/trạng thái | Handoff đề xuất Vite/TS 5.x ở root; code thật ở `web/`, manifest khác; D08 còn OPEN | Tái sử dụng stack thật; version đang dùng là quan sát kỹ thuật, chưa tự cập nhật decision log. Handoff cũng ghi “24 nhiệm vụ”, backlog thật là V01–V16. |
| Gate kill test | README yêu cầu ≥8/10; `cmd_score()` dùng `ceil(0.8*n)` nên có thể in QUA khi n=8 | “QUA” từ script không tự chứng minh gate 10 clip; Han xác nhận cách báo cáo, không sửa script. |

### 2.4. Kiểm tra đã chạy

| Lệnh / cách kiểm | Kết quả thực tế |
|---|---|
| `git status --short`, `git branch --show-current`, `git log -3 --oneline`, `git ls-files`, `rg --files` và đọc source | **PASS cho kiểm kê**, không phải test hành vi. Working tree có thay đổi sẵn như §2.1. |
| Trong `web/`: `npm.cmd run typecheck` | **PASS**, exit 0, chạy `tsc --noEmit`. Không chứng minh UI hay CV chạy đúng. |
| Tại root: `python -B kill_test_1/cpr_rate.py selftest` | **FAIL / không chạy được thuật toán**, exit 1: `ModuleNotFoundError: No module named 'numpy'`. Không cài dependency hoặc sửa code. |
| Build, Playwright/E2E, score 8 clip, camera/audio điện thoại, benchmark Han | **NOT RUN**. Build/E2E tạo artifact trong `web/` và không cần cho thay đổi một file kế hoạch; score thiếu môi trường/media. Không nhận các kết quả audit cũ là PASS mới. |
| `python -B -` với kiểm tra Markdown inline; `git diff --check`; so sánh SHA-256 trước/sau bằng `Get-FileHash` | **PASS kiểm tra tài liệu:** đủ 19 mục, B0–B8, 5 khối Mermaid, fence cân bằng, link local tồn tại và không trailing whitespace. Chỉ thêm file kế hoạch; 54 file có trong baseline không đổi. Đây là kiểm cấu trúc, **chưa render Mermaid**. `git diff --check` không bao phủ file untracked nên có kiểm tra nội dung riêng. |

Môi trường quan sát: Node `v24.18.0`, npm `11.16.0`, Python `3.14.5`. Việc thiếu NumPy là giới hạn môi trường hiện tại, không đủ kết luận thuật toán sai.

## 3. Yêu cầu backend và phạm vi — Backend Requirements and Scope

**VERIFIED yêu cầu, NOT IMPLEMENTED toàn bộ luồng:** prototype cần runtime quyết định bước/lỗi, không mặc nhiên cần server. Vinh sở hữu application/config/state/UI/audio/scoring/results/integration; Han sở hữu inference, pose/object/doll và đo tín hiệu CV; reviewer sở hữu duyệt chuyên môn. Quay dữ liệu: Vinh điều phối, Han định nghĩa nhãn/đánh giá, consent và lưu riêng.

| Nhu cầu | Trước 15/11 — PROPOSED cutline | Vòng 1 sau prototype | MVP dài hạn — OPEN scope chi tiết |
|---|---|---|---|
| Đuối nước | Luồng theo config draft được chọn, mock từng sự kiện; fatal clear/resume, không false pass | Real signals khi đủ gate, thí điểm 10 lượt theo phê duyệt | Hai module hoàn chỉnh, đánh giá tin cậy hơn |
| Co giật | Một lỗi `object_in_mouth` bằng mock nếu Vinh đưa vào demo 15/11 | Backlog V12 đặt 18/11; live tùy Han | Không tự mở thành module lâm sàng đầy đủ |
| Camera/audio/UI | Preview + training-only/115, prompt/âm tối thiểu, điện thoại HTTPS | Kiểm tra 2 m, recovery và 10 session liên tiếp | App offline, cập nhật asset và vận hành dài hạn |
| Kết quả | Timeline, fatal-ever, provenance, config version; JSON export; score có thể null | Local history nếu cần giữ 10 lượt trên máy | Đồng bộ lớp, before/after, quyền tổ chức nếu duyệt |
| Backend/auth | Không API server, không tài khoản | Không cần để chạy core | Chỉ thêm khi có yêu cầu đa thiết bị/lớp/chứng nhận được duyệt |

**OPEN:** ngưỡng/rule y khoa, wording, severity, weighting, completion, thời lượng và pass criteria. Mọi con số y khoa có trong repo chỉ là nguồn draft. Không tự bổ sung module, voice recognition, mic, dashboard hoặc cơ chế cấp chứng chỉ.

## 4. So sánh các phương án kiến trúc — Architecture Options Comparison

Tất cả đánh giá phù hợp dưới đây là **PROPOSED**, dựa trên snapshot và các ràng buộc; không phải benchmark đã đo.

| Tiêu chí | A — Browser-only | B — Browser + Python local bridge | C — Full client-server |
|---|---|---|---|
| Khả thi 15/11 | Cao nhất cho mock core; live vẫn OPEN | Thấp hơn cho phone live vì bridge/streaming chưa có; có thể thử laptop riêng | Thấp; API/DB/auth không giải quyết khoảng trống CV hay medical |
| Khả thi MVP | Giữ core local; cần xem xét app/cache/sync | Phù hợp trạm laptop/kiosk nếu sản phẩm chấp nhận; bất tiện tự luyện điện thoại | Có ích cho quản lý lớp/đồng bộ; vẫn giữ phản hồi local |
| Độ trễ | Không network hop trong loop; chịu tải inference/render, chưa đo | Thêm queue/serialize/transport; batch Python phải đổi streaming | Có network/jitter nếu xử lý remote; đặt server ngoài hot path |
| Android/iOS browser | Cần HTTPS, camera/audio/device test; inference trên mỗi máy chưa chứng minh | Điện thoại không chạy trực tiếp các script Python này; cần máy khác và kết nối; localhost điện thoại là chính điện thoại | HTTPS UI khả thi về kiến trúc; server không bảo đảm camera/inference mobile tương thích |
| Offline | Core mock có thể chạy sau khi asset tải trong tab; reload/offline install chưa có cache | Có thể offline Internet ở trạm local đã chuẩn bị, vẫn cần bridge/LAN nếu nhiều máy | API thường phụ thuộc mạng; cần thêm local-first/sync để offline |
| Video/privacy | Có thể đáp ứng on-device khi provider thật được kiểm chứng | Camera laptop + Python cùng laptop khác phone. Camera phone gửi frame sang laptop **rời thiết bị** dù không ra Internet | Chỉ gửi kết quả ít dữ liệu nếu cần; cloud video không có yêu cầu và không đề xuất |
| Complexity | Ít nhất, cùng TS/toolchain hiện tại | Hai runtime, endpoint, lifecycle, TLS/Origin, nguồn camera và clock | API, DB, vận hành, auth/tenant/retention/backup |
| Maintainability | Core nhỏ, provider thay được; tránh rules trong DOM | Phải khóa schema và kiểm tra cả producer/consumer | Tốt khi thực sự có quản lý dữ liệu nhiều người; sớm quá sẽ tăng việc |
| Testing | Pure replay + mock-browser + physical phone | Thêm transport, reconnect, drift, producer, quyền camera giữa process | Thêm API/auth/tenant/migration/sync/network fault |
| Scalability | Mỗi thiết bị tự xử lý; chưa có chia sẻ kết quả | Mỗi trạm phải quản lý máy/service; không tự scale phone | Quản lý nhiều lớp, không cần tập trung video để scale |

**Kết luận PROPOSED:** A đáp ứng phần yêu cầu đã có thể phát triển độc lập. B chỉ mở sau D01 và kiểm chứng producer; C hoãn B8. Static HTTPS hosting để mở camera không đồng nghĩa phải xây API nghiệp vụ.

## 5. Kiến trúc khuyến nghị — Recommended Architecture

**PROPOSED:** một Application Core TS thuần, không DOM/camera/network dependency trong reducer, khoảng vài module vừa đủ. Tách theo trách nhiệm và contract, không làm microservices, event bus tổng quát hay framework state machine mới.

1. Provider phát observations/discrete events và capability metadata; Mock Provider hoạt động trước.
2. Adapter validate/normalize/order/dedup, gắn provenance và thời gian nhận; không sáng tạo dữ liệu thiếu.
3. Rule engine biến bằng chứng hợp lệ thành semantic event theo config đã chọn.
4. State machine/session reducer xử lý event và trả snapshot + effect mô tả audio/persistence.
5. Presenter ánh xạ snapshot thành ViewModel; UI chỉ render và gửi action. Effect runner thực hiện audio/lưu/xuất ngoài reducer.

**PROPOSED:** giữ API của UI-01–UI-06 trong lúc Antigravity đang chỉnh. B1–B5 chỉ thêm core/fixture/test trong vùng đã phân công. B6 do một integrator thực hiện sau bàn giao; `first-aide:countdown-complete` là seam hiện có, **chưa đủ** cho training vì code đang dừng camera. Integrator phải chủ động chốt giữ/chuyển quyền stream; không chỉ thêm event listener rồi giả định camera còn chạy.

**OPEN D01:** ưu tiên đánh giá browser provider để giữ mục tiêu on-device; không ép Han port Python trước 15/11. Chưa đủ bằng chứng thì demo mock rõ ràng. Không tự quyết chọn FastAPI/Express/PostgreSQL/cloud hay cài thêm schema/testing library.

## 6. Sơ đồ thành phần hệ thống — System Component Diagram

**PROPOSED toàn bộ core bên trong khung; chỉ camera/UI shell hiện có như §2.** Các mũi tên từ Real Provider là tích hợp tương lai.

```mermaid
flowchart TD
  Camera[CameraController và preview hiện có] --> Real[Han Real Provider - OPEN]
  Mock[Mock Provider có nhãn] --> Adapter
  Real --> Adapter
  subgraph Core[Application Core TypeScript - NOT IMPLEMENTED]
    Adapter[Signal Adapter và validation] --> Rules[Temporal Rule Engine]
    Config[Versioned config và validator] --> Rules
    Config --> Machine[Training reducer và session]
    Rules --> Machine
    Actions[UI action và lifecycle event] --> Machine
    Machine --> Snapshot[Domain snapshot và effects]
  end
  Snapshot --> Presenter[ViewModel presenter]
  Presenter --> UI[UI thụ động - Antigravity]
  UI --> Actions
  Snapshot --> Effects[Effect runner]
  Effects --> Audio[Audio orchestrator]
  Effects --> Result[Result builder]
  Result --> Memory[Result trong RAM]
  Memory --> Export[Xuất JSON do người dùng chọn]
  Memory -. nếu duyệt .-> IDB[IndexedDB local history]
```

## 7. Sơ đồ luồng dữ liệu — Data Flow Diagrams

### 7.1. Từ signal đến UI/audio/kết quả

**PROPOSED:** reducer không nhận frame; xử lý một batch semantic event theo thứ tự xác định, fatal trước completion cùng batch.

```mermaid
sequenceDiagram
  participant P as Mock hoặc Han Provider
  participant A as Adapter
  participant R as Rule Engine
  participant S as Session Reducer
  participant V as Presenter và UI
  participant E as Audio và Result Effects
  P->>A: Observation hoặc discrete event kèm metadata
  A->>A: Validate version, source, epoch, seq, time
  alt Invalid, stale hoặc thiếu bằng chứng
    A->>S: INPUT_INVALID hoặc INPUT_LOST
    S->>V: Snapshot unknown hoặc interrupted
  else Hợp lệ
    A->>R: NormalizedInput
    R->>S: Semantic events theo batch
    S->>S: Fatal ưu tiên, cập nhật history/counters
    S->>V: Immutable snapshot
    S->>E: Effects có ID chống lặp
  end
```

### 7.2. Nhánh bridge chỉ khi được duyệt

```mermaid
flowchart LR
  LC[Camera laptop] --> PY[Python streaming provider tương lai]
  PC[Camera điện thoại] -. chỉ khi chấp thuận frame rời máy .-> PY
  PY --> Bridge[Bridge v1 và metadata handshake]
  Bridge --> Adapter[Real Provider adapter trong web]
  Adapter --> Core[Core dùng chung với mock]
  Core --> Local[ViewModel và kết quả local]
  Local -. B8 khi cần .-> API[API đồng bộ kết quả tương lai]
```

**OPEN:** nếu laptop Python dùng webcam laptop còn UI hiển thị phone preview, hai camera không cùng góc nhìn/timestamp. Phải ghi rõ nguồn camera hoặc dùng một trạm laptop nhất quán; không trình diễn như AI đang đọc preview trên phone.

## 8. Thiết kế Application Core — Application Core Design

Tất cả interface và tên file trong §8–§14 là **PROPOSED / NOT IMPLEMENTED**, trừ nơi ghi rõ nguồn hiện có. Đây là hợp đồng thiết kế để duyệt, không tự thay `docs/contracts/AI_SIGNALS.md`.

| Thành phần / file dự kiến | Input → output | Trách nhiệm và giới hạn |
|---|---|---|
| `web/src/core/types.ts` | Types chung | Nhỏ, chỉ types domain/config/event/result; không sao chép ViewModel UI vào domain. |
| `web/src/core/config.ts` | `unknown` JSON → valid config hoặc diagnostics | Kiểm schema + kiểm liên kết: unique step/rule IDs, thứ tự, operator được hỗ trợ, finite/range/unit, prompt tồn tại, severity, capability, finish/pass rule. Không chạy expression JS từ config. |
| `web/src/core/signal-adapter.ts` | Raw provider input → normalized observation/event hoặc input fault | Validate runtime; `unknown` khác false/0; schema version/capabilities; clock mapping, seq, epoch và provenance. Không tự tạo tên trường Han chưa ký. |
| `web/src/core/rule-evaluator.ts` | Validated input + config + temporal state → semantic event batch | Sustained duration, hysteresis nếu duyệt, scope bước, error lifecycle, freshness; không DOM/audio. |
| `web/src/core/state-machine.ts` | State + semantic event batch + clock tick → state + effect descriptors | Thứ tự bước, subphase cycle, fatal latch, pause reasons, không skip/double advance. |
| `web/src/core/session.ts` | Start/stop/tick/provider status/manual action → session commands/snapshot | SessionId, generation, clocks, lifecycle, kết thúc idempotent, cancel callback cũ. Không vừa provider vừa UI tự đếm. |
| `web/src/core/results.ts` | Final history + config + coverage → result | Fatal history, outcome, metrics/score nullable và lý do; không hardcode pass threshold. |
| `web/src/mock/mock-provider.ts` | Fixture + injected clock/manual control → provider input | Repeatable, hỗ trợ fault injection; từng event có source rõ. Khác checklist UI hiện có. |
| `web/src/audio/audio-manager.ts` | Prompt/metronome effects → playback status | Fatal preemption, hủy queue cũ, dedup, báo blocked/unavailable; không quyết định bước. |
| `web/src/persistence/results.ts` | Result → save/export status | Memory + JSON; IndexedDB chỉ khi duyệt. Không lưu frame/landmarks mặc định. |
| `web/src/presenter.ts` | Domain snapshot → training ViewModel | Formatting, screen mapping; unknown hiện “Chưa đo/Không thấy”, không màu tốt giả. Contract UI mới phải cùng Antigravity thống nhất. |

### 8.1. Hợp đồng nội bộ tối thiểu

```ts
// PROPOSED: mô tả thiết kế, chưa tồn tại trong source.
type Provenance = 'mock' | 'manual' | 'live';
type Known<T> =
  | { status: 'known'; value: T }
  | { status: 'unknown'; reason: string };

interface InputIdentity {
  schemaVersion: string;
  sessionId: string;
  providerId: string;
  providerEpoch: string;
  seq: number;
  source: Provenance;
  observedAtMs: number; // thời gian producer trong epoch, chưa mặc nhiên là clock app
}

// App adapter thêm receivedAtElapsedMs và event elapsed đã ánh xạ.
// SemanticEvent thêm eventId, ruleId nếu có, occurredAtElapsedMs,
// receivedAtElapsedMs, source và payload theo discriminated union.
```

**PROPOSED:** `Provider.start/stop/subscribe` phát input và status (`loading/ready/degraded/error/stopped`), khai báo capabilities + runtime/model version. UI không gọi model trực tiếp. `SessionSnapshot` có step instance, subphase, counters, `pauseReasons`, active errors, fatal-ever, metric availability, provenance summary, status lifecycle. Effect có `effectId/sessionGeneration`; callback thuộc phiên cũ không tác động phiên mới.

**PROPOSED config:** có `schemaVersion`, `moduleId/moduleVersion`, `reviewStatus` + approval reference, `steps`, `doneWhen`, `rules`, `prompts`, timing policy, `finishRule`, `passRule`, `scoringVersion` nếu có. Yêu cầu capability mà provider không có → chặn hoặc hiện rõ chế độ mock/manual được chọn, không tự fallback kín. Unknown operator/version/required signal → lỗi load, không khởi chạy. Numeric threshold, severity và prompt y khoa luôn ở config versioned, không ở UI.

**OPEN:** schema chính xác và nội dung module cần B0/B1 duyệt. Fixture kiểm validator dùng tên/giá trị tổng hợp, có `reviewStatus:'draft'`; config chưa medical review chỉ dành kiểm thử nội bộ, không phải bản phát hành.

### 8.2. Thời gian, temporal validation và dedup

**PROPOSED:** có ba khái niệm thời gian tách biệt:

- Wall time bắt đầu/kết thúc cho người đọc: ISO 8601 có offset, ghi timezone `Asia/Saigon`; không dùng `Date.now()` để tính `for_s`.
- `sessionElapsedMs` từ clock monotonic app; thêm `activeTrainingMs` loại thời gian pause và `stepActiveMs`. Timeline dùng elapsed để không mất dấu khoảng tạm dừng. UI chọn hiển thị clock nào là quyết định cần Vinh chốt.
- Producer event time trong provider epoch; đồng bộ/mapping trước khi áp dụng. Không trừ trực tiếp `performance.now()` và Python monotonic clock. Cross-machine freshness budget/uncertainty phải được chốt; khi không đủ độ tin cậy, không dùng event time để tự xác nhận duration.

**PROPOSED xử lý deterministically:**

| Tình huống | Chính sách thiết kế để duyệt |
|---|---|
| Sample invalid/out-of-range/NaN/version lạ | Reject, phát diagnostics có giới hạn; tín hiệu liên quan thành unknown, không giữ “đúng” cũ vô hạn. |
| Liên tục cao | Chỉ kích hoạt sau `for_s` tính từ sample hợp lệ; tick đơn độc không tạo bằng chứng mới. Phải có sample đủ mới xác nhận điều kiện ở cuối cửa sổ. |
| Gap/drop/unknown | Ngắt cửa sổ liên tục nếu quá `maxSampleGapMs`; không nội suy bằng chứng nguy hiểm hoặc breath/count. Các budget là config/policy OPEN, không lấy “15Hz” làm bảo đảm. |
| Sample trùng/out-of-order | Theo `(sessionId, providerId, epoch, seq)`; trùng bỏ, seq lùi bỏ có log. Timestamp lùi với seq tăng là protocol fault; không sort lại lịch sử đã tác động state. |
| Discrete event trùng | `eventId` ổn định trong epoch; xử lý một lần. Không sinh ID mới mỗi lần retransmit. |
| Mất discrete event / seq gap | Không dùng latest-only để xóa sự kiện đếm. Đánh dấu coverage thiếu, yêu cầu replay/resync hoặc chuyển unassessed; không tự đếm phần mất. |
| Reconnect/reset producer | Epoch mới và handshake mới, hủy duration window cũ; không reset fatal history/counters domain; không nhận callback của generation cũ. |
| Delayed event qua ranh giới bước | Chỉ hợp lệ cho step instance/phân đoạn thời gian được consumer xác định. Không dùng hơi thổi cũ hoàn tất bước mới. Nếu không ánh xạ chắc chắn thì unknown, không đoán. |

**PROPOSED:** observations có thể coalesce latest-only khi quá tải, nhưng gap phải hiển thị và phá sustained window theo policy; distinct events cần kênh có bảo đảm replay/counter authoritative hoặc ngừng đánh giá khi buffer thiếu. Dùng queue bounded, không chất video/events không giới hạn để đổi latency lấy backlog. Giá trị queue/gap/timeout chưa được phê duyệt.

## 9. State Machine và Error Engine — State Machine and Error Engine Design

### 9.1. Hai trục state và lifecycle

**PROPOSED:** giữ UI phase riêng với domain. Session lifecycle `idle → preparing → running/interrupted → finalized`; kết thúc có `completed | stopped | aborted | timed_out` riêng với assessment `not_assessed | not_passed | passed`. `passed` chỉ tồn tại khi tiêu chí được duyệt và đủ bằng chứng. Fixture mock có thể báo hoàn tất kịch bản test, không chứng nhận kỹ năng.

Domain giữ `currentStepId`, `stepInstanceId`, `cycleIndex`, `cyclePhase: compression|breath`, counters, step history; interruption giữ một **tập** pause reasons (`fatal`, `tracking`, `camera`, `provider`, `visibility`, `audio_required` nếu duyệt). Đừng dùng một enum khiến `TRACKING_RECOVERED` vô tình xóa fatal. Warning là active error, không phải pause reason. Display priority đề xuất: fatal → sự cố kỹ thuật/tracking → warning → normal; clearance vẫn yêu cầu đủ tất cả pause reasons được xử lý.

```mermaid
stateDiagram-v2
  [*] --> Preparing
  Preparing --> Running: config và nguồn input sẵn sàng
  Running --> Interrupted: fatal hoặc mất input
  Interrupted --> Interrupted: một reason được gỡ nhưng còn reason khác
  Interrupted --> Running: tất cả reason được giải tỏa, khôi phục cùng bước
  Running --> Finalized: finish rule được duyệt hoặc stop
  Interrupted --> Finalized: stop hoặc abort có lý do
  Finalized --> [*]
```

**VERIFIED yêu cầu draft từ E05, NOT IMPLEMENTED:** thứ tự `check → call → airway → breaths → cycle`. Trong cycle cần subphase ép/thổi; không chỉ modulo tổng số ép. **OPEN D05/D07:** số hơi, số lần ép, số chu kỳ, timeout, nhắc và skip vẫn là tham số y khoa/đánh giá cần duyệt dù đã có con số trong UX v2.

### 9.2. Error lifecycle và quy tắc ưu tiên

**PROPOSED:** rule state `inactive → pending → active → clearing → inactive`. Mỗi lần active có `errorInstanceId`; ghi started/cleared một lần; nhắc audio không tạo lỗi/penalty mới. Điều kiện kích hoạt và clearance riêng trong config; unknown không được xem là low confidence để clear.

1. Validate input, freshness và capability trước khi evaluate rule; lỗi kỹ thuật tách khỏi lỗi thao tác.
2. Trong cùng batch, cập nhật error/fatal trước completion. Fatal đã xác nhận → latch `fatalEverOccurred=true`, thêm pause reason, hủy prompt/nhịp cũ, giữ nguyên bước/counters.
3. Khi interrupted, không tính progress/counter đánh giá mới; tiếp tục quan sát đủ để clear và phát hiện lỗi nguy hiểm khác nếu còn capability. Không dừng toàn bộ provider vì sẽ không thể quan sát clearance.
4. Sau clearance hợp lệ, gỡ đúng reason; chỉ resume khi không còn reason nào. Bắt đầu lại duration window và baseline đếm tại mốc resume, không tính hành động trong khoảng pause.
5. Chỉ consumer machine được advance step một lần, đúng step instance. Event bước tương lai/đã đóng bị bỏ. Resume không reset bài và không tự chuyển sang bước thổi vì câu chữ overlay cũ.
6. Khi finalizing, chốt result một lần, đóng subscription, cancel audio/timer/stream theo quyền sở hữu; event đến muộn không thay đổi result.

**OPEN cần duyệt:** clearance dwell/hysteresis, tự resume hay yêu cầu kiểm tra lại sau visibility/camera loss; treatment số đếm xảy ra khi bị pause; timeout/skip trong UX v2. **PROPOSED an toàn kỹ thuật:** không cộng progress không quan sát được, giữ phần đã xác nhận trước pause, thông báo khoảng dữ liệu thiếu. Nếu timeout được duyệt, step nhận `unobserved/skipped`, không nhận `correct`.

**Bất biến draft cần giữ từ AGENTS/E05:** bất kỳ fatal nào trong session khiến assessment không được `passed`, kể cả đã clear và điểm cao. Warning không tự pause; penalty/cooldown theo config, không trừ điểm mỗi frame. Không có fatal không đủ suy ra pass.

### 9.3. Audio và result semantics

**PROPOSED:** fatal effect ngắt/flush prompt thông thường và metronome; warning queue có cooldown; resume chỉ phát prompt của bước hiện tại, không phát tiếp queue cũ. Metronome chỉ hoạt động trong subphase ép khi running; giảm âm lúc prompt nếu được duyệt, dừng khi thổi/pause. Prompt ID/text/audio asset cùng version config. Audio failure trả status cho session/presenter, có text tương ứng; chính sách tiếp tục không tiếng cần Vinh duyệt, không coi silent playback là thành công.

**OPEN:** giọng/recording, nhịp metronome, nội dung prompt, độ ưu tiên/reminder và ảnh hưởng scoring. Tạm TTS chỉ nội bộ, không chắc có tiếng Việt/offline. Không dùng nhịp bíp làm nhịp ép đo được.

## 10. Chiến lược tích hợp CV — Computer Vision Integration Strategy

### 10.1. Han hiện có gì và còn thiếu gì

| Capability | Bằng chứng code | Trạng thái |
|---|---|---|
| Pose/wrist từ video | `extract_signal()` dùng MediaPipe `RunningMode.VIDEO`, `num_poses=1`, landmarks cổ tay 15/16 | **VERIFIED code**, không phải live provider; pose không đồng nghĩa nhận diện búp bê. |
| Nhịp ép ước lượng | `rate_peaks()`, `rate_fft()`, `bandpass()`; lọc `sosfiltfilt`, FFT toàn đoạn | **VERIFIED batch**. Lọc hai chiều/đo trên đoạn có dữ liệu tương lai không được bê nguyên thành causal realtime estimator. |
| Đoạn ép ứng viên | `scan.py`: cửa sổ 10s, hop 2s, periodicity/detection gate | **VERIFIED batch**. Cửa sổ/hop không phải latency đã benchmark hay cảnh báo tức thì. |
| Thiếu pose | `cpr_rate.py` nội suy sau khi bỏ frame thiếu; scanner dùng NaN + ngưỡng tỷ lệ phát hiện | **VERIFIED code**, không có domain tracking-lost/recovery semantics. Không dùng nội suy offline làm bằng chứng động tác trong gap. |
| Count ép riêng lẻ | `rate_peaks()` chỉ trả BPM, không phát từng peak/count ID | **NOT IMPLEMENTED** output contract. Không suy count từ BPM × thời gian. |
| Breath, head tilt, lifted doll, hands on shoulders/chest, object in mouth, ROI/light | Không thấy detector/output tương ứng trong hai script | **NOT IMPLEMENTED trong code đã audit**; sample contract là đề xuất, không phải capability report. |
| Depth/quality/real phone benchmark | Không có calibration độ sâu hoặc report live | **OPEN / NOT IMPLEMENTED**. UI phải giữ “độ sâu chưa đo”. |

**VERIFIED hồ sơ, chưa tái chạy:** README ghi peaks MAE 3,13, đạt 6/8; FFT MAE 3,28, đạt 7/8; clip 06 và 08 có điểm yếu. Clip hướng dẫn chọn đoạn đẹp, chưa góc 45° và chưa đủ 10 clip. Không chọn metric tốt nhất sau test để công bố live accuracy. `selftest` synthetic không chứng minh detector, góc quay, doll hoặc safety rule.

### 10.2. Hướng runtime và nguồn camera

**PROPOSED ưu tiên dài hạn:** Han đánh giá provider browser, Vinh giữ adapter/core. Google có Pose Landmarker cho Web và API gọi video đồng bộ; đây là bằng chứng runtime Web tồn tại, **không** chứng minh các thuật toán/detector của First AIde đã port hoặc đủ nhanh. Cần đo chặn main thread và thử Worker nếu runtime/model hỗ trợ; không mặc định Worker/GPU bảo đảm performance. [Google Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web).

**PROPOSED nhánh Python:** Han viết wrapper/producer streaming riêng sau phê duyệt, không sửa thí nghiệm gốc trong task của Vinh. Chọn rõ một nguồn:

- Camera laptop → Python trên laptop → web trên cùng laptop: không gửi video qua mạng, nhưng không chứng minh sản phẩm camera phone.
- Camera phone → frame truyền laptop → Python → signal trả phone: không đáp ứng “video không rời điện thoại”; cần Vinh chấp thuận đổi phạm vi privacy và thông báo trung thực trước thử. Không tự chọn đường này.
- Replay dữ liệu synthetic/metadata đã đồng ý → bridge → frontend: kiểm transport, phải ghi `mock/replay`, không ghi live dù chạy Python thật.

Không chạy trực tiếp file Python từ browser phone. Không cho camera UI và Python giành quyền một camera không điều phối. Nếu inference ở máy khác, không gọi là on-device trên phone.

### 10.3. Counter ownership và thay provider

**PROPOSED D04:** Han là authority của observation/physical event; Vinh là authority số đếm bài tập, phase và cycle. Ưu tiên Han phát distinct compression ID và cumulative session counter monotonic theo epoch để có thể kiểm thiếu; không reset theo chu kỳ ở cả hai bên. Adapter tạo delta trong cùng epoch với baseline đã xác nhận. Counter giảm → fault/epoch reset, không cộng số âm hoặc tự về cycle 1.

Delta nhảy qua ranh giới ép/thổi hoặc reconnect không chứng minh trình tự thao tác; không dùng `%30` tự hoàn tất nhiều chu kỳ. Chỉ ghi phần xác nhận trong đúng interval/subphase; phần thiếu → unavailable/coverage gap. Nếu Han chỉ cung cấp BPM, chỉ hiển thị BPM đo được có cửa sổ/chất lượng, còn count để manual/mock rõ nhãn.

**OPEN D03:** distinct breath có `eventId`, thời điểm, confidence/quality và định nghĩa bắt đầu/kết thúc, refractory/reset, khả năng quan sát. Rising edge của confidence cũng chưa chứng minh một hơi thổi hợp lệ. Trước khi ký: chỉ mock/manual distinct event, không tự “mỗi frame cao = một hơi” hay “mỗi N giây cao = một hơi”.

**PROPOSED thay Mock bằng Real:** cả hai dùng cùng normalized input/status interface và core fixtures; presenter chỉ đọc snapshot. Chỉ provider factory, capability validation và adapter schema mapping đổi. Không có `if confidence > ...` trong `screens.ts`. Source từng event vẫn giữ; phiên có live + manual là `mixed`, không gắn cả phiên là live.

### 10.4. Latency và gate B7

**OPEN:** chưa có FPS/latency mục tiêu được duyệt. 15Hz là target mẫu, không guarantee. Đo capture/observation → inference complete → adapter receive → rule confirmation → reducer → render/audio; tách dwell của rule và cửa sổ BPM khỏi processing latency. Với hai clock khác máy, báo uncertainty/mapping; không báo số milliseconds giả chính xác.

Han cung cấp producer fixture + capability list + model/runtime version; Vinh/Han chạy nominal, low light, che vai, sai góc, mất tracking, CPU load, disconnect/reconnect, duplicate/order/gap; log p50/p95/max, rate sự kiện thiếu và false alert/missed event theo kịch bản được duyệt. Live được bật cho từng capability qua gate, không coi toàn pipeline “real-time/mobile-ready” khi chỉ một estimator chạy.

## 11. Thiết kế lưu trữ — Data Storage Design

### 11.1. Dữ liệu tối thiểu

**PROPOSED result schema versioned, không chứa media mặc định:**

| Nhóm | Trường cần thiết / cách ghi |
|---|---|
| Identity kỹ thuật | Random `sessionId`, `resultSchemaVersion`, app version/build ref nếu có; không bắt nhập tên/điện thoại/email. |
| Reproducibility | `moduleId`, module/config version và hash, rule/scoring version, review status, provider/model version nếu biết. |
| Thời gian/lifecycle | Start/end ISO có offset + timezone, session/active/paused durations, end reason; không lưu vị trí địa lý. |
| Step history | Step instance, enter/exit elapsed, completion status/evidence source; `unobserved`, `skipped`, `manual` khác đúng thật. |
| Error history | Rule/error instance ID, warning/fatal, started/cleared elapsed và lý do; fatal-ever không bị mất khi clear. |
| Metrics | Breath/count chỉ khi contract đủ; BPM/window/coverage, valid duration và unknown duration. Không đo → null + reason, không 0. |
| Assessment | Status, reasons, nullable technicalScore, criteria/version; chưa duyệt hoặc thiếu evidence → not_assessed. Fatal-ever → không pass theo draft. |
| Provenance | Per event/step `mock/manual/live`, session summary `mock/manual/live/mixed`, transport/runtime; replay là simulated. |

**PROPOSED:** history lưu semantic events cần replay/kết quả, không lưu mọi frame/confidence/landmark 15Hz mặc định. Test fixture synthetic có thể ở repo; signal debug thật phải được đồng ý, hạn lưu và lưu riêng. Camera permission không đồng nghĩa consent ghi/truyền/lưu dữ liệu.

### 11.2. Lựa chọn kho

| Kho | Khi dùng | Hạn chế / quyết định |
|---|---|---|
| RAM | **PROPOSED mặc định P0**, active state/history + final result | Mất khi reload/đóng tab; thông báo rõ, chủ động export trước phiên kế tiếp. Không hứa crash recovery. |
| JSON download | **PROPOSED P0** export tường minh từ final result | Trình duyệt/OS kiểm soát tải/chia sẻ; không báo “đã lưu file” nếu chỉ khởi tạo download. File đã xuất người dùng phải tự quản/xóa. |
| IndexedDB | **PROPOSED P1** nếu cần giữ 10 lượt/history local (D12) | Async transaction, schema migration, quota/error/eviction, lưu theo sessionId idempotent; thêm xóa từng phiên/tất cả. |
| SQLite qua local backend | Chỉ nếu Option B/kiosk đã được chọn và cần dữ liệu trạm bền hơn | Không đủ lý do tạo Python service chỉ để ghi vài result JSON. Thêm process, backup/delete và phân quyền máy. |
| Server database | **DEFER B8**, nhiều người/lớp/đồng bộ thực sự | Cần auth/tenant/consent/retention/backup/migration; chưa chọn sản phẩm DB hay schema production. |

**VERIFIED nền tảng:** storage browser có quota và có thể bị thu hồi khi best-effort; persistent storage cần quyền/chính sách user agent, không phải backup. IndexedDB có transaction và lỗi quota cần xử lý. [WHATWG Storage](https://storage.spec.whatwg.org/), [W3C IndexedDB](https://www.w3.org/TR/IndexedDB/).

**PROPOSED khi save lỗi:** giữ result trong RAM, hiện trạng thái `save_failed`, cho retry/export; không reset phiên hoặc nói đã lưu. Result finalize và save tách nhau; save lại cùng sessionId không tạo kết quả trùng.

### 11.3. Metrics và đánh giá

**OPEN D14:** công thức technical score, trọng số step, threshold pass, cách gộp BPM, mẫu số % trong dải và coverage tối thiểu. **PROPOSED:** timestamp-weighted metric trên interval hợp lệ, không bình quân theo số packet vì FPS thay đổi; báo riêng thời lượng chưa đo/coverage. Không tính unknown là trong dải hay incorrect mặc định. Không cộng/trừ điểm từ packet; lấy error instance/step outcome. Nếu chưa duyệt, chỉ xuất lịch sử và metrics có sẵn, score null.

**OPEN D12/D13:** thời hạn lưu, ai được xem, có liên kết người tham gia hay không, consent, rút consent, xóa dữ liệu và file đã xuất. Mặc định đề xuất không thu PII, không tự đồng bộ và không ghi hình. Không tự đặt thời hạn cụ thể thay owner.

## 12. Hợp đồng API/Event — API/Event Contracts

### 12.1. Prototype không cần endpoint server

**PROPOSED:** A dùng function/callback trong process; không mở `/sessions`, `/scores`, login, REST hay WebSocket chỉ để mock. UI `UIAction → session command`, core snapshot/effects → presenter là seam đủ. Event DOM countdown hiện có chỉ là signal điều hướng, không phải contract AI hay bằng chứng hoàn thành bài.

### 12.2. Raw contract hiện có và extension cần ký

**VERIFIED sample E04:** `t` seconds, `person_found`, `doll_found`, `signals` confidences, `compression.active/rate_bpm/count`. **OPEN:** thời điểm reset, confidence meaning, windows và null. Không đổi ngầm `t` seconds thành milliseconds. Adapter version cũ phải map tường minh hoặc từ chối, không tự nhận tất cả version.

| Extension PROPOSED | Quy tắc để duyệt |
|---|---|
| Envelope identity | `schemaVersion/sessionId/providerId/providerEpoch/seq/source/observedAtMs` theo §8.1; session binding và epoch handshake bắt buộc nếu transport. |
| Observations | Signal typed theo capability; mỗi giá trị known/unknown hoặc availability được schema định nghĩa. Thiếu field không có nghĩa confidence 0. |
| Discrete action | `eventId`, action `breath|compression`, occurred time, quality; IDs không đổi khi retransmit, không suy từ sample confidence ở UI. |
| Rate estimate | BPM nullable, observation window start/end, quality/validity, age; chưa có estimator streaming thì unavailable. |
| Producer status | Ready/loading/degraded/tracking_lost/error; heartbeat chứng minh process còn sống, không chứng minh camera mới hoặc pose hợp lệ. |
| Capability metadata | Danh sách signal/action đang thực sự hỗ trợ, runtime/model version, clock unit/epoch. Không quảng cáo capability chỉ vì sample schema có field. |

Ví dụ **PROPOSED cho fixture giả lập, không phải packet Han đã duyệt**:

```json
{
  "schemaVersion": "proposal-1",
  "sessionId": "synthetic-session",
  "providerId": "mock-provider",
  "providerEpoch": "run-1",
  "seq": 12,
  "source": "mock",
  "observedAtMs": 1247,
  "kind": "action",
  "eventId": "synthetic-breath-1",
  "action": "breath"
}
```

**PROPOSED validation:** discriminated schema, finite nonnegative timestamps, safe integer seq/count, confidence [0,1], required keys, allowlist signal/operator, payload size bounds; reject unsupported major version/unknown rule semantics. Mọi thay đổi tên/ý nghĩa wire field cần Han + Vinh ký. Runtime validation cho cả mock, không chỉ TypeScript compile time.

### 12.3. Bridge tối thiểu nếu D01 chọn B

**PROPOSED / CONDITIONAL, không yêu cầu làm trước 15/11:** một transport adapter WebSocket v1 là đủ cho metadata/control/events, không đồng thời thêm REST/SSE trùng chức năng.

| Channel/message | Request → response/event |
|---|---|
| `wss://<approved-host>/v1/signals` | TLS transport, handshake trước input; địa chỉ/cert/port chốt ở D10. |
| `hello` → `ready` hoặc `error` | Client versions + session binding + pair token; trả selected schema, provider epoch/capabilities/model/clock metadata. Version mismatch → không bắt đầu. |
| `start` / `stop` → `ack` | `commandId` chống lặp, sessionId; start/stop producer, không bắt model hiểu step hay tự reset cycle counter. |
| `observation` / `action` | Envelope schema; sequencing tách theo stream hoặc một ordering rule đã ký; phát `gap` nếu mất dữ liệu. |
| `status` / `heartbeat` | Health/freshness riêng; timeout → input unavailable, pause policy §9, không clear fatal. |
| `resync` → snapshot/replay hoặc `resync_unavailable` | Clock/epoch/counter baseline và event replay nếu có; không hỗ trợ replay thì không giả phục hồi phần đã mất. |
| `error` | `{code, commandId?, sessionId?, retryable, messageKey}`; không dump frame, stack chứa đường dẫn cá nhân hoặc token vào UI/log. |

Ví dụ mã lỗi **PROPOSED**: `UNSUPPORTED_VERSION`, `INVALID_INPUT`, `SESSION_MISMATCH`, `STALE_INPUT`, `PROVIDER_UNAVAILABLE`, `RESYNC_UNAVAILABLE`. Connect/ready/heartbeat/staleness timeout, retry backoff và kích thước buffer là **OPEN** kỹ thuật cần benchmark. Reconnect bounded/cancellable, epoch mới cần re-handshake; không reset session và không tự resume trước input fresh/clearance.

**PROPOSED security:** cùng laptop thì bind loopback và kiểm Origin/Host cụ thể; LAN cần chấp thuận riêng, TLS và pair token ngắn hạn theo session. Token không nằm trong URL/log; không làm hệ thống tài khoản ở bridge. WebSocket cần kiểm Origin riêng, không nghĩ CORS tự bảo vệ socket. Không thêm endpoint upload video mặc định. Nếu nguồn phone phải gửi frame, đó là subtask riêng có consent/protocol/backpressure/retention, không được coi đã giải quyết bởi channel signals.

**OPEN compatibility:** HTTPS phone → laptop cần certificate được tin cậy, routing, browser permission/network policy và firewall phù hợp. Không giả định `ws://`/HTTP LAN hoạt động trong secure page hoặc `localhost` trên phone trỏ laptop. Mixed-content rules cần kiểm tra trên đúng browser; không giải quyết bằng tắt bảo vệ trình duyệt. [W3C Mixed Content](https://www.w3.org/TR/mixed-content/).

### 12.4. API MVP — hoãn

**PROPOSED B8:** khi scope lớp học được duyệt mới xác định session/result sync, config distribution, class membership và auth. Core local vẫn là authority progress của phiên; server kiểm version/provenance/idempotency và quyền truy cập khi nhận result, không tin score client như chứng chỉ. Chưa đề xuất endpoint chi tiết/DB/auth vendor vì chưa có yêu cầu đã xác nhận.

## 13. Bảo mật và quyền riêng tư — Security and Privacy Considerations

**VERIFIED yêu cầu repo:** training-only; giữ cảnh báo nổi bật và hướng dẫn gọi 115 khi gặp tình huống thật. Không công bố quy trình, threshold/prompt/scoring như đã được thẩm định. Không đưa video, consent form, định danh hoặc secret vào Git. Thiết kế xử lý trên máy là yêu cầu cần xác minh, không phải đặc tính AI hiện tại.

**PROPOSED triển khai sau duyệt:**

- Camera chỉ xin sau user action; không xin microphone nếu không có chức năng cần nó. Dừng track khi kết thúc/rời phiên, xử lý stale permission response; không `MediaRecorder` hay analytics mặc định.
- Assets/config/audio/model version-pinned, ưu tiên self-host khi chọn runtime; model tải lần đầu không có nghĩa video được upload. Offline phải kiểm bằng reload/mất mạng và asset version, không suy ra từ local core.
- Dữ liệu result có thời gian và hành vi vẫn cần bảo vệ dù không tên; chỉ export cần thiết, không kèm pose/frame/confidence log vô hạn. Kết quả mock/mixed luôn có nhãn cả trong file.
- UI render text/prompt theo dữ liệu đã validate, không thực thi JS/config hay chèn signal vào `innerHTML`; command/action allowlist. Giới hạn kích thước input để producer lỗi không làm treo máy.
- IndexedDB cùng origin không phải kho mã hóa/bảo đảm bí mật trước người dùng máy dùng chung; cần chọn xóa dữ liệu, thông báo hạn lưu và tránh chia sẻ ngoài ý muốn.
- Thu dữ liệu người lớn có consent riêng, lưu media tách code/quyền truy cập, consent tách media; Han phụ trách split đánh giá theo người. Kế hoạch số lượng clip không phải giấy phép upload hay quay thật trong phiên luyện tập.
- MVP có PII/sync: cần owner duyệt mục đích, dữ liệu tối thiểu, người truy cập, retention/backup deletion, rút consent và điều kiện áp dụng pháp lý; chưa kết luận tuân thủ pháp luật trong báo cáo này.

**VERIFIED nền tảng, OPEN test thực tế:** MediaDevices được ràng buộc secure context và quyền người dùng; cấp quyền không bảo đảm camera luôn mở thành công. WebKit mô tả video muted/playsinline và khả năng `play()` bị reject; cần thử loa/gesture trực tiếp và xử lý playback error trên thiết bị chọn. Đây không phải xác nhận tương thích mọi iPhone. [W3C Media Capture](https://w3c.github.io/mediacapture-main/getusermedia.html), [WebKit video policies](https://webkit.org/blog/6784/new-video-policies-for-ios/).

## 14. Lộ trình triển khai theo pha — Phased Implementation Roadmap

**PROPOSED, chưa giao worker thực thi.** Các file bên dưới chưa tồn tại trừ ghi chú “existing”; tên có thể tinh chỉnh sau B0 nhưng phải giữ ranh giới editor. Độ khó là so sánh tương đối, không cam kết thời gian. Mỗi pha chỉ được làm sau approval tương ứng trong workflow. Test fixture tổng hợp độc lập Han không thay thế medical approval.

### B0 — Duyệt kiến trúc và contract — P0, ngày 12/11

- **Mục tiêu:** Vinh chọn A/mock và nguồn spec UI; chia phần có thể làm độc lập, đóng các quyết định chặn. Chốt nội dung demo 15/11, không chờ mọi quyết định MVP.
- **Components/files:** tài liệu này để review; lần triển khai sau mới đề nghị cập nhật `docs/DECISIONS.md`, `docs/contracts/AI_SIGNALS.md`, `docs/modules/DROWNING_STATE_MACHINE.md` theo sign-off. Không sửa các file đó trong đợt hiện tại.
- **Dependencies:** Vinh; Han cho wire semantics; medical reviewer cho clinical/completion/score. Antigravity xác nhận ViewModel/screen variants.
- **Acceptance:** có owner/status cho D01–D15 và conflict v1/v2; xác nhận đâu là synthetic/manual/live; vùng file giao độc quyền. Không có approval thì chỉ fixture neutral và thiết kế kỹ thuật.
- **Unit/integration tests:** chưa có implementation; thống nhất bảng ST expected, ví dụ packet và fixture invalid/duplicate. Kiểm spec-to-contract coverage, không gọi tài liệu là test runtime.
- **Risks/blockers:** reviewer chưa có; contract chưa thống nhất. **Owner:** Vinh + Sol High review, Han/reviewer ký phần thuộc mình. **Độ khó:** vừa, rủi ro quyết định cao. **Độc lập Han:** audit, test inventory, config skeleton trung tính.

### B1 — Shared types, module config và validator — P0, 12–13/11

- **Mục tiêu:** tạo contract domain nhỏ, validator runtime không để config lạ chạy; module draft chỉ khi nội dung được chọn rõ.
- **Files:** `web/src/core/types.ts`, `web/src/core/config.ts`; fixture/test `web/tests/core/config.spec.ts`, `web/tests/fixtures/core/*`. `web/src/modules/drowning-child.v0.1.json` chỉ sau duyệt nội dung; seizure demo config tách riêng, không module đầy đủ.
- **Dependencies:** B0 về skeleton/interface; clinical config cần D07/D05/D14. Chưa được duyệt thì fixture tên `synthetic`, không giả config đó là module đã chuẩn hóa.
- **Acceptance:** valid fixture load; missing/duplicate IDs, unknown operator, invalid finite/range, prompt ref và finish/pass rule không hợp lệ bị reject; version/review status giữ được.
- **Tests:** unit positive + invalid config; integration loader trả diagnostics và không start session. Dùng runner đang có nếu phù hợp, không thêm dependency mặc định.
- **Risks/blockers:** ghi lẫn threshold draft/approved. **Owner:** Terra triển khai scope nhỏ sau duyệt, Sol/Vinh review; Luna chuẩn bị bảng contract trước writer. **Độ khó:** vừa. **Độc lập Han:** có, với neutral fixture; chưa khóa raw Han wire schema.

### B2 — Mock adapter và rule evaluation — P0, 13/11

- **Mục tiêu:** provider interface, normalized input, temporal validation/dedup, error lifecycle; replay bằng clock được tiêm.
- **Files:** `web/src/mock/mock-provider.ts`, `web/src/core/signal-adapter.ts`, `web/src/core/rule-evaluator.ts`, `web/tests/core/{adapter,rules}.spec.ts`, synthetic fixtures đã phân writer.
- **Dependencies:** B1; chính sách duration/gap/dedup kỹ thuật B0. Raw live schema vẫn pending Han.
- **Acceptance:** high ngắn không trigger, đủ dwell trigger một lần, missing unknown không clear/correct, duplicate event không tăng, stale/order/epoch xử lý rõ. Nhãn mock/manual không mất.
- **Tests:** unit fake clock với khoảng mẫu không đều, gaps, NaN, version sai; integration replay một trace qua adapter/rules, nguồn input chưa hỗ trợ trả unavailable.
- **Risks/blockers:** vô tình biến confidence thành breath; latest-only làm mất event. **Owner:** Terra, Vinh review contract. **Độ khó:** cao ở temporal semantics. **Độc lập Han:** có cho mock/normalized interface.

### B3 — Training State Machine có unit tests — P0, 13–14/11

- **Mục tiêu:** reducer thuần, đúng thứ tự/subphase, fatal ưu tiên cùng batch; domain không phụ thuộc UI/camera.
- **Files:** `web/src/core/state-machine.ts`, `web/tests/core/state-machine.spec.ts`; chỉ consumer core types đã khóa, không cùng sửa types khi B2 đang làm.
- **Dependencies:** B1 và semantic event contract B2 đã khóa; có thể viết reducer tests song song B2 trước integration.
- **Acceptance:** mỗi step advance một lần, wrong-step bị bỏ, không progress khi interrupted, không tự hoàn thành với unknown; fatal-ever không pass. Cycle kết thúc chỉ theo config được duyệt, fixture neutral có finite finish riêng.
- **Tests:** ST-01/02/04/05/06/08; same-batch fatal + final completion, event cũ sau chuyển step; integration mock → rules → reducer.
- **Risks/blockers:** D05/07/14, confict UX auto skip. **Owner:** Terra một task riêng hoặc Vinh; Sol High review invariant. **Độ khó:** cao. **Độc lập Han:** có bằng semantic fixture.

### B4 — Error, recovery, session lifecycle và audio tối thiểu — P0, 14/11

- **Mục tiêu:** ghép pause reasons, camera/provider/tracking/visibility, start/end một lần, audio preemption; giữ history/counters trước interruption.
- **Files:** `web/src/core/session.ts`, `web/src/audio/audio-manager.ts`, `web/tests/core/{session,audio}.spec.ts`; integration `camera.ts/app.ts` existing hoãn sang B6.
- **Dependencies:** B2/B3; D06/D11, clock/resume/clearance policy; UI feedback audio unavailable cần agreement.
- **Acceptance:** fatal + tracking đồng thời không resume sớm; clear không có input bị chặn; tab ẩn không tích progress; retry/stop hủy effect cũ; fatal ngắt metronome và warning không pause. Stop result một lần với end reason.
- **Tests:** unit fake clock/effect sink, lost/recovered, nhiều fatal, stale async callback; integration trace pause→clear→same step và audio mock. Physical audio thuộc B6, không suy từ fake sink.
- **Risks/blockers:** autoplay/TTS, resume policy của spec v2. **Owner:** Terra lifecycle; Vinh audio/integration, mỗi người file riêng. **Độ khó:** cao. **Độc lập Han:** có với status fixtures.

### B5 — Kết quả, chấm điểm và lưu local — P0 tối thiểu, P1 mở rộng

- **Mục tiêu P0 14–15/11:** result versioned, timeline/provenance, fatal-ever, nullable score và JSON export; không chặn demo engine vì chưa có thang điểm. **P1 16–19/11:** IndexedDB/history và scoring khi D12/D14 duyệt.
- **Files:** `web/src/core/results.ts`, `web/src/persistence/results.ts`, `web/tests/core/results.spec.ts`, `web/tests/persistence/results.spec.ts`.
- **Dependencies:** B3/B4 lifecycle/history contract; score weights/pass rule D14; durable storage/retention D12.
- **Acceptance:** aborted/unknown/mock không thành pass; mọi result có module/config/source; finalize/save idempotent; quota/failure giữ result + export fallback. Export không media/PII.
- **Tests:** unit fatal dù điểm cao, zero valid metrics/null, variable FPS weighted coverage; integration 10 synthetic sessions, duplicate save/export và persistence fault bằng fake repository; IndexedDB migration/delete tests chỉ khi triển khai P1.
- **Risks/blockers:** score draft, storage eviction, download semantics iOS. **Owner:** Terra scoped result/storage, Vinh accept; Luna audit schema read-only. **Độ khó:** vừa, scoring/reliability cao hơn. **Độc lập Han:** có; live metrics chỉ nullable.

### B6 — Tích hợp ViewModel và frontend — P0, 14–15/11 sau bàn giao UI

- **Mục tiêu:** nối core với UI hiện hành và variants training/results; giữ Antigravity làm chủ visual. Không rewrite onboarding để tiện engine.
- **Files:** `web/src/presenter.ts`, existing `web/src/{view-model,app,camera,screens}.ts`, component cần thiết; `web/tests/core/presenter.spec.ts`, `web/tests/training.spec.ts`, regression hiện có. Chỉ một integrator sửa vùng shared sau lock/handoff.
- **Dependencies:** B4 + B5 tối thiểu; contract ViewModel và spec v2 đã chốt; quyền stream ở countdown, D09/D10 thiết bị/HTTPS. Không gộp training state với ScreenId.
- **Acceptance:** countdown start session đúng một lần, camera được giữ/chuyển quyền rõ; không clinical decision trong renderer; mock/mixed nổi bật, unknown không “Tốt”; đủ normal/warning/fatal/recovery/results từ snapshot; giữ safety/115.
- **Tests:** presenter unit snapshots/nullability; E2E mock provider normal + fatal + lost input + retry, regression UI-01–UI-06; manual Android/iPhone HTTPS, denial/retry, rotation, loa/blocked audio, background/foreground, 2m.
- **Risks/blockers:** Antigravity cùng sửa files, ViewModel hiện chỉ batch 1, UI v2 chưa landing. **Owner:** Vinh integrator + Antigravity visual review, Sol High review. **Độ khó:** cao. **Độc lập Han:** hoàn toàn với mock.

### B7 — Real CV có điều kiện — không nằm trên đường găng mock 15/11

- **Mục tiêu:** thay provider từng capability đã chứng minh; giữ raw Python experiments nguyên trong task Vinh.
- **Files:** đề xuất `web/src/providers/han-provider.ts`, adapter mapping và `web/tests/contracts/han-provider.spec.ts`; nếu B được duyệt, wrapper/service ở vùng mới Han sở hữu, vị trí chốt sau D01, không tự tạo `backend/` ngay.
- **Dependencies:** B0 D01–D04/D06/D09/D10, Han producer/capability/schema, B2–B6; privacy exception nếu frame rời phone; clinical gate nếu tuyên bố quy tắc thật.
- **Acceptance:** contract nominal/fault pass ở producer và consumer; latency/coverage có số đo thiết bị; một full observable flow + fatal/clear nếu detector đó có thật; capability thiếu vẫn unavailable/mock rõ nhãn. Không đổi UI component để ghép confidence.
- **Tests:** unit adapter recorded synthetic wire fixtures; integration reconnect/seq gap/clock drift/reset/tracking; E2E phone/laptop được công bố đúng nguồn camera; đánh giá accuracy riêng Han, không dùng test UI thay accuracy.
- **Risks/blockers:** chưa có streaming causal estimator hay breath/doll/object detection; runtime/thiết bị/privacy. **Owner:** Han provider, Vinh adapter/integration; Sol review ranh giới. **Độ khó:** cao nhất, chưa đủ dữ liệu ước lượng. **Độc lập Han:** replay/harness/negative tests, không thể hoàn tất live một phía.

### B8 — Backend server tùy chọn và MVP — sau Vòng 1, scope mới

- **Mục tiêu:** chỉ thêm API/database khi được duyệt nhu cầu lớp/đa thiết bị/history sync, app offline/distribution; không chuyển hot loop sang cloud mặc định.
- **Files/components:** chưa chọn framework/path DB; cần ADR/schema/API spec và test plan ở lần approval sau. Giữ core TS tái sử dụng.
- **Dependencies:** kết quả pilot, requirement lớp học, role/tenant/consent/retention, offline conflict policy, ngân sách/vận hành; reviewer cho claims/certificates.
- **Acceptance:** owner ký use case cụ thể; ít dữ liệu nhất, idempotent sync, isolation theo tổ chức, delete/backup policy; offline không mất phiên local. Không yêu cầu làm trước 25/11.
- **Tests:** API schema/auth/authorization/tenant isolation, migration/backup restore/delete, offline sync/retry/conflict, provenance; E2E lớp học chỉ sau scope được duyệt.
- **Risks/blockers:** scope expansion và dữ liệu cá nhân/vận hành. **Owner:** Vinh quyết kiến trúc với team; Terra implementation được chia nhỏ, Han input CV; Sol review. **Độ khó:** cao, chưa chốt effort. **Độc lập Han:** API kết quả có thể độc lập inference sau contract result ổn định.

### Đường phụ thuộc và lịch cắt phạm vi

```mermaid
flowchart LR
  B0[B0 approval] --> B1[B1 types và validator]
  B1 --> B2[B2 adapter và rules]
  B1 --> B3[B3 reducer qua fixture]
  B2 --> B4[B4 lifecycle và audio]
  B3 --> B4
  B4 --> B5[B5 result tối thiểu]
  B4 --> B6[B6 frontend integration]
  B5 --> B6
  Han[Han readiness và signed contract] --> B7[B7 live conditional]
  B6 --> B7
  B6 --> B8[B8 MVP theo scope mới]
```

**PROPOSED cutline:** cuối 13/11 chưa có contract/live readiness thì khóa demo mock, không mở bridge để “cứu deadline”. Ngày 14/11 ưu tiên fatal/recovery/audio/result tối thiểu; ngày 15/11 chỉ nhận phần qua gate và ghi rõ chưa kiểm. Backlog seizure V12 ngày 18/11 khác mong muốn demo 15/11: Vinh chọn một lỗi mock cho 15/11 hoặc giữ 18/11, không tự mở full module. Sau 15/11 mới mở rộng history/scoring/live, quay dữ liệu 16–18, pilot 19–21 nếu đủ consent/safety review; demo 24 và hồ sơ 25 theo backlog. Đây là lịch đề xuất, không xác nhận khả năng hoàn thành.

## 15. Chiến lược unit / integration / E2E — Test Strategy

**PROPOSED:** dùng test runner đã có cho pure TS nếu chạy được không cần page; nhóm core riêng `web/tests/core/` để không lặp unit qua bốn viewport sau khi Vinh duyệt chỉnh cấu hình. Không chạy toàn bộ core bốn lần chỉ để có số test lớn. Nếu cần runner khác, trình nhu cầu cụ thể trước khi cài. Fake monotonic clock, deterministic IDs/provider/effect sink; không dùng sleep thật cho dwell.

| Nhóm và requirement | Normal path | Negative/fault path |
|---|---|---|
| Config — ST-10 | Config synthetic hợp lệ, prompt refs/finish rule đủ | Unknown operator, duplicate IDs, NaN, missing rule, capability thiếu, draft/approved gate |
| Adapter — ST-09 | Version, units, seq/epoch và source được normalize | Invalid bounds, ts lùi, packet duplicate/delayed, missing fields, session mismatch, producer restart |
| Temporal — ST-03/04/07/11 | Dwell đủ và warning lifecycle một lần | Spike ngắn, gaps, silence sau high, unknown không clear, không trừ điểm mỗi frame |
| Counter — ST-08 | Distinct breath/compression events đúng phase | Duplicate ID, replay sau resume, counter giảm, seq gap, delta qua phase; high continuous không tăng breath |
| Reducer — ST-01/02/05/06 | Đúng thứ tự; clear về đúng step/counters | Step tương lai, completion lúc fatal, fatal + finish cùng batch, no fatal vẫn thiếu evidence, mock không clinical pass |
| Lifecycle/audio — ST-11/12 | Start/end một lần, warning tiếp tục, fatal ngắt âm | Tracking + fatal đồng thời, stale callback, tab hidden, camera ended, audio blocked, stop lúc reconnect |
| Result/storage | Đủ versions/source/error history, JSON đọc lại được | Missing metrics null, quota/save fail, duplicate finalization, export không raw media/PII, delete/migration nếu IDB |
| Presenter/UI | Snapshot hiện đủ bước/prompt/results | Unknown không tốt giả; không có threshold medical trong renderer; source mixed còn nhãn |

ST-03/04 có thể dùng trace draft 0.2s/0.7s với dwell fixture 0.5s để chứng minh timing engine, **không** chứng minh threshold đủ an toàn. ST-12 camera/UI hiện có tests mock; chưa tương đương test camera thật hoặc session recovery.

**PROPOSED integration trace bắt buộc:** config synthetic → mock → adapter → rules → reducer → presenter + audio sink + result export. Một trace nominal, một fatal→missing input→clear→same step, một stop/retry có callback phiên cũ. Exact event order, history, counters, nullable assessment và effect IDs phải assert, không chỉ chụp màn.

**PROPOSED E2E:** tách browser mock camera/provider khỏi tests live; kiểm UI-01–UI-06 regression, start session seam, normal/warning/fatal/recovery, unknown overlay, một lỗi co giật mock và kết quả. Cấu hình hiện tại Edge/Chromium viewport mô phỏng không thay Safari. Build và browser run sau approval implementation, báo actual output, không lấy hồ sơ cũ làm pass.

**Manual test Vinh có thể dùng khi đã triển khai:**

1. Mở HTTPS trên Android Chrome và iPhone Safari đã chọn; ghi model máy, OS, browser/build, config/provider version. Đọc training-only/115, từ chối camera rồi retry; thử loa bằng gesture, xoay ngang, kiểm đọc từ 2 m.
2. Chọn fixture **mock có nhãn**, đi qua năm bước của cấu hình test; xác nhận ảnh camera không được coi là AI và source nằm trong export.
3. Tại giữa một bước/subphase, inject fatal; kiểm giữ bước/count, dừng metronome, một record. Đồng thời ngắt input; clear fatal riêng chưa được resume khi input vẫn thiếu. Khôi phục đủ điều kiện rồi tiếp đúng bước.
4. Kết thúc/stop, xem timeline/fatal-ever/unknown metrics; fatal không pass. Xuất JSON và đọc lại, không có frame/landmark/PII. Lặp 10 session kiểm không nhân đôi timer/event/result, thử save lỗi nếu đã có storage.
5. Chuyển tab/khóa máy/camera ended, quay lại theo recovery policy; không cộng tiến độ trong khoảng bị ngắt. Live chỉ thử bằng provider Han đã ký; báo riêng capability còn mock và camera nguồn thật.

**Chưa kiểm trong đợt này:** các test core tương lai, build/browser runtime, điện thoại, audio, Wake Lock/offline, Han live, consent pilot và medical review. Không có test pass nào ở đây đủ thay phê duyệt chuyên môn.

## 16. Phân công multi-agent — Multi-Agent Task Allocation

**PROPOSED cho lần implementation sau approval; không worker nào được khởi chạy trong đợt audit này.** Không cần Orca/worktree để tạo tài liệu hiện tại. Nếu dùng Orca về sau, chỉ sau khi được phép theo scope, không tự spawn implementation từ báo cáo.

| Người/agent | Nhiệm vụ | Vùng ghi độc quyền / điều kiện |
|---|---|---|
| Sol High | Kiến trúc, task card, điều phối dependency, review invariants/evidence | Review read-only mặc định; chỉ sửa tài liệu được giao khi khóa writer. Không medical approval thay reviewer. |
| Luna | Inventory docs, draft contract table, mapping ST tests, checklist conflict | Read-only trước B0; nếu viết docs/fixture thì được chỉ định file cụ thể, không sửa types/config đang do Terra giữ. Không tự quyết wire semantics. |
| Terra | B1–B5 theo bounded task, tests fault path | `web/src/core/`, mock, audio/persistence theo task; một writer cho shared `types.ts/config.ts`; không chạm UI/CV khi chưa giao. |
| Gemini Flash / Antigravity | Frontend visual/UX v2, layout/asset/a11y/phone visual check | Giữ `screens.ts`, components/styles và phần UI shell trong lúc đang làm; không đặt threshold/scoring trong renderer. |
| Vinh | Quyết kỹ thuật, B0, integration B6, test thiết bị, nghiệm thu | Một integrator cho `app.ts/camera.ts/view-model.ts/main.ts/playwright.config.ts/package.json` sau bàn giao; không ai sửa chung đồng thời. |
| Han | Models, streaming provider, capability/quality, count/time contract, CV benchmark | `kill_test_1/` và code model/training chỉ Han hoặc người được Han/Vinh ủy quyền rõ; Vinh làm adapter ngoài vùng đó. |
| Medical reviewer | Quy trình, threshold/severity, lời nhắc, completion, scoring/public claims | Sign-off theo version; không giao cho agent phê duyệt. |

**Có thể song song:** Antigravity UI visual và Terra core nếu `view-model.ts/app.ts/screens.ts` chưa ai khác sửa; Luna test inventory read-only và Han runtime benchmark; B2 rules/adapter và B3 reducer sau khi B1/semantic contract khóa, mỗi task file riêng; result builder và presenter tests sau khi snapshot contract cố định.

**Phải tuần tự:** B0 approval → shared contract/types → consumer implementations; temporal/rule integration + reducer → lifecycle; B6 shared file edits sau Antigravity handoff; live B7 sau signed producer contract + device/privacy gate; medical wording/pass rule sau reviewer. Không cho nhiều agent “tiện tay” cập nhật types/ViewModel/config/decision log.

**Cơ chế bàn giao PROPOSED:** task card ghi writer, allowlist files, input contract version, dependency, expected test/negative trace và stop boundary; owner giữ file lock bằng phân công rõ, không cần công cụ lock mới. Writer trả diff và actual commands; reviewer read-only kiểm, Vinh nhận rồi mới chuyển editor. Nếu source đổi giữa audit/implementation, đọc lại thay vì overwrite. Không worktree/commit/push tự động.

## 17. Phụ thuộc, rủi ro và quyết định mở — Dependencies, Risks, and Open Decisions

| Mức / rủi ro | Trạng thái và bằng chứng | Giảm rủi ro / owner |
|---|---|---|
| P0 — Medical chưa duyệt | **OPEN D07/D14**, mọi procedure/prompt/score/public claim | Reviewer ký version; nếu chưa có chỉ kiểm kỹ thuật nội bộ, không phát hành đã xác thực. |
| P0 — Spec v1/v2 khác nhau | **VERIFIED conflict** §2.3; D05/D06/D15 | Vinh chốt UX source, reviewer chốt ý nghĩa medical; không auto skip/pass. |
| P0 — Event semantics chưa có | **OPEN D02/D03/D04**, C-01/02/03 | Han + Vinh ký distinct event/count authority; mock/manual có nhãn độc lập. |
| P0 — UI đang sửa song song | Thông tin Vinh + `web/` untracked snapshot | Vinh/Antigravity lock/handoff; core worker không sửa UI shared. |
| P0 — Hạn 15/11 gần | **VERIFIED mốc**, không có engine hiện tại | Khóa A/mock, ưu tiên invariants và kết quả tối thiểu; Vinh chấp thuận scope cut. |
| P1 — Python batch bị hiểu là realtime | **VERIFIED** sosfiltfilt/FFT/window, thiếu live producer | Han streaming design và benchmark; không tái dùng MAE clip như live accuracy. |
| P1 — Giới hạn thiết bị/HTTPS/audio | **OPEN D09/D10/D11** | Chọn Android+iPhone cụ thể, HTTPS tin cậy, physical tests; không suy Edge viewport là phone PASS. |
| P1 — Tracking/gaps/counter reset | **OPEN D06**, seq/time/cycle semantics | Clock mapping, pause reason set, freshness, resync, unknown metrics; negative tests. |
| P1 — Mất kết quả hoặc provenance | **OPEN D12**, chưa storage | JSON + save status rõ, nullable assessment, IDB khi cần; mixed không ghi live. |
| P1 — Bridge trái privacy | **OPEN D01/D13** nếu phone→laptop | Không truyền frame mặc định; owner duyệt nguồn camera và thông báo đúng trước thử. |
| P2 — MVP kéo scope sớm | README tầm nhìn dashboard/certificates | Hoãn B8; chỉ mở với use case/owner approval và dữ liệu ít nhất. |
| P2 — Tài liệu/code diverge | Draft nói chưa có app/stack; code đã có batch 1 | D08 chưa auto đóng; sau approval cập nhật decision/spec đúng evidence, không đổi docs trong audit này. |

**D01–D15 từ `docs/DECISIONS.md` đều vẫn OPEN trong báo cáo:** D01 runtime; D02 shoulders; D03 breath; D04 compression; D05 finish; D06 tracking; D07 clinical; D08 stack decision; D09 devices; D10 HTTPS; D11 audio; D12 storage; D13 consent; D14 scoring; D15 mock/live scope. Không có dòng nào trong tài liệu này tự chuyển chúng thành APPROVED.

Phụ thuộc ngoài repo còn cần xác nhận: khả năng Han producer từng signal, reviewer, thiết bị thật, địa chỉ HTTPS/certificate được tin cậy, audio đã duyệt và lịch/consent pilot. Model ~9 MB trong README không đại diện tổng tải SDK/WASM/audio hoặc FPS trên máy yếu.

## 18. Các quyết định cần owner duyệt — Decisions Requiring Owner Approval

Đề nghị Vinh review bảng dưới; **chưa thực hiện implementation**. Phần chưa chốt không cần chặn toàn bộ research/fixture trung tính, nhưng phải chặn tích hợp/clinical behavior tương ứng.

| Approval | Owner | Phương án tối thiểu đề nghị / lựa chọn khác | Việc bị chặn khi chưa chốt |
|---|---|---|---|
| A01 — Kiến trúc prototype, D01/D15 | Vinh; Han xác nhận readiness | **A/mock trước 15/11**; B chỉ khi producer/transport/privacy được xác minh; C hoãn | Scope triển khai B1–B6 cụ thể, mọi server/bridge mới |
| A02 — Nguồn UX và vùng file | Vinh + Antigravity | Lấy v2 làm hướng visual nếu owner xác nhận; adapter giữ batch 1, B6 bàn giao riêng | Sửa ViewModel/app/camera/screens; không tự đồng bộ các spec cũ |
| A03 — Breath/count/time/capability, D02–D04/C01–C08 | Han + Vinh | Distinct events + epoch/seq, Han physical authority, app cycle authority; fallback mock/manual rõ nhãn | Live progression/count và khẳng định AI thấy đầy đủ bước |
| A04 — Step completion, timeout/skip, cycles, D05/D07 | Reviewer + Vinh | Chưa duyệt: synthetic fixture; nếu chọn timeout phải ghi unobserved, không correct | Config module thực, auto qua gọi 115/20s, 5-cycle/6-minute completion |
| A05 — Fatal/clear/tracking/resume, D06/D07 | Vinh + Han, reviewer cho ý nghĩa/ngưỡng | Pause reason set, unknown không clear, resume cùng bước; dwell/ROI policy phải ký | Recovery tự động, threshold clear và timer pause chính thức |
| A06 — Điểm/pass/coverage, D14 | Vinh + reviewer | **Score null và not_assessed khi thiếu approval/evidence**, giữ fatal-ever không pass theo draft | Score số học, badge đạt, ngưỡng 80 hoặc tuyên bố trình độ |
| A07 — Lưu/export/retention, D12/D13 | Vinh + team | RAM + JSON không PII; IDB nếu cần pilot history; không raw video | Lịch sử bền hơn, liên kết người tham gia, mọi upload/sync/record |
| A08 — Thiết bị/HTTPS/audio, D09–D11 | Vinh + team; reviewer duyệt lời nhắc | Một Android + một iPhone được ghi version; thử loa user gesture; audio draft chỉ nội bộ | Claim phone-ready, public prompts, audio/offline acceptance |
| A09 — Nếu chọn B: nguồn camera/privacy exception | Vinh + Han + team/consent owner | Ưu tiên trạm laptop rõ nhãn; phone→laptop phải đồng ý frame rời phone | Truyền camera frame qua LAN và câu “video không rời máy” |
| A10 — Task đầu tiên và quyền ghi | Vinh | B1a ở §19, một worker/allowlist file, không tiếp tục tự động | Mọi thay đổi code sau báo cáo này |

## 19. Nhiệm vụ implementation backend đầu tiên chính xác — Exact First Backend Implementation Task

**PROPOSED task card B1a — Shared core types và config validator bằng fixture tổng hợp.** Chỉ thực hiện sau Vinh duyệt task này; không triển khai ngay khi hoàn tất báo cáo. Đây là phần Application Core, không phải dựng server.

| Thuộc tính | Nội dung giao việc |
|---|---|
| Goal | Chứng minh config boundary: JSON đúng schema thành typed config; invalid/unknown fail rõ trước start. Đặt nền consumer thuần TS độc lập UI/Han. |
| Owner/worker | Terra sau approval; Vinh nghiệm thu, Sol High read-only review. Một writer cho shared types/config. |
| Allowlist chính xác | **Chỉ** tạo `web/src/core/types.ts`, `web/src/core/config.ts`, `web/tests/core/config.spec.ts`. Synthetic fixture inline trong test để task đầu không cần thêm module JSON/fixture file. |
| Dependency | Vinh chấp thuận skeleton config/domain và file ownership; không cần Han ký wire schema hay reviewer ký procedure để test fixture trung tính. Nếu task yêu cầu đưa quy trình thật vào config, dừng xin đúng owner trước. |
| Input | `unknown` object và bảng operator schema tối thiểu owner chọn; neutral step/rule/prompt IDs, không dùng procedure/tham số medical chưa duyệt. |
| Output | Discriminated validation result: config hợp lệ hoặc diagnostics theo field path/code; không coercion giá trị sai, không silently drop rule lạ, không `eval`. |
| Non-goals | Không state machine/rule execution, không đổi `BatchViewModel`/UI/camera/audio; không Han packet/types giả đã approved; không DB/API/server; không đổi package/lock/config test, không dependency mới. |
| Acceptance normal | Fixture neutral versioned, unique steps/rules, prompt refs và finish rule supported → valid typed config; không mutate input. |
| Acceptance fault | Reject missing/unsupported schema version, duplicate step/rule ID, unknown completion operator, invalid/non-finite/range duration, prompt ref không tồn tại, finish/pass rule không hỗ trợ. Diagnostics rõ; không fallback thành passed. |
| Unit command dự kiến | Trong `web/`: `npm.cmd exec -- playwright test tests/core/config.spec.ts --project=desktop --no-deps --reporter=line --output=$env:TEMP\first-aide-b1a-tests`. Kiểm test discovery và runner có browserless unit trước; config hiện tại vẫn khởi động build/preview. Đây là **lệnh tương lai chưa chạy**, không cần cài package. |
| Kiểm tra sau implementation | `npm.cmd run typecheck`; `npm.cmd run build`; command unit trên sau khi kiểm runners; `git diff --check` và kiểm cả file untracked. Build/test artifact là generated trong lần implementation được duyệt, không phải deliverable audit này. Nếu cần sửa shared runner config, trả đề xuất cho integrator thay vì vượt allowlist. |
| Manual review | Vinh đọc một fixture valid và một fixture unknown operator, đối chiếu lỗi field path; giải thích vì sao invalid không thể start. Đây không phải kiểm phone hay y khoa. |
| Stop boundary | Nếu thiếu semantic/type quyết định ảnh hưởng Han/medical/UI, ghi OPEN và dùng fixture neutral trong phần độc lập; không viết tiếp B2/B3 để tự lấp contract. |
| Deliverable lần đó | Diff ba file, requirement mapping B1/ST-10, actual unit/typecheck/build commands/results, unverified behavior và đề xuất task B2; không commit/push. |

**Trạng thái khi kết thúc báo cáo:** chỉ có kế hoạch để review. Vinh cần duyệt kiến trúc/cutline và B1a; Han/reviewer cần ký đúng phần contract/chuyên môn. Không tự chuyển sang implementation sau tài liệu này.
