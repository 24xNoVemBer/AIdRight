# Backlog kỹ thuật, Sản phẩm & Điều tra Rủi ro — AIdRight (`BACKLOG.md`)

**Cập nhật lần cuối:** 2026-11-29
**Căn cứ:** Audit baseline `668b7ce`, `docs/BAN-GIAO.md`, `docs/backend-d1-check.md`, `docs/review-notes-d1.md`, các báo cáo `REPORTED` từ Codex Cloud và kết quả review tài liệu Nhóm A/B.

> Không tự triển khai bất kỳ hạng mục nào dưới đây khi chưa có Task Specification và phê duyệt của Owner. Không tự chuyển giả thuyết rủi ro (`SUSPECTED RISK`) thành bug đã xác nhận (`VERIFIED DEFECT`) khi chưa tái hiện bằng kiểm chứng thực tế.

---


## Post-Audit Remediation và Neon Delta Review

- BUG-01–06 và D07–D11 theo [báo cáo candidate](../POST_AUDIT_REMEDIATION_REPORT.md). Neon cần chạy Windows thật cho BUG-05. RPC CSV phân trang được duy trì để tương thích, browser đã dùng snapshot.
- F03 Teacher-approved Late Recovery đã kiểm chứng local tới `02050`. Đ6 còn Owner manual và kiểm thử trên thiết bị dùng chung. Cross-device tiếp tục BLOCKED. [Báo cáo closure](../FINAL_BACKEND_CLOSURE_REPORT.md)
- POL-01/MED-01 có [đặc tả review](specs/P5_PRIVACY_MEDICAL_SAFETY.md); cần Owner, nhóm nghiên cứu và cố vấn y tế duyệt trước Pilot. Giữ research gate tắt và nghiệm thu Đ6 riêng.

## Final Acceptance Audit

F02 đồng bộ hồ sơ, F04 giữ queue legacy trong phạm vi lớp, F05 bảo vệ tham chiếu và provenance, F06 tách marker khỏi eligibility, F08 snapshot luyện tập. F03 local late recovery có thiết kế F0 và implementation `02000` còn WIP; cross-device vẫn cần producer/kênh chuyển dữ liệu được duyệt. Giữ các cổng Đ6 và POL-01. [Bằng chứng audit lịch sử](../FINAL_ACCEPTANCE_AUDIT_REPORT.md)

## Tiến độ Final Backend Polish

R07 và O01–O07 đã có triển khai và kiểm thử local. Đ6 còn chờ nghiệm thu Owner, Staging cô lập và các cổng POL-01/MED-01. Giữ pending đối với lượt đến muộn chưa có ACK, chính sách retention và xuất nghiên cứu thật. [Checkpoint, giới hạn và quyết định còn mở](reports/2026-11-28-final-backend-polish-checkpoint.md)

## Quy ước Trạng thái Thực thi & Phân loại Vấn đề

### A. Trạng thái Thực thi (Execution Status)

| Trạng thái | Ý nghĩa |
|---|---|
| `READY` | Đủ điều kiện kỹ thuật và nghiệp vụ để lập Spec/Plan và xin Owner Approval bắt đầu. |
| `BLOCKED` | Bị chặn bởi task tiên quyết (dependency) hoặc điều kiện hạ tầng (ví dụ chưa bật Docker/Supabase local). |
| `IN_PROGRESS` | Đang được triển khai theo Plan đã được Owner phê duyệt. |
| `WAITING_OWNER_DECISION` | Đang chờ quyết định từ Owner, PO, Cố vấn y tế hoặc Nhóm nghiên cứu trước khi chốt hướng làm hoặc mốc phạm vi. |
| `WAITING_ACCEPTANCE` | Đã hoàn tất triển khai + kiểm chứng, đang chờ Owner nghiệm thu. |
| `DONE` | Đã qua Owner Acceptance và cập nhật Final Checkpoint. |
| `DEFERRED` | Chủ động hoãn sang giai đoạn sau (Đ2 / Sau MVP). |

### B. Phân loại Lỗi & Rủi ro (Defect / Risk Classification)

| Phân loại | Ý nghĩa |
|---|---|
| `DOCUMENTATION DEFECT` | Sai lệch, mâu thuẫn hoặc mô tả thiếu chính xác trong tài liệu (đã hoặc cần sửa ở tầng docs, không kết luận là lỗi runtime). |
| `REPORTED DEFECT` | Lỗi/lỗ hổng được báo cáo trong tài liệu ngoài workspace (ví dụ báo cáo Codex Cloud hoặc báo cáo kiểm thử cũ), chưa tự tái hiện lại trên môi trường local hiện tại. |
| `SUSPECTED RISK` | Giả thuyết rủi ro rút ra từ phân tích tĩnh schema/code/concurrency — **chưa được tái hiện hay chứng minh bằng test runtime**, chỉ đưa vào hàng đợi điều tra. |
| `VERIFIED DEFECT` | Lỗi đã được tái hiện trực tiếp và có bằng chứng kiểm thử (`FAIL`) trên workspace hiện tại. |

---

## P0 — Xác minh Baseline & Khôi phục/Đồng bộ Nền tảng Backend (Bắt buộc trước mọi tính năng mới)

**Thứ tự phụ thuộc bắt buộc:** `BE-P0-02` (xác minh baseline sạch) và `BE-P0-01A` (thu hồi/chốt phương án patch) → `BE-P0-01B` (nhập/triển khai từng đợt có kiểm soát) → `BE-P0-01C` (kiểm chứng đầy đủ local + concurrency + đồng bộ tài liệu).

| ID | Hạng mục | Phụ thuộc (Dependency) | Trạng thái | Nguồn gốc & Điều kiện nghiệm thu |
|---|---|---|---|---|
| **BE-P0-02** | **Baseline Verification trên Supabase local:** Chạy kiểm chứng baseline hiện tại (`npx supabase@3.4.0 start`, `test db`, Edge Function live), xác minh **quyền SQL có hiệu lực thực tế** (`has_table_privilege` trên 8 bảng) và giải mã sai lệch `plan(63)` trong `02_rpc-giang-vien.test.sql:3` so với ghi chép `70/70` ở `docs/backend-d1-check.md:94`. | Cần Docker + Supabase CLI (được Owner duyệt nếu phải tải) | `PARTIAL / BLOCKED (Docker)` | **Phần tĩnh `DONE`:** Đã xác nhận `plan(63)` vs `70/70` là `DOCUMENTATION DEFECT` từ commit `71cb4ac` và chuẩn bị truy vấn PG 17 audit quyền hiệu lực. **Phần runtime `BLOCKED`** do Docker Desktop tắt & `supabase` CLI chưa cache. |
| **BE-P0-01A** | **Codex Patch Recovery & Acquisition / Spec & Plan:** Lập bộ đặc tả kỹ thuật + kế hoạch triển khai TDD sạch cho 3 đợt Đ1 Hardening → Đ2A → Đ2B tại `docs/plans/2026-11-27-be-p0-01-codex-recovery.md`. | Không | `WAITING_ACCEPTANCE` | Hoàn tất & được Hydrogen Independent Review `APPROVE` (#6); Neon Technical Approval chọn Kịch bản B (Clean TDD Re-implementation). |
| **BE-P0-01B** | **Controlled TDD Implementation (Đ1 Hardening → Đ2A → Đ2B):** Triển khai tuần tự 3 đợt: (1) Đ1 Hardening (`000300`, `result-schema.ts`, `sessionId` queue/Web Locks/`storage.js`/C4 retry), (2) Đ2A (`000400` `record_station_result`), (3) Đ2B (`000500` đồng bộ khóa consent & `submit_consent`, `station_transaction_checks.py`). Giữ nguyên `POL-01`. | Sau `BE-P0-01A` | `DONE · OWNER_ACCEPTED` | Runtime local trên nhánh handoff đã được nghiệm thu. [Checkpoint](reports/2026-11-27-codex-p0-runtime-checkpoint.md) |
| **BE-P0-01C** | **Local Verification (Mức 3 Docker), Concurrency Audit & Doc Sync:** Chạy thực tế pgTAP (`53 + 86 = 139` assertions), Edge Function live (`be-station-function.test.mjs`), `station_transaction_checks.py` (Đ2A + `--test-consent` Đ2B) trên Supabase local, và hoàn tất đối soát tài liệu. | **Bật Docker Desktop hoặc chuyển sang Codex Cloud (`docs/reports/CODEX_CLOUD_HANDOFF.md`) + Owner duyệt** | `DONE · LOCAL_VERIFIED` | 140/140 pgTAP, 7/7 mục Python và App 72/72 có Edge live trên Codex Cloud. [Checkpoint](reports/2026-11-27-codex-p0-runtime-checkpoint.md) |
| **BE-P0-MINI** | Thu hẹp quyền PostgreSQL 17 `MAINTAIN` trên tám bảng nghiệp vụ. | Sau P0 | `WAITING_ACCEPTANCE` | `00700`, pgTAP 167/167 và review ACL độc lập. [Checkpoint](reports/2026-11-27-backend-autonomous-checkpoint.md) |

---

## P1 — Quyết định nghiệp vụ & Khắc phục khoảng trống (Trước hoặc Sau Pilot theo quyết định Owner)

| ID | Hạng mục | Phụ thuộc / Người quyết định | Trạng thái | Ghi chú |
|---|---|---|---|---|
| **POL-01** | **Chốt chính sách Consent, Retention & Pseudonymization:** Khi rút đồng ý thì tách/giữ bản ghi luyện tập (Thông tư 19) hay xóa cả dòng `turn_results`; xử lý CSV đã xuất; ý nghĩa cấp lại đồng ý (re-consent); mốc hiệu lực cho lượt offline lịch sử; lưu trữ dữ liệu dưới 18; cách chống retry với UUID đã xóa; đánh giá rủi ro tái định danh `participant_ref`. | PO + Nhóm nghiên cứu | `WAITING_OWNER_DECISION` | Đang chạy baseline tạm xóa dòng `include_in_research = true`. Bắt buộc chốt trước `Pilot-ready`. |
| **MED-01** | **Chốt chế độ lỗi nguy hiểm C4 & duyệt chuyên môn y khoa:** Quyết định `STATION_TEST_DANGER_MODE` (`"dung"` vs `"chi-ghi"`) và duyệt phụ lục chuyên môn (đối chiếu AHA/ILCOR 2025 vs giáo trình Chữ thập đỏ VN). | Cố vấn y tế | `WAITING_OWNER_DECISION` | Mặc định tạm `"dung"`. Bắt buộc chốt trước `Pilot-ready`. |
| **SPEC-01** | **Chốt chi tiết Spec & UI còn mở:** Ngưỡng trực tuyến 30 giây của trạm, ~15 câu chữ tự viết (`docs/review-notes-d1.md`), 2 ảnh thẻ kỹ năng cầm máu, và xác nhận các bước tự xác nhận với Vision (Han) cho CPR. Cầm máu đã chốt không dùng camera ở Đ1 ([ADR-0007](adr/0007-cam-mau-khong-dung-ai-d1.md)). | PO + Han + Thiết kế | `WAITING_OWNER_DECISION` | — |
| **BE-P1-01** | **Thiết kế quy trình đối soát hàng đợi offline:** Xử lý lượt thuộc buổi đã đóng, lượt cũ thiếu `sessionId`, lỗi vĩnh viễn 4xx gây head-of-line blocking, và lượt bị mất `stationToken` (liên kết `INV-06`, `INV-08`). | Sau `BE-P0-01C` + **Owner chốt mốc phạm vi trước Pilot hay sau Pilot Đ2** (`MVP_SCOPE.md`) | `WAITING_OWNER_DECISION` | Không tự thay đổi MVP scope; chờ Owner chốt trước Pilot hay Đ2. |
| **BE-P1-02** | **Đổi danh tính học viên phía server sau khi lượt đã đồng bộ ("Không phải tôi" ở C5/C5t):** Thiết kế và triển khai thao tác phía server (hiện `station-api.js:1260` chỉ sửa được khi `!prevRecord.synced`). | Sau `BE-P0-01C` + **Owner chốt mốc phạm vi trước Pilot hay sau Pilot Đ2** (`MVP_SCOPE.md`) | `WAITING_OWNER_DECISION` | Không tự thay đổi MVP scope; chờ Owner chốt trước Pilot hay Đ2. |
| **BE-P1-03A** | **Atomic Class Creation.** RPC `create_class_atomic` tạo lớp, danh sách học viên và lịch trong một giao dịch. | Sau `BE-P0-01C` | `WAITING_ACCEPTANCE` | Đã kiểm chứng trên Supabase local và review độc lập. [Checkpoint](reports/2026-11-27-codex-p0-runtime-checkpoint.md) |
| **BE-P1-03A-MINI** | Khóa idempotency tạo lớp theo giảng viên và UUID yêu cầu. | Sau Đ3A | `WAITING_ACCEPTANCE` | `00800`, retry live và 3/3 ca tranh khóa. Re-review đạt. [Checkpoint](reports/2026-11-27-backend-autonomous-checkpoint.md) |
| **BE-P1-03B** | Roster trạm qua một RPC. | Sau `BE-P0-01C` | `WAITING_ACCEPTANCE` | `00900`, một RPC trả đủ 1250 học viên. Đã đo trước/sau và review. [Checkpoint](reports/2026-11-27-backend-autonomous-checkpoint.md) |
| **BE-P1-03C** | Phân trang export luyện tập, nghiên cứu và danh sách lớp. | Sau `BE-P0-01C` | `WAITING_ACCEPTANCE` | Cả hai CSV đạt 1250/1250, kiểm tra tài khoản khác và review đã đạt. [Checkpoint](reports/2026-11-27-backend-autonomous-checkpoint.md) |
| **BE-P1-D3B** | Khóa mở trạm, kiểm tra học viên đã ghép, bảo vệ tên lớp dưới 18, giới hạn ghi trực tiếp cột định danh. | Sau `BE-P0-01C` | `WAITING_ACCEPTANCE` | `01000` và `01050`, sáu ca tranh khóa và review đạt. Chính sách lịch sử vẫn theo `INV-05` và `BE-P1-02`. [Checkpoint](reports/2026-11-27-backend-autonomous-checkpoint.md) |
| **BE-P1-D4-TECH** | Bảo toàn queue trong lỗi mạng và storage, cách ly lỗi từng lượt và tiếp tục gửi lượt hợp lệ. | Sau `BE-P0-01C` | `WAITING_ACCEPTANCE` | Queue 27/27, Edge live và re-review đạt. Quy trình nghiệp vụ vẫn theo `BE-P1-01` và `BE-P1-02`. [Checkpoint](reports/2026-11-27-backend-autonomous-checkpoint.md) |

---

## Investigation Register — Giả thuyết Rủi ro Toàn vẹn Dữ liệu & Concurrency (Chưa kiểm chứng)

> **Lưu ý quan trọng:** Các mục `INV-01`..`INV-08` dưới đây ghi nhận các rủi ro rút ra từ phân tích tĩnh schema/code baseline `668b7ce` (không trùng lặp với phạm vi đã biết của `BE-P0-01*` / `BE-P0-02`). Chúng **KHÔNG phải bug đã được xác nhận (`VERIFIED DEFECT`)** cho tới khi được điều tra và tái hiện bằng test thực tế (sử dụng `docs/templates/BUG_INVESTIGATION.md`).

| ID | Phân loại | Chủ đề & Giả thuyết rủi ro | Bằng chứng tĩnh (`668b7ce`) | Trạng thái & Liên kết |
|---|---|---|---|---|
| **INV-01** | `SUSPECTED RISK` | **Quan hệ chéo `Student–Class–Session–Station`:** `turn_results` và `stations` dùng các FK đơn lẻ (`class_session_id`, `station_id`, `student_id`), không có ràng buộc composite ở tầng bảng để bảo đảm `student.class_id = class_session.class_id` hay `station.class_session_id = turn_results.class_session_id` nếu có thao tác ghi ngoài đường Edge/RPC chuẩn. | `000100_lop-hoc.sql:77-110` | `READY` (điều tra sau `BE-P0-01C`) |
| **INV-02** | `SUSPECTED RISK` | **Race condition giữa mở trạm (`POST /station/open`) và đóng buổi (`end_class_session`):** `handleOpen` đọc `class_sessions` rồi `POST stations` trong 2 HTTP request rời không khóa `class_sessions` → giả thuyết có thể tạo trạm mở (`closed_at IS NULL`) sau khi `end_class_session` vừa commit `da-xong`. | `handlers.ts:301-338`, `000200:138-175` | `READY` (điều tra cùng/sau `BE-P0-01C`) |
| **INV-03** | `SUSPECTED RISK` | **Race condition giữa ghép học viên tạm (`resolve_temp_student`) và ghi kết quả trạm:** `handleResults` chỉ kiểm tra `students` thuộc `class_id`, không kiểm tra `merged_into IS NULL` và không đồng bộ khóa với `resolve_temp_student` → giả thuyết lượt mới có thể bị ghi gắn vào bản ghi học viên tạm đã được merge (và có thể bị ẩn khỏi `live_session_view` / `export_practice_rows` vốn lọc `merged_into IS NULL`). | `handlers.ts:675-681`, `000200:314,330-394,543` | `READY` (điều tra sau `BE-P0-01C`) |
| **INV-04** | `SUSPECTED RISK` | **Race cập nhật thuộc tính lớp (`classes.under18` / `classes.kind`) ảnh hưởng `students` & consent:** 2 trigger `under18` kiểm tra `EXISTS` ở `READ COMMITTED` không khóa chéo hàng lớp/học viên; đồng thời `has_research_consent` phụ thuộc `classes.under18` và `include_in_research` phụ thuộc `classes.kind <> 'thuong'`, trong khi khóa dòng `students` không khóa dòng cha `classes` (hiện `authenticated` có policy `FOR ALL` trên `classes`). | `000100_lop-hoc.sql:129-206`, `ADR-0005` | `READY` (điều tra sau `BE-P0-01C`) |
| **INV-05** | `SUSPECTED RISK` | **`ON DELETE CASCADE` & Quyền xóa hồ sơ đào tạo:** `authenticated` có policy `FOR ALL` trên `classes`, `students`, `class_sessions`, `consents`, trong khi các FK đặt `ON DELETE CASCADE` xuống `turn_results` và `consents` → giả thuyết giảng viên gửi `DELETE` lên lớp/học viên/buổi học có thể xóa dây chuyền cả `turn_results` (dù bị `REVOKE DELETE` trực tiếp trên `turn_results`), làm mất hồ sơ Thông tư 19 và dữ liệu nghiên cứu. | `000100:40,55,98-100,119`, `000110:58-131` | `READY` (điều tra ưu tiên cao sau `BE-P0-02` / `BE-P0-01C`) |
| **INV-06** | `SUSPECTED RISK` | **Station recovery sau reload hoặc hết hạn QR & vòng đời `stationToken`:** `stationToken` chỉ lưu trong RAM JS (`station-remote.js:133`), không có TTL riêng và không có nút thu hồi từng trạm từ D4; khi trình duyệt reload/sập tab, token mất trong khi dòng `stations` cũ vẫn `closed_at IS NULL` (`409 station_taken` nếu mở lại cùng số) và QR hết hạn sau 10 phút → cần giảng viên đổi QR và mở lại trạm khi buổi còn mở. | `station-remote.js:133`, `handlers.ts:227-274,316-345`, `ADR-0006` | `READY` (liên kết `BE-P1-01`) |
| **INV-07** | `REPORTED DEFECT` (identity) · `SUSPECTED RISK` (payload) | **Duplicate UUID với identity hoặc payload khác nhau:** Tại `668b7ce`, pre-check `handlers.ts:699` không đối chiếu `student_id` và nhánh `SQLSTATE 23505` (`handlers.ts:775-778`) trả `200` mù bằng `includeInResearch` cục bộ mà không đọc lại DB. Ngay cả sau khi đối chiếu buổi+học viên (phần `REPORTED` ở Đ1 Hardening/Đ2A), trường hợp cùng UUID + cùng buổi + cùng học viên nhưng **khác payload / `outcome`** vẫn là giả thuyết chưa kiểm chứng. | `handlers.ts:685-714,775-778`, `ADR-0003` | `BLOCKED` (phần identity thuộc `BE-P0-01B`; phần payload điều tra sau `BE-P0-01C`) |
| **INV-08** | `SUSPECTED RISK` | **Offline Queue: lỗi vĩnh viễn 4xx (head-of-line blocking), buổi đã đóng, browser storage/origin/eviction & Web Locks fallback:** `flushQueue` (`station-remote.js:495`) dừng toàn bộ vòng lặp khi gặp lỗi không phải 200/201 (1 mục `400`/`404`/`409`/`413`/`422` chặn mọi lượt hợp lệ đứng sau); `first-aide-db` bị cô lập theo origin (HTTP vs HTTPS/đổi domain), có rủi ro bị trình duyệt di động (iOS Safari) thu hồi (eviction) và Web Locks fallback trong RAM không tuần tự hóa giữa nhiều tab. | `station-remote.js:406-441,468-501`, `core/storage.js`, `ADR-0006` | `WAITING_OWNER_DECISION` (liên kết `BE-P1-01` — Owner chốt phạm vi reconciliation trước Pilot hay Đ2) |
| **INV-09** | `SUSPECTED RISK` | **Retry sau Ambiguous Commit:** Nếu máy chủ đã commit thành công `201` nhưng rớt mạng trước khi client nhận phản hồi (client giữ lượt trong hàng đợi), rồi sau đó buổi học đóng (`401 station_closed`) hoặc `withdraw_consent` xóa dòng trước khi client kịp retry → client và giảng viên không phân biệt được lượt đã ghi thành công trước đó với lượt chưa từng lên máy chủ (hoặc retry sau `withdraw_consent` có thể chèn lại UUID cũ). | `station-remote.js:384-430`, `000200:430-432`, `ADR-0003` | `WAITING_OWNER_DECISION` (liên kết `POL-01` & `BE-P1-01`) |

---

## P2 — Hạ tầng Staging / Pilot / Production & Kiểm thử Thiết bị thật

| ID | Hạng mục | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|
| **OPS-01** | Dựng môi trường **Staging** tách biệt (Supabase `ap-southeast-1`, HTTPS), cấu hình secrets (`service_role` chỉ ở Edge Function), tắt `enable_signup` công khai, đẩy migration & deploy Edge Function `station` cùng đợt với web/PWA tương thích. | `BE-P0-01C` + Owner duyệt | `BLOCKED` | Tuyệt đối tách biệt credentials Staging và Production. |
| **OPS-02** | Cấu hình SMTP quên mật khẩu giảng viên và quy trình tạo tay tài khoản cho 2 đơn vị thí điểm (không có màn tự đăng ký). | `OPS-01` | `BLOCKED` | `docs/BAN-GIAO.md:76` |
| **OPS-03** | Host tĩnh có HTTPS (Cloudflare Pages / Vercel / GitHub Pages) và cập nhật `web/shared/api-config.js` theo cấu hình môi trường (chỉ URL + publishable key). | `OPS-01` | `BLOCKED` | PWA + camera bắt buộc HTTPS. |
| **QA-01** | Kiểm thử E2E luồng 5–7 trên điện thoại thật (iOS Safari, Android Chrome) qua Staging HTTPS (Software Testing Mức 4), ghi nhận và sửa lỗi theo từng nhóm màn. | `OPS-01`, `OPS-03` | `BLOCKED` | Điều kiện bắt buộc cho `Pilot-ready`. |
| **AI-01** | **AI Evaluation độc lập (Han phụ trách):** Đánh giá độ chính xác nhận diện (`cpr_rate`, `doll_lifted`, `hands_on_chest`) ở góc chéo 45°, điều kiện ánh sáng lớp học, trên búp bê CPR & gối và điện thoại thật. | Độc lập với backend (thuộc luồng AI/Vision) | `READY` *(ngoài phạm vi code backend)* | Tách biệt khỏi Software Testing (`docs/engineering/TESTING.md` mục 5). |
| **OPS-04** | Hoàn thiện năng lực vận hành **Production-ready**: monitoring/alerting, chính sách backup & diễn tập restore PostgreSQL, quy trình lockstep release & rollback/incident runbook. | `QA-01`, `POL-01`, `MED-01` | `BLOCKED` | Điều kiện bắt buộc cho `Production-ready` (`DEFINITION_OF_DONE.md`). |

---

## P3 — Đợt 2 (Đ2) & Sau MVP (Hoãn đến sau thí điểm)

| ID | Hạng mục | Trạng thái | Ghi chú |
|---|---|---|---|
| **D2-01** | **UI/Web Đ2:** Trang chủ trạng thái `"đến hạn ôn"`; Web giảng viên các mục Tổng quan, Ôn lại và Tổ chức; hỗ trợ 1 giảng viên thuộc nhiều đơn vị (`orgs` RLS). | `DEFERRED` | Làm sau đợt thí điểm tháng 3/2027. |
| **POST-01** | **Module sau MVP:** làm trước **Đột quỵ** (Owner thêm 04/12; dự kiến dạng nhận biết dấu hiệu + gọi 115, không camera; cần cố vấn y tế duyệt nội dung). Sau đó: CPR nhũ nhi, Tư thế nằm nghiêng an toàn (gồm tình huống co giật), Hóc dị vật, Rắn cắn, Tai nạn giao thông. | `DEFERRED` | `docs/specs/MVP_SCOPE.md`, thứ tự module: `docs/ROADMAP.md` |
| **POST-02** | **Vision mở rộng (Han phụ trách):** Bắt lỗi nhấc thấp qua vùng khóa búp bê, đánh giá tự động các bước hiện đang tự xác nhận. | `DEFERRED` | Thuộc phạm vi `web/vision/` (cấm sửa từ luồng backend/app). |
