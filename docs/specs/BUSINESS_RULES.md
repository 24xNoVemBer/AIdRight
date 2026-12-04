# Luật nghiệp vụ & Ranh giới AI — AIdRight (`BUSINESS_RULES.md`)

**Cập nhật lần cuối:** 2026-11-27  
**Audit baseline source code:** Commit `668b7ce` (xem `docs/CURRENT_STATE.md` mục 0 để đối chiếu `Current HEAD` và `Working tree status`).

> **Quy ước 3 trục trạng thái (không đánh đồng code đang chạy với chính sách đã duyệt):**
> - **Policy Approval Status:** `APPROVED` (đã chốt trong spec/hợp đồng Đ1) · `PROPOSED` (đề xuất tạm) · `WAITING_OWNER_DECISION` / `UNKNOWN` (chưa được PO / Owner / Cố vấn y tế chốt).
> - **Enforcement Layer:** `UI` (App/Web client) · `Edge` (Edge Function `station`) · `RPC` (PostgreSQL RPC) · `DB` (ràng buộc bảng/index/trigger/RLS) · `None` (chưa cưỡng chế bằng code).
> - **Verification Status:** `VERIFIED (Node)` (đã chạy test Node trên baseline) · `REPORTED (pgTAP/Edge)` (chỉ có trong báo cáo trước, hiện `NOT RUN`) · `IMPLEMENTED (Static)` (chỉ kiểm tra tĩnh source code) · `NOT VERIFIED` (chưa có bằng chứng kiểm thử).

---

## 1. An toàn y khoa & Huấn luyện

| Mã | Quy tắc | Policy Approval | Enforcement Layer (`AS-IS`) | Verification Status | Nguồn / Bằng chứng |
|---|---|---|---|---|---|
| **BR-MED-01** | Không bao giờ chấm `"đạt"` nếu phiên tập phát hiện lỗi nguy hiểm, bất kể điểm số tổng cao. | `APPROVED` | `UI` (`session/engine.js`) | `VERIFIED (Node)` (`goi4-session-engine.test.mjs`) | `README.md:166`, `2026-11-14-huong-c-design.md:37` |
| **BR-MED-02** | Không bao giờ yêu cầu ép tim hoặc ép bụng thật lên người; chỉ tập trên đạo cụ (`bup-be`, `goi`, `thu-bong`, `khan`, `ao`). | `APPROVED` | `UI` (luồng B1 & nội dung màn) | `VERIFIED (Node)` (`goi3-setup.test.mjs`) | `2026-11-14-huong-c-design.md:38,92` |
| **BR-MED-03** | Độ sâu ép tim không đo được bằng camera/gối ở Đ1; trường `metrics.depth` cố định là `"chưa đo"`. | `APPROVED` | `UI` (`core/store.js:36`, `seed.sql:303`) | `IMPLEMENTED (Static)` | `web/app/js/core/store.js:36` |
| **BR-MED-04** | Bài kiểm tra nghiên cứu tại trạm (`C5t`) chỉ hiện `"Đã ghi lại"` / `"Cảm ơn bạn..."`, không lộ điểm, kết luận Đạt/Chưa đạt hay chỉ số. | `APPROVED` | `UI` (`goi6` C5t) | `VERIFIED (Node)` (`goi6-station-mode.test.mjs`) | `2026-11-14-ui-ux-mvp-design.md:44`, `docs/backend-d1-check.md:60` |
| **BR-MED-05** | Hành vi khi gặp lỗi nguy hiểm trong **bài kiểm tra trạm C4**: dừng sửa (`"dung"`) hay chỉ ghi nhận và cho chạy tiếp (`"chi-ghi"`). | `WAITING_OWNER_DECISION` (`MED-01`, chờ Cố vấn y tế) | `UI` (`STATION_TEST_DANGER_MODE = "dung"` tạm thời) | `VERIFIED (Node)` (cờ đổi mode) · Chính sách `NOT VERIFIED` | `station-api.js:24`, `docs/BAN-GIAO.md:85` |
| **BR-MED-06** | Quy trình chấm tham chiếu AHA/ILCOR 2025; phụ lục chuyên môn là bản nháp, phải được Cố vấn y tế đối chiếu giáo trình Chữ thập đỏ VN trước khi mở thí điểm. | `PROPOSED` / `WAITING_OWNER_DECISION` (`MED-01`) | `None` (chờ duyệt chuyên môn) | `NOT VERIFIED` | `2026-11-14-huong-c-design.md:145-147` |

---

## 2. Quyền riêng tư, Lớp dưới 18 tuổi & Giả danh Nghiên cứu

| Mã | Quy tắc | Policy Approval | Enforcement Layer (`AS-IS`) | Verification Status | Nguồn / Bằng chứng |
|---|---|---|---|---|---|
| **BR-PRV-01** | **Zero media egress:** video và ảnh xử lý cục bộ trên thiết bị, không gửi lên server. Ba lớp giới hạn kích thước `<= 64 KiB` (HTTP request, JS object, DB `jsonb::text`) là lớp phòng vệ bổ sung, không tự nó bảo đảm zero media egress. | `APPROVED` | `UI` (`web/vision/` cục bộ) · `Edge` (`handlers.ts:628-640,665-668,743-745`) · `DB` (`000100:109`) | `IMPLEMENTED (Static)` · Edge `413` `REPORTED` (chưa test Mức 4 thiết bị thật) | `docs/engineering/SECURITY.md` mục 1.1 |
| **BR-PRV-02** | **Giảm thiểu định danh trực tiếp (`under18 = true`):** tuyệt đối không lưu/hiển thị `display_name` (chỉ dùng `code`, ví dụ `HS-01`). *(Lưu ý: không đồng nghĩa "zero personal data" vì mã gắn với lớp/trường/ngày tập vẫn là dữ liệu giả danh có thể tái định danh ngoài hệ thống.)* | `APPROVED` | `UI` (`api-supabase.js:908-925`, `goi6`) · `Edge` (`handlers.ts:436,523`) · `RPC` (`000200:258,478`) · `DB` (2 trigger `000100:129-183`) | Client `VERIFIED (Node)` · DB trigger `REPORTED (pgTAP)` · Race `INV-04` `NOT VERIFIED` | `000100_lop-hoc.sql:129-183`, `SECURITY.md` mục 1.2 |
| **BR-PRV-03** | Học viên tên tạm ở lớp `under18 = true` tại trạm bắt buộc nhập theo định dạng mã `^[A-Z]{1,4}-?\d{1,4}$`; sai trả `422 under18_code_only`. | `APPROVED` | `Edge` (`handlers.ts:20,515-517`) · `DB` (trigger `under18_name_forbidden` làm lớp phụ) | `REPORTED (Edge live)` (hiện `NOT RUN`) | `handlers.ts:20,514-537` |
| **BR-PRV-04** | **Giả danh xuất nghiên cứu (Pseudonymization):** `export_research_rows` xuất `participant_ref` = 10 ký tự hex đầu của `sha256(student_id \|\| class_id)`, không xuất `code` hay `display_name`. *(Là giả danh tất định không có secret salt, không khẳng định "ẩn danh hoàn toàn" khi chưa có đánh giá tái định danh.)* | `APPROVED` (cấu trúc Đ1) · Rủi ro tái định danh `WAITING_OWNER_DECISION` (`POL-01`) | `RPC` (`000200:592`) | `REPORTED (pgTAP)` (hiện `NOT RUN`) | `000200_rpc-giang-vien.sql:592`, `SECURITY.md` mục 1.2 |

---

## 3. Phân loại lớp, Vòng đời buổi học, QR & Trạm

| Mã | Quy tắc | Policy Approval | Enforcement Layer (`AS-IS`) | Verification Status | Nguồn / Bằng chứng |
|---|---|---|---|---|---|
| **BR-CLS-01** | Có 3 loại lớp (`thuong`, `thi-diem-can-thiep`, `thi-diem-doi-chung`) với lịch buổi tương ứng và `station_count` từ 1–6. | `APPROVED` | `UI` (`api-supabase.js:950-969`) · `DB` (`CHECK` `000100:21-32`) | Client `VERIFIED (Node)` · DB `REPORTED (pgTAP)` | `000100_lop-hoc.sql:21-32` |
| **BR-SES-01** | Mỗi lớp tại một thời điểm có tối đa 1 buổi `dang-dien-ra` (`session_already_live`). | `APPROVED` | `RPC` (`start_class_session`) · `DB` (partial unique `000100:69-71`) | `REPORTED (pgTAP)` (hiện `NOT RUN`) | `000100:69-71`, `000200:42-50` |
| **BR-SES-02** | Mã QR ngẫu nhiên 24 byte base64url, chỉ lưu SHA-256 hex, hạn **10 phút** (Figma D4 `83:573`). Đổi QR (`refresh_session_qr`) vô hiệu mã cũ ngay. | `APPROVED` | `RPC` (`start_class_session`, `refresh_session_qr`) · `Edge` (`handleOpen:316-319`) | `REPORTED (pgTAP/Edge)` (hiện `NOT RUN`) | `000200:52-61,114-128`, `handlers.ts:316-319` |
| **BR-SES-03** | Mỗi buổi có tối đa 1 trạm đang mở cho mỗi số trạm `1..6` (`closed_at IS NULL`); trùng trả `409 station_taken`. | `APPROVED` | `Edge` (`handleOpen:341-343`) · `DB` (partial unique `000100:92-94`) | `REPORTED (pgTAP/Edge)` (hiện `NOT RUN`) | `000100:92-94`, `handlers.ts:341-343` |
| **BR-SES-04** | Kết thúc buổi (`end_class_session`) chuyển sang `da-xong`, xóa QR và đóng mọi trạm; lệnh trạm sau đó trả `401 station_closed`. *(Khoảng trống `AS-IS`: `handleResults` và `handleOpen` chưa khóa buổi nên còn race condition.)* | `APPROVED` | `RPC` (`end_class_session`) · `Edge` (`authenticateStation:261-268`) · **Thiếu khóa DB ở `handleResults`/`handleOpen`** | `REPORTED (pgTAP/Edge)` · Race Đ2A `REPORTED` (chưa có trong workspace), `INV-02` `NOT VERIFIED` | `000200:138-175`, `handlers.ts:261-268` |
| **BR-SES-05** | Ngưỡng coi một trạm là trực tuyến (`online`): `last_seen_at` trong vòng **30 giây** gần nhất. | `PROPOSED` / `WAITING_OWNER_DECISION` (`SPEC-01`, giá trị tạm) | `RPC` (`live_session_view:234`) · `Edge` (`handlers.ts:18,424`) | `REPORTED (pgTAP)` (hiện `NOT RUN`) | `000200:234`, `handlers.ts:18`, `docs/BAN-GIAO.md:89` |

---

## 4. Đồng ý Nghiên cứu (Consent), Ghi kết quả & Xuất dữ liệu

| Mã | Quy tắc | Policy Approval | Enforcement Layer (`AS-IS`) | Verification Status | Nguồn / Bằng chứng |
|---|---|---|---|---|---|
| **BR-CON-01** | `has_research_consent(student_id)`: `withdrawn_at IS NULL`, người lớn cần `adult_on`, lớp `under18 = true` cần đủ cả `school_on` và `parent_on`. | `APPROVED` | `DB` (`has_research_consent` `000100:188-206`) | `REPORTED (pgTAP)` (hiện `NOT RUN`) | `000100:188-206` |
| **BR-CON-02** | Ghi lượt tập luôn được phép theo quyền trạm và buổi. Mọi lượt mới qua RPC trạm dùng cho luyện tập khi thời điểm tập và hiệu lực consent chưa thể xác minh. Marker từ client chỉ giữ tương thích. Cờ lịch sử cần quy trình xác minh riêng trước khi dùng cho nghiên cứu. | `APPROVED` theo O01, xuất thật chờ POL-01 | `RPC` 01200 và 01600, Edge `result-schema.ts` | `VERIFIED (local)` | Final Backend Polish |
| **BR-CON-03** | Rút consent ghi thời điểm rút và bỏ cờ nghiên cứu của các kết quả liên quan, kể cả nguồn ghép có provenance. UUID, người học, buổi, dữ liệu đào tạo được giữ. | `APPROVED` cơ chế O01, retention đang chờ | `RPC` 01200 dùng khóa học viên | `VERIFIED (local)` hai thứ tự khóa và ghép | Final Backend Polish |
| **BR-CON-04** | Cấp lại consent không cấp quyền cho lượt đã có. Mốc offline lịch sử, CSV đã xuất, quyền yêu cầu xóa, retention và consent dưới 18 tiếp tục chờ chính sách. | `WAITING_OWNER_DECISION` POL-01 cho chính sách còn lại | `submit_consent` khóa học viên từ 00500 | `VERIFIED (local)` cho hành vi cấp lại | Final Backend Polish |
| **BR-RES-01** | Retry cùng UUID chỉ ACK nếu khớp buổi, học viên gốc, các trường kết quả, timestamp và payload JSONB. Trùng UUID khác nội dung trả 409. Buổi đã đóng giữ hàng chờ để D6 đối soát. | `APPROVED` O05–O06 | `RPC` 01300/01350, Edge và PWA | `VERIFIED (local)` | Final Backend Polish |
| **BR-RES-02** | Chủ lớp ghép hồ sơ tạm với hồ sơ chính thức hợp lệ cùng lớp và nhập lý do. Giữ UUID, thời điểm, nội dung và quyền nghiên cứu đã có nếu cả nguồn lẫn đích còn consent. Audit lưu người, lý do và thời điểm. Heartbeat và import chỉ tham chiếu học viên chưa ghép. Chủ thể và buổi của lượt có provenance được bảo vệ. | `APPROVED` O03 | `RPC` 01150, FK 01550 và trigger 01700 | `VERIFIED (local)` | Final Backend Polish |
| **BR-EXP-01** | Luyện tập đọc metadata lớp và một dòng đại diện mỗi học viên trong một snapshot. Code xếp thứ tự và UUID phân xử lượt đồng hạng. Nghiên cứu đọc một snapshot theo quyền và consent, có thời điểm và phạm vi, mặc định tắt. | `APPROVED` cơ chế O07, xuất thật chờ POL-01 | `RPC` 01400, 01650 và D6 | `VERIFIED (local)` | Final Backend Polish |

---

## 5. AI Capability Matrix & Ranh giới Đánh giá (`web/vision/` vs App vs Backend)

> **Nguyên tắc:** Không tự thay đổi thuật toán Vision (`web/vision/` do Han phụ trách), logic chấm điểm y khoa hay chính sách consent. Bảng dưới đây làm rõ **ai/cái gì đo**, **cái gì chưa đo được**, và **ranh giới giữa kiểm tra hợp đồng dữ liệu với độ tin cậy AI**.

### 5.1 Ma trận Năng lực Đo lường Đ1 (`AS-IS` theo `web/vision/README.md` & `web/app/js/core/store.js`)

| Cơ chế đánh giá | Hạng mục cụ thể ở Đ1 | Nguồn tín hiệu / Giới hạn đã biết |
|---|---|---|
| **AI Automated Measurement (`web/vision/` chạy cục bộ)** | - Nhịp ép tim (`compression.rate_bpm`, `zone: slow/ok/fast`, `count`) qua lọc 1–3 Hz + FFT/đếm đỉnh.<br>- Tư thế tay trên ngực (`signals.hands_on_chest`).<br>- Lỗi nguy hiểm nhấc/vác búp bê (`signals.doll_lifted`: hai cổ tay nâng trên hông ≥ 0,4 giây khi quỳ thẳng/đứng).<br>- Điều kiện căn khung vai (`debug.shoulders_visible`). | - `rate_bpm` là `null` trong 5 lần ép đầu (`"Đang đo…"`).<br>- `doll_lifted` **chưa bắt được nhấc thấp** (tay chưa lên quá hông) và chưa nhận diện vật thể búp bê (`doll_found = null`).<br>- Kết quả sơ bộ mới thử trên 8 clip YouTube + thử nội bộ iPhone; chưa có AI Evaluation đầy đủ ở góc 45° lớp học (`AI-01`). |
| **Self-Confirmation (Người tập tự xác nhận trên App)** | - Kiểm tra phản ứng, gọi 115, ngửa đầu nâng cằm (`head_tilted = null`), thổi ngạt (`mouth_to_mouth = null`), kiểm tra dị vật trong miệng (`object_in_mouth = null`).<br>- Các bước 1–4 ở quy trình đầy đủ (ghi nhận `unscored` / `– Chưa chấm` bằng camera). | Phụ thuộc trung thực/thao tác tự bấm của người tập; `web/vision/` hiện trả `null` cho các tín hiệu này (`web/vision/README.md:47`). |
| **Instructor Confirmation (Giảng viên xác nhận trực tiếp / Web Khu D)** | - Quan sát thực tế chất lượng động tác không đo được bằng camera (độ sâu ép, thể tích thổi, đặt tay đúng điểm giải phẫu).<br>- Ghép học viên tên tạm (`D4`), xác nhận thu/rút phiếu đồng ý giấy (`D8`), xuất và sử dụng bản ghi luyện tập (`D6`) làm minh chứng đào tạo (không phải chứng chỉ). | Không tự động hóa hoàn toàn; giảng viên là người chịu trách nhiệm chuyên môn tại lớp. |
| **Unmeasured Metrics (Chỉ số KHÔNG đo được ở Đ1)** | - **Độ sâu ép tim** (`metrics.depth` luôn cố định `"chưa đo"`).<br>- **Thể tích / hiệu quả thổi ngạt**.<br>- **Độ nhả ngực hoàn toàn (chest recoil)**.<br>- **Lực ép trực tiếp** trong cầm máu và độ chính xác mốc giải phẫu trên búp bê.<br>- **Cầm máu nói chung** (04/12/2026, [ADR-0007](../adr/0007-cam-mau-khong-dung-ai-d1.md)): không bật camera; đo bằng **cảm ứng màn hình** (máy nằm ngửa, ép tay qua khăn). `holdDurationSec` là thời gian thực sự ép, `liftCount` là số lần nhấc tay (`null` nếu chưa từng ép / không có cảm ứng, gồm trạm), `offTargetSec = null`, `score = null`. Không đo lực ép. | Nằm ngoài khả năng camera 2D & đạo cụ gối/búp bê thường; đã chốt ở mục **Không làm** của `MVP_SCOPE.md`. |

### 5.2 Trường hợp AI không đủ bằng chứng để đánh giá (Insufficient Evidence / Unseen)
- **Không thấy người / mất cổ tay / thiếu trường tín hiệu:** `person_found = false`, các trường `signals.*` là `null` (`"chưa biết"`), bước tương ứng ghi trạng thái `unseen` (`Không thấy`) hoặc `unscored` (`– Chưa chấm`) — **không được suy diễn là `"đúng"`**.
- **Mất khung hình giữa phiên:** > 2 giây hiện cảnh báo; > 30 giây trong trạm C4 tự hủy lượt (gián đoạn — không tính `"chưa đạt"` và không trừ tiến độ tự tập, `goi4-session-engine.test.mjs`, `goi6-station-mode.test.mjs`).
- **Suy giảm điều kiện thiết bị:** thiếu sáng (B4 đọc nhắc bật thêm đèn) hoặc máy nóng tụt khung hình kéo dài (`fps.throttled = true` ghi kèm trong `SessionResult.fps`).

### 5.3 Ranh giới giữa Schema Validation và Độ tin cậy Kết quả AI
- **Schema / Contract Validation (Backend Edge + DB):** Kiểm tra kiểu dữ liệu, tập giá trị hợp lệ (`module`, `level`, `outcome`), giới hạn kích thước `<= 64 KiB` (`handlers.ts`, `000100:109`, hoặc `result-schema.ts` ở Đ1 Hardening `REPORTED`). Lớp này **chỉ chứng minh JSON hợp lệ về mặt cấu trúc API**.
- **Độ tin cậy Kết quả AI (AI Reliability):** Một `SessionResult` vượt qua 100% schema validation **vẫn có thể sai về mặt lâm sàng/AI** (ví dụ đếm nhầm nhịp do góc quay lệch, thiếu sáng, rung máy, hoặc không bắt được nhấc thấp). Độ tin cậy AI chỉ được đánh giá qua **AI Evaluation độc lập** (`TESTING.md` mục 5, `AI-01`) và kiểm duyệt chuyên môn của Cố vấn y tế (`MED-01`).

---

## 6. Tổng hợp Quyết định Chính sách đang chờ Owner / PO / Chuyên gia

Không agent nào được tự quyết các mục sau:
1. **`POL-01` (PO & Nhóm nghiên cứu):** Chính sách rút đồng ý (xóa dòng vs tách giữ hồ sơ luyện tập Thông tư 19), xử lý CSV đã xuất, cấp lại đồng ý (re-consent), mốc hiệu lực với lượt offline lịch sử (`recorded_at` vs `received_at`), xử lý retry UUID đã xóa, chính sách lưu trữ dữ liệu lớp dưới 18 tuổi, và đánh giá rủi ro tái định danh của `participant_ref`.
2. **`MED-01` (Cố vấn y tế):** Chế độ xử lý lỗi nguy hiểm khi thi tại trạm C4 (`STATION_TEST_DANGER_MODE`: `"dung"` vs `"chi-ghi"`) và duyệt phụ lục chuyên môn y khoa (đối chiếu AHA/ILCOR 2025 vs Chữ thập đỏ VN).
3. **`SPEC-01` (PO / Han / Thiết kế):** Ngưỡng trực tuyến 30 giây, ~15 câu chữ tự viết (`docs/review-notes-d1.md`), 2 ảnh thẻ kỹ năng cầm máu, xác nhận danh sách bước tự xác nhận với Vision (chỉ còn áp dụng cho CPR; Cầm máu đã chốt toàn bộ tự xác nhận theo ADR-0007).


## Quy tắc đã duyệt cho candidate Post-Audit

- Chỉ cho đổi loại lớp mở chưa có lịch, roster hoặc audit. Lớp đã có một trong các dữ kiện đó cần quy trình chuyển loại riêng. Mở trạm theo cấu hình hiện tại và giữ trạm đang hoạt động khi giảm cấu hình.
- Chỉ refresh QR khi buổi đang diễn ra và lớp chưa lưu trữ. Hồ sơ đã chính thức không chuyển ngược thành tạm; chủ lớp dùng RPC xác nhận hồ sơ tạm, giữ nguyên UUID và provenance.
- **F03 Teacher-approved Late Recovery (candidate local qua 02050):** assess từng queue item; chỉ chủ lớp đã xác thực được quyết định `accept`/`reject` qua RPC riêng. Accept lượt mới đòi evidence `teacher_observed` hoặc `supervisor_confirmed`, lý do và timestamp gốc bất biến thuộc `[session_started_at, session_ended_at)`. Deadline là 24 giờ sau giờ đóng do server ghi; `confirmed_existing` luôn xác nhận được sau deadline. Quyết định idempotent theo UUID + fingerprint chính xác. Existing match giữ nguyên lịch sử và research flags; accept lượt mới luôn ghi `include_in_research=false`. Migration dự kiến `02000`. Contract: [OFFLINE_RECOVERY.md](../architecture/OFFLINE_RECOVERY.md). Chuyển thiết bị vẫn BLOCKED.
- [Đặc tả POL-01/MED-01](P5_PRIVACY_MEDICAL_SAFETY.md) ghi chính sách cần duyệt. Các mốc retention chỉ dùng thảo luận. Giữ nguyên giới hạn Vision và cổng xuất nghiên cứu.
