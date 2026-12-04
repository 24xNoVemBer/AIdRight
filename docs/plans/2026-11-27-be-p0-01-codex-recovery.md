# Đặc tả Kỹ thuật & Kế hoạch Triển khai — `BE-P0-01`: Khôi phục / Tái triển khai Gia cố Backend (Đ1 Hardening → Đ2A → Đ2B)

- **Ngày lập:** `2026-11-27`
- **Audit baseline source code:** `668b7ce` (`main` — 0 thay đổi application code trong `web/` và `supabase/`)
- **Phân tầng quy trình (`AGENT_WORKFLOW.md`):** `Full 10-step` (rủi ro cao: migration, RLS/grants, PostgreSQL RPC, Edge Function, concurrency/locking, consent, offline storage; bắt buộc có Independent Reviewer)
- **Liên kết:**
  - Backlog: [`docs/BACKLOG.md`](../BACKLOG.md) (`BE-P0-01A` → `BE-P0-01B` → `BE-P0-01C`; phụ thuộc tiên quyết `BE-P0-02`)
  - Hiện trạng: [`docs/CURRENT_STATE.md`](../CURRENT_STATE.md) (mục 1 & mục 2)
  - Chuẩn bảo mật & kiểm thử: [`docs/engineering/SECURITY.md`](../engineering/SECURITY.md), [`docs/engineering/TESTING.md`](../engineering/TESTING.md)
  - Kiến trúc & ADR liên quan: [`ADR-0002`](../adr/0002-rls-and-authorization-boundaries.md), [`ADR-0003`](../adr/0003-uuid-based-idempotency.md), [`ADR-0004`](../adr/0004-atomic-station-result-recording.md), [`ADR-0005`](../adr/0005-consent-transaction-locking.md), [`ADR-0006`](../adr/0006-offline-queue-strategy.md)
  - Tham chiếu lịch sử (`REPORTED` — chưa có code trong workspace): [`docs/reports/codex-cloud/`](../reports/codex-cloud/)

---

# Phần I — Đặc tả Công việc (`TASK_SPEC` — Bước 3 `Specify`)

## 1. Objective (Mục tiêu)

Thiết lập bộ đặc tả kỹ thuật và kế hoạch triển khai chi tiết, sẵn sàng thực thi cho `BE-P0-01B` và kiểm chứng tại `BE-P0-01C` nhằm đưa tuần tự 3 đợt gia cố nền tảng backend vào repository theo một trong hai kịch bản:
- **Kịch bản A (Controlled Patch Import & Audit):** Nhập nguyên bản diff/patch từ Codex Cloud (nếu Owner thu hồi được) và kiểm định từng dòng theo chuẩn PostgreSQL 17 / `SECURITY.md` trước khi nghiệm thu.
- **Kịch bản B (Clean TDD Re-implementation):** Tái triển khai sạch theo hướng test-first bám sát đặc tả này nếu không lấy được diff từ Codex Cloud.

Ba đợt triển khai tuần tự giải quyết triệt để các khoảng trống P0 trước khi mở rộng tính năng mới hoặc dựng Staging:
1. **Batch 1 — Đ1 Hardening:** Thu hồi quyền mức bảng vượt RLS (`TRUNCATE`/`REFERENCES`/`TRIGGER`), khóa quyền cột khi tạo lịch `class_sessions`, xác thực sâu schema `SessionResult` + `sessionId` tại Edge Function `station`, đối chiếu danh tính buổi + học viên khi trùng UUID (cả pre-check và nhánh `SQLSTATE 23505`), cô lập hàng đợi offline theo `sessionId` kèm Web Locks, sửa cờ báo lưu bền trung thực trong `core/storage.js` và bổ sung cảnh báo thử lại ở màn C4.
2. **Batch 2 — Đ2A (Atomic Result Recording):** Đóng cửa sổ TOCTOU giữa xác thực trạm và ghi kết quả bằng RPC nguyên tử `record_station_result` (`SECURITY INVOKER`, chỉ `service_role`), khóa `class_sessions FOR SHARE → students → stations` xung đột trực tiếp với `FOR UPDATE` của `end_class_session`.
3. **Batch 3 — Đ2B (Consent Transaction Locking & Concurrency Checks):** Đóng cửa sổ TOCTOU giữa ghi kết quả và rút/cấp đồng ý bằng cách đọc trạng thái consent bằng câu lệnh riêng sau khi khóa dòng `students` ở `READ COMMITTED` ngay trong `record_station_result`, chuyển thao tác ghi phiếu đồng ý D8 sang RPC `SECURITY DEFINER` có khóa `students FOR UPDATE` và `search_path` an toàn, thu hồi quyền ghi trực tiếp `consents` từ trình duyệt, và khôi phục bộ kiểm thử tranh chấp khóa 2 kết nối PostgreSQL (`supabase/tests/station_transaction_checks.py`).

---

## 2. Problem (Vấn đề cần giải quyết)

> **Phân định trạng thái bắt buộc:** Toàn bộ 4 báo cáo trong `docs/reports/codex-cloud/` (`codex-d1-hardening-report.md`, `codex-d2a-report.md`, `codex-d2b-mini-report.md`, `codex-d2b-report.md`) chỉ ở trạng thái **`REPORTED`** — **chưa có bất kỳ dòng code, migration hay test nào tương ứng trong workspace tại baseline `668b7ce`**.

### Hiện trạng thực tế (`AS-IS` kiểm chứng trực tiếp tại commit `668b7ce`)

1. **Quyền bảng vượt RLS & quyền ghi trực tiếp cột nhạy cảm trên PostgreSQL 17:**
   - [`supabase/migrations/20261126000110_rls.sql`](../../supabase/migrations/20261126000110_rls.sql#L15-L31): chỉ thu hồi `INSERT, UPDATE, DELETE, TRUNCATE` từ `anon` trên 8 bảng và từ `authenticated` trên 4 bảng chỉ đọc (`orgs`, `instructors`, `stations`, `turn_results`). **Thiếu câu lệnh `REVOKE`** đối với `TRUNCATE`, `REFERENCES`, `TRIGGER` cho `PUBLIC`, `anon`, `authenticated` trên 8 bảng (đặc biệt trên 4 bảng ghi `classes`, `students`, `class_sessions`, `consents`; quyền hiệu lực runtime được kiểm chứng tại `BE-P0-02`, trong khi báo cáo Cloud `REPORTED` ghi nhận `authenticated` còn quyền `TRUNCATE` hiệu lực trên `consents`).
   - [`supabase/migrations/20261126000110_rls.sql`](../../supabase/migrations/20261126000110_rls.sql#L88-L107) & [`web/instructor/js/api-supabase.js`](../../web/instructor/js/api-supabase.js#L971-L982): policy `class_sessions_all_own` (`FOR ALL`) cho phép `authenticated` ghi trực tiếp cả 9 cột của `class_sessions` (gồm `status`, `started_at`, `ended_at`, `qr_token_hash`, `qr_expires_at`), có thể vượt qua các RPC quản lý vòng đời buổi học; `createClass` ở dòng `975` vẫn gửi tường minh `status: "chua-bat-dau"`.
   - [`supabase/migrations/20261126000110_rls.sql`](../../supabase/migrations/20261126000110_rls.sql#L110-L131) & [`web/instructor/js/api-supabase.js`](../../web/instructor/js/api-supabase.js#L1362-L1388): policy `consents_all_own` (`FOR ALL`) cho phép `authenticated` ghi trực tiếp bảng `consents`; hàm `markConsentSubmitted` ở dòng `1382-1384` gọi thẳng `client.from("consents").upsert(..., { onConflict: "student_id" })` đặt `withdrawn_at: null` mà không khóa dòng `students`.

2. **Khoảng trống xác thực hợp đồng & chống trùng UUID tại `POST /station/results`:**
   - [`supabase/functions/station/handlers.ts`](../../supabase/functions/station/handlers.ts#L628-L673): chưa có `result-schema.ts`; `req.arrayBuffer()` đọc toàn bộ thân yêu cầu vào bộ nhớ nếu thiếu header `Content-Length`; chỉ kiểm tra kích thước `<= 65536` bytes, định dạng UUID và `outcome`, nên một JSON `<= 64 KiB` mang thêm trường lạ (ví dụ ảnh thu nhỏ base64 kích thước nhỏ hoặc dữ liệu sai kiểu ở `steps`/`metrics`/`dangerErrors`/`timeline`/`fps`) vẫn lọt vào `turn_results.payload`.
   - [`supabase/functions/station/handlers.ts`](../../supabase/functions/station/handlers.ts#L654-L682) & [`handlers.ts`](../../supabase/functions/station/handlers.ts#L733): chưa yêu cầu/đối chiếu `sessionId` từ thân request với buổi của `stationToken` (thiếu `409 session_mismatch`); dòng `733` vẫn ưu tiên nhận cờ `parsedObj.isTest` từ client thay vì suy dẫn bắt buộc từ `class_sessions.kind` trong CSDL.
   - [`supabase/functions/station/handlers.ts`](../../supabase/functions/station/handlers.ts#L686-L714) & [`handlers.ts`](../../supabase/functions/station/handlers.ts#L775-L778): ở bước đọc trước (`:699`), Edge chỉ kiểm tra `existing.class_session_id !== session.id` mà **bỏ sót đối chiếu `existing.student_id === studentId`**; ở nhánh chạm khóa chính đồng thời (`SQLSTATE 23505`, `:776-777`), Edge trả mù `200 { id: resultId, duplicate: true, includeInResearch }` bằng biến cục bộ mà **không đọc lại DB** để kiểm tra `class_session_id` + `student_id`, không lấy `include_in_research` thật của bản ghi thắng cuộc và bỏ qua cập nhật `stations`.

3. **Rủi ro gửi chéo buổi ở hàng đợi offline, thiếu Web Locks & báo lưu bền giả:**
   - [`web/app/js/screens/goi6/station-remote.js`](../../web/app/js/screens/goi6/station-remote.js#L205-L263) & [`station-remote.js`](../../web/app/js/screens/goi6/station-remote.js#L444-L513): mục hàng đợi chỉ lưu `classId` (không có `sessionId`) và `matchClassFilter` trả `true` cả khi mục thiếu `classId`. Khi mở một buổi mới của cùng lớp (ví dụ buổi kiểm tra sau khi buổi tập đã đóng), `flushQueue` ở [`station-api.js`](../../web/app/js/screens/goi6/station-api.js#L669-L670) và [`station-api.js`](../../web/app/js/screens/goi6/station-api.js#L1155) sẽ gửi lượt tập cũ vào buổi kiểm tra mới.
   - [`web/app/js/screens/goi6/station-remote.js`](../../web/app/js/screens/goi6/station-remote.js#L228-L263) & [`station-remote.js`](../../web/app/js/screens/goi6/station-remote.js#L515-L533): các thao tác đọc–sửa–ghi mảng `station_pending_queue_v1` chưa được tuần tự hóa bằng Web Locks hay hàng đợi promise nội bộ, dễ ghi đè làm mất mục khi `sendResult` và `flushQueue` (hoặc nhiều tab) chạy chồng lấn.
   - [`web/app/js/core/storage.js`](../../web/app/js/core/storage.js#L207-L227): dòng `223` viết `return savedLocal || true;`, luôn trả `true` ngay cả khi cả IndexedDB lẫn `localStorage` đều lỗi và dữ liệu chỉ nằm tạm trong `memoryFallback` (RAM).
   - [`web/app/js/screens/goi6/c4-luot-tap.js`](../../web/app/js/screens/goi6/c4-luot-tap.js#L250-L291): `finalizeTurn` điều hướng thẳng sang `c5-ket-qua-ngan` / `c5t-da-ghi-lai` mà không kiểm tra việc lưu kết quả có thành công bền vững hay không, khiến người dùng mất lượt im lặng khi tải lại trang.

4. **Cửa sổ Race Condition TOCTOU khi đóng buổi học (`end_class_session` vs `handleResults`):**
   - [`supabase/functions/station/handlers.ts`](../../supabase/functions/station/handlers.ts#L227-L274) xác thực `session.status === "dang-dien-ra"` và `station.closed_at === null` ở HTTP request 1, nhưng mãi tới HTTP request 5 ([`handlers.ts`](../../supabase/functions/station/handlers.ts#L754-L773)) mới gọi `POST /rest/v1/turn_results`.
   - Trong PostgreSQL 17, `INSERT INTO public.turn_results` chỉ lấy khóa ngoại nội bộ `FOR KEY SHARE` trên `class_sessions` trong thời gian thực thi câu lệnh `INSERT` đơn lẻ và không kiểm tra lại `status = 'dang-dien-ra'`. Nếu [`end_class_session`](../../supabase/migrations/20261126000200_rpc-giang-vien.sql#L138-L175) (`FOR UPDATE OF cs`) commit `da-xong` xen giữa bước xác thực và bước chèn, kết quả vẫn được ghi thành công (`201`) vào buổi đã đóng thay vì trả `401 station_closed`.

5. **Cửa sổ Race Condition TOCTOU giữa đọc/cấp/rút đồng ý nghiên cứu (`consents`):**
   - [`supabase/functions/station/handlers.ts`](../../supabase/functions/station/handlers.ts#L748-L753) gọi `rpc/has_research_consent` ở một giao dịch HTTP riêng trước khi chèn `turn_results`. Ngay cả khi đã có khóa dòng `students` lúc ghi (Đ2A), nếu cờ `include_in_research` được tính trước khi lấy khóa `students`, một giao dịch [`withdraw_consent`](../../supabase/migrations/20261126000200_rpc-giang-vien.sql#L401-L434) thắng khóa và commit trước (đặt `withdrawn_at = now()` và xóa các dòng `include_in_research = true` cũ) vẫn bị giao dịch ghi chờ sau chèn tiếp một dòng mới mang `include_in_research = true`. Nếu sau đó học viên được cấp lại đồng ý, dòng ghi muộn này có thể lọt vào tập xuất nghiên cứu.

---

## 3. Scope (Phạm vi)

> **Lưu ý cho riêng bước hiện tại (`BE-P0-01A`):** Chỉ tạo duy nhất tài liệu đặc tả & kế hoạch này (`docs/plans/2026-11-27-be-p0-01-codex-recovery.md`). Các file dưới đây là phạm vi được phép tạo/sửa **sau khi hoàn tất `BE-P0-02` và có Owner Approval bước sang `BE-P0-01B` / `BE-P0-01C`**.

- **Migrations & Kiểm thử CSDL (`supabase/`):**
  - Tạo mới `supabase/migrations/20261126000300_gioi-han-quyen-ghi.sql` (Batch 1).
  - Tạo mới `supabase/migrations/20261126000400_khoa-buoi-khi-ghi-ket-qua.sql` (Batch 2).
  - Tạo mới `supabase/migrations/20261126000500_dong-bo-giao-dich-consent.sql` (Batch 3).
  - Cập nhật `supabase/tests/01_lop-hoc.test.sql` và `supabase/tests/02_rpc-giang-vien.test.sql` (bổ sung kiểm thử pgTAP cho quyền bảng/cột và RPC mới).
  - Tạo mới `supabase/tests/station_transaction_checks.py` (kiểm thử tranh chấp khóa 2 kết nối Postgres với `pg_blocking_pids` cho cả Đ2A và `--test-consent` / `--audit-consent` của Đ2B).
- **Edge Function `station` (`supabase/functions/station/`):**
  - Tạo mới `supabase/functions/station/result-schema.ts` (Batch 1).
  - Chỉnh sửa `supabase/functions/station/handlers.ts` (Batch 1 → Batch 2 → Batch 3).
- **Web Giảng viên (`web/instructor/`):**
  - Chỉnh sửa `web/instructor/js/api-supabase.js` (bỏ `status` khi tạo lịch ở dòng `971-976` trong Batch 1; chuyển `markConsentSubmitted` ở dòng `1362-1388` sang RPC D8 trong Batch 3).
  - Chỉnh sửa `web/instructor/test/be-api-supabase.test.mjs` (cập nhật & bổ sung test tương ứng).
- **App Học viên PWA (`web/app/`):**
  - Chỉnh sửa `web/app/js/core/storage.js` (dòng `223`: trả đúng kết quả ghi bền thực tế).
  - Chỉnh sửa `web/app/js/screens/goi6/station-remote.js` (lọc và gửi theo `sessionId`, Web Locks + fallback trong phiên, trả trạng thái ghi bền).
  - Chỉnh sửa `web/app/js/screens/goi6/station-api.js` (cố định `sessionId` & học viên của lượt, truyền `sessionId` khi gửi/flush/đếm hàng đợi, trả trạng thái lưu cho C4).
  - Chỉnh sửa `web/app/js/screens/goi6/c4-luot-tap.js` (cảnh báo `"Chưa lưu được kết quả."` + nút `"Thử lại"` khi chưa lưu bền được kết quả) và CSS/fixture liên quan trong `web/app/js/fixtures/goi6.js` hoặc `web/app/css/` nếu cần cho khối cảnh báo C4.
  - Chỉnh sửa `web/app/precache.json` thông qua chạy `node web/app/tools/precache.mjs`.
  - Chỉnh sửa `web/app/test/app-shell.test.mjs`, `web/app/test/be-station-remote.test.mjs`, `web/app/test/goi6-station-mode.test.mjs`, `web/app/test/be-station-function.test.mjs`.
- **Tài liệu đồng bộ tại `BE-P0-01C`:** Các tài liệu trong Doc Maintenance Matrix (xem Phần II, mục 4).

---

## 4. Non-goals (Ngoài phạm vi)

- **Tuyệt đối không tự chốt hoặc thay đổi chính sách `POL-01`:** Giữ nguyên baseline kỹ thuật hiện hành của `withdraw_consent` ([`20261126000200_rpc-giang-vien.sql`](../../supabase/migrations/20261126000200_rpc-giang-vien.sql#L430-L432) xóa các dòng `turn_results` có `include_in_research = true`). Không tự ý tách bảng luyện tập/nghiên cứu, không tự đổi sang xóa mềm/hạ cờ, không tự thêm bảng tombstone lưu dấu UUID đã xóa và không tự suy diễn quy tắc hiệu lực hồi tố khi cấp lại đồng ý.
- **Không sửa vùng cấm:** Không đụng chạm `web/vision/*`; không đọc/dùng/đóng gói `kill_test_1/clips*`, `clips_raw`, `clips_timed`.
- **Không gộp các hạng mục Backlog P1 / Investigation khác vào P0:**
  - Không thiết kế quy trình đối soát hàng đợi cho buổi đã đóng hay cơ chế quarantine lỗi 4xx chặn đầu hàng đợi (`BE-P1-01`, `INV-08`, `INV-09`).
  - Không làm thao tác đổi học viên phía server sau khi lượt đã đồng bộ (`BE-P1-02`).
  - Không gộp tạo lớp nguyên tử (`BE-P1-03A`), không viết lại truy vấn N+1 của `GET /station/roster` (`BE-P1-03B`), không sửa phân trang xuất CSV `> 1000` dòng (`BE-P1-03C`).
  - Không tự sửa các giả thuyết chưa điều tra `INV-01`..`INV-05` ngoài phạm vi 3 migration `000300`, `000400`, `000500`.
- **Không tạo file rác ở gốc repo:** Không tạo `BACKEND_D2A_CHECKPOINT.md`, `BACKEND_D2B_MINI_CHECKPOINT.md`, `BACKEND_D2B_CHECKPOINT.md` ở thư mục gốc như báo cáo Cloud cũ; mọi báo cáo review/checkpoint tuân thủ cấu trúc `docs/` của `AGENT_WORKFLOW.md`.
- **Không triển khai môi trường ngoài local:** Không cấu hình hay deploy Staging/Production/HTTPS (`OPS-01`..`OPS-04`).

---

## 5. Expected behavior (Hành vi kỳ vọng)

### 5.1 Batch 1 — Đ1 Hardening

1. **Quyền bảng & cột trên PostgreSQL (`20261126000300_gioi-han-quyen-ghi.sql`):**
   - `PUBLIC`, `anon`, `authenticated` có `has_table_privilege(..., 'TRUNCATE' | 'REFERENCES' | 'TRIGGER') = false` trên toàn bộ 8 bảng `public` (`orgs`, `instructors`, `classes`, `students`, `class_sessions`, `stations`, `turn_results`, `consents`).
   - Trên `public.class_sessions`: `authenticated` chỉ còn quyền `SELECT` mức bảng và `INSERT (class_id, kind, scheduled_on)` mức cột (thu hồi `UPDATE`, `DELETE` và quyền `INSERT` trên các cột `id`, `status`, `started_at`, `ended_at`, `qr_token_hash`, `qr_expires_at`). Policy `class_sessions_all_own` được tách thành `class_sessions_select_own` (`FOR SELECT`) và `class_sessions_insert_own` (`FOR INSERT` kiểm tra lớp thuộc `instructor_id = auth.uid()`, `status = 'chua-bat-dau'` và các cột thời gian/QR đều `IS NULL`).
   - Khi `api-supabase.js` tạo lớp mới, yêu cầu chèn `class_sessions` chỉ gửi `{ class_id, kind, scheduled_on }`; PostgreSQL tự điền `id = gen_random_uuid()` và `status = 'chua-bat-dau'`. Mọi nỗ lực từ `authenticated` gửi kèm `status = 'dang-dien-ra'` hoặc `qr_token_hash` trực tiếp qua PostgREST đều bị từ chối với lỗi phân quyền (`42501`).

2. **Xác thực sâu & đối chiếu danh tính tại `POST /station/results` (`result-schema.ts` + `handlers.ts`):**
   - **Giới hạn kích thước luồng đọc:** Kiểm tra `Content-Length > 65536` trả ngay `413 { error: "payload_too_large" }` và đọc stream thân HTTP có trần cắt ngay khi tổng byte vượt `65536` bytes (`413`), không đệm toàn bộ thân lớn vào RAM khi thiếu `Content-Length`. Giữ kiểm tra kích thước `payload` JSON sau khi tách cột top-level `<= 65536` bytes và `CHECK (octet_length(payload::text) <= 65536)` ở DB (`SQLSTATE 23514` → `413`).
   - **Kiểm tra envelope & `sessionId`:**
     - Envelope JSON chỉ chấp nhận các trường hợp lệ: `sessionId` (bắt buộc, UUID), `studentId` (bắt buộc, UUID), `result` (bắt buộc, object `SessionResult`), và tối đa cho phép trường cũ `isTest` kiểu `boolean` (nếu có mặt thì **bỏ qua hoàn toàn giá trị client gửi** để tương thích mềm hoặc từ chối nếu sai kiểu; client mới không gửi `isTest`); mọi trường lạ khác ở envelope trả `400`.
     - Thiếu `sessionId` hoặc `sessionId` không phải UUID trả `400 { error: "invalid_session_id" }` (hoặc mã `400` theo schema); nếu `sessionId` là UUID hợp lệ nhưng khác `session.id` của `stationToken` đang mở → trả **`409 { error: "session_mismatch" }`**.
   - **Kiểm tra cấu trúc sâu `SessionResult` (`result-schema.ts`):**
     - Kiểm tra whitelist khóa ở **mọi cấp object** (`SessionResult`, `steps[]`, `metrics`, `dangerErrors[]`, `timeline[]`, `fps`, `recommendedSkill`); xuất hiện bất kỳ khóa lạ nào (ví dụ `snapshotImage` nhỏ `< 64 KiB`) trả `400 { error: "invalid_result" }` (trừ các mã chuyên biệt đã có trong hợp đồng Đ1 như `invalid_result_id`, `invalid_outcome`).
     - Ràng buộc kiểu & miền giá trị: `id` (UUID), `module ∈ {"cpr", "cam-mau"}`, `variant ∈ {"nguoi-lon", "tre-em", "duoi-nuoc", "mac-dinh", null}`, `level ∈ {1, 2, 3}`, `timestamp` (chuỗi ISO-8601 hợp lệ `<= 64` ký tự), `durationSec` (số hữu hạn `>= 0`), `outcome ∈ {"pass", "fail", "interrupted"}`, `score` (`null` hoặc số hữu hạn `0..100`), `metrics.depth === "chưa đo"`, các chỉ số số trong `metrics`/`fps`/`atSec`/`handsOffCount` là số hữu hạn hợp lệ, và toàn bộ các chuỗi nhãn ngắn (`skillId`, `prop`, `interruptionReason`, `comparisonText`, `label`, `shortLabel`, `detail`, `code`, `chipLabel`) giới hạn tối đa **`256` ký tự**.
   - **Nguồn sự thật `is_test`:** Máy chủ luôn tự tính `is_test = (session.kind !== "tap")` từ dòng `class_sessions` trong DB.
   - **Đối chiếu trùng UUID (`result.id`) ở cả hai nhánh:** Một UUID đã tồn tại trong `turn_results` chỉ được coi là gửi trùng hợp lệ (`200 { id, duplicate: true, includeInResearch }`) khi **đồng thời** `existing.class_session_id === session.id` **và** `existing.student_id === studentId` (lấy `includeInResearch` thực tế từ DB và cập nhật `stations.last_seen_at`, `current_student_id = null`). Nếu khác buổi **hoặc** khác học viên — dù phát hiện ở bước đọc trước hay sau khi bắt `SQLSTATE 23505` — đều trả **`409 { error: "result_id_conflict" }`**.

3. **Hàng đợi offline theo `sessionId`, Web Locks, lưu bền trung thực & cảnh báo C4:**
   - Ngay khi vào lượt tập/kiểm tra ở màn C4, ứng dụng chụp cố định ngữ cảnh lượt (`sessionId`, `classId`, `learner`, `resultId` UUID) để dùng nhất quán cho lần gửi đầu cũng như mọi lần bấm `"Thử lại"` hay đồng bộ nền.
   - Mỗi phần tử trong `station_pending_queue_v1` lưu tường minh `sessionId` (UUID buổi gốc) và `studentId`; yêu cầu `POST /station/results` gửi `{ sessionId, studentId, result }`.
   - `flushQueue` chỉ gửi các mục có `Boolean(item.sessionId) && item.sessionId === activeSessionId`. Các mục thuộc buổi khác (`item.sessionId !== activeSessionId`) hoặc dữ liệu cũ thiếu `sessionId` được giữ nguyên trên thiết bị (không gửi sang buổi mới, không xóa).
   - Mọi thao tác đọc–sửa–ghi hàng đợi (`enqueueResult`, `flushQueue`, `updateQueuedStudent`) đi qua một bộ khóa tuần tự hóa: sử dụng `navigator.locks.request("aidright:station-queue", ...)` khi trình duyệt hỗ trợ Web Locks (đồng bộ cả giữa nhiều tab cùng origin) kết hợp hàng đợi promise nội bộ làm fallback khi môi trường không có `navigator.locks`.
   - `core/storage.js` (`set(key, value)` tại dòng `223`) đổi `return savedLocal || true;` thành `return savedLocal;`: vẫn cập nhật `memoryFallback` để không làm vỡ phiên tự tập Khu A/B, nhưng trả `false` trung thực nếu cả IndexedDB lẫn `localStorage` đều ghi thất bại.
   - Tại màn C4 (`c4-luot-tap.js`), khi kết thúc lượt mà kết quả chưa gửi được lên máy chủ **và** thao tác ghi bền vào hàng đợi cũng trả `false`, C4 không chuyển sang C5/C5t mà hiển thị thông báo kỹ thuật `"Chưa lưu được kết quả."` cùng nút `"Thử lại"` (vùng chạm `>= 44×44` px, đủ nhãn trình đọc màn hình). Khi bấm `"Thử lại"` lưu bền hoặc gửi thành công (vẫn giữ nguyên UUID gốc), ứng dụng mới chuyển sang C5/C5t.

### 5.2 Batch 2 — Đ2A (Atomic Result Recording)

1. **RPC nguyên tử `public.record_station_result` (`20261126000400_khoa-buoi-khi-ghi-ket-qua.sql`):**
   - Khai báo `LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp`; toàn bộ bảng/hàm bên trong dùng tên đủ schema (`public.*`).
   - Phân quyền: `REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION ... TO service_role;`.
   - Trong một giao dịch PostgreSQL duy nhất, thực hiện tuần tự:
     1. Khóa dòng buổi học: `SELECT cs.id, cs.class_id, cs.kind, cs.status INTO ... FROM public.class_sessions cs WHERE cs.id = p_session_id FOR SHARE;`. Nếu không tìm thấy hoặc `status <> 'dang-dien-ra'` → ném ngoại lệ mã nghiệp vụ `station_closed`.
     2. Khóa dòng học viên thuộc lớp: `SELECT s.id INTO ... FROM public.students s WHERE s.id = p_student_id AND s.class_id = v_class_id FOR SHARE;` (xung đột với `FOR UPDATE` của `withdraw_consent` / `resolve_temp_student`). Nếu không tìm thấy → ném `student_not_found`.
     3. Khóa dòng trạm thuộc buổi: `SELECT st.id, st.closed_at INTO ... FROM public.stations st WHERE st.id = p_station_id AND st.class_session_id = p_session_id FOR NO KEY UPDATE;` (dùng `FOR NO KEY UPDATE` thay vì `FOR SHARE` để cập nhật `stations` ngay trong cùng giao dịch mà không bao giờ gây lock-upgrade deadlock `40P01` khi hai request cùng trạm chạy song song). Nếu không tìm thấy hoặc `closed_at IS NOT NULL` → ném `station_closed`.
     4. Suy dẫn `v_is_test := (v_session_kind <> 'tap')`.
     5. Chèn vào `public.turn_results` với `ON CONFLICT (id) DO NOTHING`. Nếu chèn mới thành công (`FOUND`), cập nhật `public.stations SET last_seen_at = now(), current_student_id = null WHERE id = p_station_id` và trả `{ id, duplicate: false, include_in_research }`. Nếu trùng khóa chính (`NOT FOUND`), đọc dòng `turn_results` theo `p_result_id`: nếu khớp cả `class_session_id = p_session_id` và `student_id = p_student_id` thì cập nhật `stations` và trả `{ id, duplicate: true, include_in_research: existing.include_in_research }`; ngược lại ném `result_id_conflict` (`SQLSTATE '23505'`).
2. **Hành vi khi tranh chấp với `end_class_session`:**
   - Nếu `end_class_session` giữ `FOR UPDATE` trên `class_sessions` trước: `record_station_result` chờ khóa `FOR SHARE`, sau khi đóng buổi commit thì thấy `status = 'da-xong'`, ném `station_closed` → Edge trả `401 { error: "station_closed" }`, `0` dòng mới trong `turn_results`, app đưa lượt vào hàng đợi offline với nguyên UUID và `sessionId`.
   - Nếu `record_station_result` giữ `FOR SHARE` trước: `end_class_session` chờ tới khi lượt kết quả commit xong (`1` dòng trong DB, trả `201`), sau đó mới đóng buổi thành `da-xong`.

### 5.3 Batch 3 — Đ2B (Consent Transaction Locking & Concurrency Checks)

1. **Tính `include_in_research` bên trong giao dịch `record_station_result` (`20261126000500_dong-bo-giao-dich-consent.sql`):**
   - Xóa hàm `record_station_result` chữ ký cũ (có `p_include_in_research`) và tạo lại chữ ký mới **không nhận cờ consent từ Edge**.
   - Giữ nguyên thứ tự khóa `class_sessions (FOR SHARE) → students (FOR SHARE / FOR UPDATE) → stations (FOR NO KEY UPDATE)`.
   - Ngay **sau khi** câu lệnh khóa dòng `students` hoàn tất, thực hiện một **câu lệnh `SELECT` riêng biệt** tại mức cô lập `READ COMMITTED` để đọc `public.classes` (`kind`, `under18`) và `public.consents` (hoặc gọi `public.has_research_consent(p_student_id)` trong câu lệnh mới sau khi đã giữ khóa `students`), tính `v_include_in_research := (v_class_kind <> 'thuong') AND v_has_consent`, chèn vào `turn_results` và trả cờ này về cho Edge Function.
   - Khi `withdraw_consent` giữ `FOR UPDATE` trên `students` trước: `record_station_result` chờ khóa; sau khi `withdraw_consent` commit (`withdrawn_at = now()`), câu lệnh đọc consent riêng của `record_station_result` lấy snapshot mới tại `READ COMMITTED`, thấy đã rút đồng ý và ghi `include_in_research = false`.
   - Khi `record_station_result` giữ khóa trên `students` trước: lượt mới commit với `include_in_research = true`; ngay sau đó `withdraw_consent` nhận khóa `FOR UPDATE`, ghi `withdrawn_at = now()` và xóa dòng `include_in_research = true` theo đúng baseline hiện hành. Ở cả hai thứ tự, `export_research_rows` sau khi rút đều trả `0` dòng cho học viên đó.

2. **RPC ghi phiếu đồng ý D8 có khóa & thu hồi ghi trực tiếp `consents`:**
   - Tạo RPC cho màn D8 (Kịch bản A giữ nguyên tên hàm trong patch Codex Cloud; Kịch bản B dùng tên chuẩn `public.submit_consent(p_class_id uuid, p_student_id uuid, p_submitted_on date)`):
     - Khai báo `LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp`, mọi bảng/hàm schema-qualified (`public.students`, `public.classes`, `public.consents`, `auth.uid()`).
     - Kiểm tra `auth.uid() IS NOT NULL` và khóa `SELECT c.under18 INTO v_under18 FROM public.students s JOIN public.classes c ON c.id = s.class_id WHERE s.id = p_student_id AND s.class_id = p_class_id AND c.instructor_id = auth.uid() FOR UPDATE OF s;` — không khớp ném `not_owner` (`SQLSTATE '42501'`); ngày `p_submitted_on IS NULL` ném `invalid_consent_date` (`SQLSTATE '22023'`).
     - Upsert vào `public.consents`: đặt `withdrawn_at = null`; nếu `v_under18 = true` thì ghi `school_on = p_submitted_on, parent_on = p_submitted_on, adult_on = null`; nếu `v_under18 = false` thì ghi `adult_on = p_submitted_on, school_on = null, parent_on = null`. **Không** cập nhật ngược `turn_results.include_in_research` của các lượt lịch sử đã mang `false`.
     - Quyền thực thi: `REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon; GRANT EXECUTE ON FUNCTION ... TO authenticated, service_role;`.
   - Thu hồi `INSERT, UPDATE, DELETE, TRUNCATE` trên `public.consents` khỏi `anon` và `authenticated`; thay policy `consents_all_own` bằng `consents_select_own` (`FOR SELECT TO authenticated`).
   - Cập nhật `web/instructor/js/api-supabase.js:1362-1388` (`markConsentSubmitted`) gọi RPC mới thay cho `.from("consents").upsert(...)`.

---

## 6. Acceptance criteria (Tiêu chí nghiệm thu)

- [ ] **AC-01 (Quyền bảng & cột — Batch 1):** pgTAP xác nhận `PUBLIC`, `anon`, `authenticated` không có quyền `TRUNCATE`, `REFERENCES`, `TRIGGER` trên cả 8 bảng; `authenticated` chèn được `class_sessions(class_id, kind, scheduled_on)` của lớp mình (nhận default `status = 'chua-bat-dau'`) nhưng bị từ chối (`42501`) nếu chèn kèm `status`/`qr_token_hash` hoặc gọi `UPDATE`/`DELETE` trực tiếp trên `class_sessions`.
- [ ] **AC-02 (Schema & danh tính kết quả — Batch 1):** `POST /station/results` trả `413` khi vượt `64 KiB` (kể cả stream thiếu `Content-Length`), `400` khi có trường lạ ở bất kỳ cấp nào hoặc chuỗi nhãn `> 256` ký tự, `409 session_mismatch` khi sai `sessionId`, `409 result_id_conflict` khi trùng UUID nhưng khác buổi hoặc khác học viên (cả tuần tự và đồng thời), và luôn gán `is_test` theo `class_sessions.kind` trong DB.
- [ ] **AC-03 (Offline queue `sessionId`, Web Locks, Storage & C4 — Batch 1):** Lượt mất mạng lưu kèm `sessionId`; mở lại đúng buổi đồng bộ thành công, mở buổi khác cùng lớp giữ nguyên lượt cũ và mục thiếu `sessionId` trong hàng đợi (0 dòng ghi nhầm sang buổi mới); `storage.set()` trả `false` khi cả IDB và `localStorage` lỗi; C4 hiện đúng `"Chưa lưu được kết quả."` + nút `"Thử lại"` giữ nguyên UUID; `web/app/precache.json` khớp `node web/app/tools/precache.mjs`.
- [ ] **AC-04 (Khóa đóng buổi nguyên tử — Batch 2):** `anon` và `authenticated` không có quyền `EXECUTE` trên `record_station_result` (chỉ `service_role` gọi được); ca đóng buổi xen giữa xác thực và ghi trả `401 station_closed` với `0` dòng mới; 2 yêu cầu đồng thời cùng UUID nhận đúng `1× 201` và `1× 200`, đúng `1` dòng trong DB, không phát sinh deadlock `40P01`.
- [ ] **AC-05 (Đồng bộ giao dịch consent & D8 RPC — Batch 3):** `authenticated` không thể `INSERT`/`UPDATE`/`DELETE` trực tiếp bảng `consents`; `markConsentSubmitted` hoạt động qua RPC D8 (cả người lớn và dưới 18 tuổi, từ chối `42501 not_owner` với giảng viên khác lớp, không bật lại cờ lượt cũ); `withdraw_consent` giữ nguyên hành vi baseline xóa dòng `include_in_research = true` (không tự đổi `POL-01`).
- [ ] **AC-06 (Kiểm chứng đầy đủ & Đồng bộ tài liệu — `BE-P0-01C`):** Toàn bộ bộ kiểm thử bắt buộc chạy thực tế đạt `PASS` (`0` test bắt buộc ở trạng thái `SKIPPED`/`NOT RUN`): `npm test`, `npm run test:app` (kể cả `be-station-function.test.mjs` live), `npm run test:instructor`, `npx supabase@3.4.0 test db`, và `station_transaction_checks.py` (cả mặc định Đ2A và `--test-consent` Đ2B xác nhận chờ khóa thực sự qua `pg_blocking_pids`); hoàn tất Independent Code Review và cập nhật đủ Doc Maintenance Matrix.

---

## 7. Constraints (Ràng buộc)

- **Bảo mật & Quyền riêng tư (`SECURITY.md`):**
  - Zero media egress (kiến trúc client không chụp/gửi ảnh hay video) kết hợp phòng vệ kích thước `<= 65536` bytes và schema validation chặt từng trường.
  - Lớp `under18 = true`: `students.display_name` luôn `NULL`, chỉ hiển thị/xuất mã số (`code`).
  - Mọi hàm mới tuân thủ mô hình bảo mật PostgreSQL 17 (`SECURITY.md` mục 1.4): đặt tường minh `SET search_path = public, pg_temp` (đưa `pg_temp` xuống cuối để chặn temp-table/type shadowing) kết hợp schema qualification đầy đủ (`public.*`, `pg_catalog.*`); chỉ dùng `SECURITY DEFINER` khi thật sự cần cho RPC giảng viên D8 (kèm kiểm tra `not_owner` đầu hàm), còn `record_station_result` bắt buộc là `SECURITY INVOKER` chỉ cấp cho `service_role`.
  - Tuyệt đối không ghi log hoặc commit `SERVICE_ROLE_KEY`, `qrToken`, `stationToken`, mật khẩu.
- **Lưu trữ cục bộ & Tương thích PWA:** Giữ nguyên các định danh `first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1` và khóa hàng đợi `station_pending_queue_v1`; mọi thay đổi trong `web/app/` bắt buộc chạy lại `node web/app/tools/precache.mjs`.
- **UI/UX & Trợ năng Đ1 (`AGENTS.md` mục 3):** Không thêm màu tím, emoji hay thành phần Đ2; nút `"Thử lại"` trên cảnh báo lỗi lưu ở C4 đảm bảo vùng chạm tối thiểu `44×44` px, độ tương phản chữ `>= 4.5:1` và có nhãn cho trình đọc màn hình; câu chữ cảnh báo kỹ thuật phải được Owner duyệt và ghi nhận rõ trong hồ sơ câu chữ.
- **GitHub Protection & An toàn môi trường (`AGENTS.md` mục 7, `TESTING.md` mục 1):** Không commit thẳng lên `main`; không chạy lệnh Git thay đổi nhánh/lịch sử, không chạy `db reset` và không cài thêm dependency/package mới khi chưa có phê duyệt tường minh của Owner; chỉ chạy kiểm thử trên Supabase local (`http://127.0.0.1:54321`, `project_id = "aidright-dev"`).

---

## 8. Verification strategy (Chiến lược kiểm chứng)

- **Nguyên tắc Test-First bắt buộc:** Ở mỗi Batch 1, 2, 3 (dù theo Kịch bản A hay B), các ca kiểm thử mới cho lỗ hổng/hợp đồng của batch đó phải được chạy đối chiếu trên code trước bản sửa (hoặc tách xác nhận tái hiện lỗi `FAIL`) rồi mới xác nhận `PASS` sau khi áp dụng migration/code của batch.
- **Danh mục lệnh kiểm thử bắt buộc (`TESTING.md`):**
  1. **Mức 1–2 (Node unit/mock — CWD `d:\project\First_AIde\web`):**
     - `npm test` (Vision signal regression — xác nhận không bị ảnh hưởng).
     - `npm run test:app` (App shell, precache manifest, storage bền vững, offline queue `sessionId` + Web Locks, C4 retry).
     - `npm run test:instructor` (API giảng viên: tạo lịch không gửi `status`, D8 gọi RPC consent).
  2. **PWA Precache (CWD `d:\project\First_AIde`):**
     - `node web/app/tools/precache.mjs` (xác nhận `git diff` trên `web/app/precache.json` khớp 100% file runtime).
  3. **Mức 3 — CSDL pgTAP, Edge Live & Concurrency 2 kết nối (CWD `d:\project\First_AIde`, cần Docker Desktop + Supabase local đang chạy):**
     - Áp dụng migration local (`npx supabase@3.4.0 migration up --local` hoặc `npx supabase@3.4.0 db reset` chỉ sau khi Owner duyệt trên DB local thử nghiệm).
     - `npx supabase@3.4.0 test db` (`01_lop-hoc.test.sql` + `02_rpc-giang-vien.test.sql`).
     - Phục vụ Edge Function `npx supabase@3.4.0 functions serve station` và chạy:
       `$env:SUPABASE_LOCAL_URL = "http://127.0.0.1:54321"; node --test web/app/test/be-station-function.test.mjs` (bắt buộc chạy thật, không được `SKIPPED`).
     - Chạy kiểm thử tranh chấp khóa 2 kết nối Postgres:
       - `python supabase/tests/station_transaction_checks.py` (2 ca khóa đóng buổi Đ2A + kiểm tra quyền RPC).
       - `python supabase/tests/station_transaction_checks.py --test-consent` (và bí danh `--audit-consent`: 2 thứ tự khóa ghi/rút consent + cấp lại đồng ý dưới 18 + từ chối giảng viên khác lớp).
       - *Lưu ý kỹ thuật cho Python trên Windows:* Kiểm tra trước xem môi trường Python local đã có driver PostgreSQL (`psycopg` / `psycopg2`) chưa; nếu chưa có, ưu tiên viết bộ kết nối mỏng dùng thư viện chuẩn Python 3 (wire protocol v3 tới `127.0.0.1:54322` hoặc pipe `psql` qua container local) để **không tự cài thêm pip package** khi chưa xin phép Owner.
- **Giới hạn môi trường ghi nhận trung thực:** Kiểm thử thiết bị di động thật qua HTTPS (Mức 4 — `QA-01`), Staging (`OPS-01`) và AI Evaluation (`AI-01`) nằm ngoài phạm vi `Local Verified` của task này và phải được ghi rõ là `NOT RUN (ngoài phạm vi BE-P0-01)`.

---

## 9. Required owner decisions (Quyết định cần Owner phê duyệt trước `BE-P0-01B`)

- [ ] **Quyết định 1 — Chọn kịch bản thực thi `BE-P0-01B` (Kịch bản A vs Kịch bản B):**
  - *Lựa chọn A:* Owner xuất và cung cấp diff/patch của 4 đợt từ môi trường Codex Cloud → Agent nhập tuần tự từng batch, kiểm định chéo với đặc tả này (bổ sung `pg_temp` nếu thiếu, loại bỏ file checkpoint rác ở gốc repo) và chạy đủ bộ test.
  - *Lựa chọn B (Khuyến nghị nếu không tiện trích xuất workspace Cloud cũ):* Tái triển khai TDD sạch tuần tự Batch 1 → Batch 2 → Batch 3 trực tiếp từ đặc tả & kế hoạch này.
- [ ] **Quyết định 2 — Phê duyệt cổng môi trường local (`BE-P0-02` → `BE-P0-01B`):**
  - Cho phép bật Docker Desktop, chạy hoàn tất phần kiểm chứng runtime của `BE-P0-02` (`supabase start`, `test db`, truy vấn quyền hiệu lực `has_table_privilege`, Edge live), và cho phép dùng `npx supabase@3.4.0 db reset` trên DB local thử nghiệm (`project_id = "aidright-dev"`, `127.0.0.1:54321`) khi kiểm chứng chuỗi migration mới `000300` → `000400` → `000500`.
- [ ] **Quyết định 3 — Duyệt tạm câu chữ kỹ thuật khi lỗi lưu bền ở màn C4:**
  - Phê duyệt sử dụng thông báo kỹ thuật `"Chưa lưu được kết quả."` và nhãn nút `"Thử lại"` tại `c4-luot-tap.js` khi cả gửi mạng lẫn lưu bền cục bộ đều thất bại (đồng thời ghi nhận vào danh mục câu chữ kỹ thuật chờ đối chiếu thiết kế ở `SPEC-01`).
- [ ] **Quyết định 4 — Phê duyệt nhánh làm việc Git cho `BE-P0-01B`:**
  - Theo quy tắc GitHub Protection (`AGENTS.md` mục 7), xác nhận cho phép tạo nhánh làm việc riêng (đề xuất: `be/p0-01-codex-recovery` tách từ `main @ 668b7ce`, bảo toàn nguyên trạng uncommitted docs WIP nếu chưa commit) hoặc thực hiện trực tiếp trên working tree hiện tại trước khi commit theo đợt.
- *(Lưu ý: Các câu hỏi chính sách nghiệp vụ của `POL-01` — giữ hay xóa bản ghi luyện tập khi rút đồng ý, hiệu lực hồi tố khi cấp lại đồng ý, xử lý retry UUID đã xóa — thuộc thẩm quyền PO / Nhóm nghiên cứu trước mốc `Pilot-ready` và **không chặn** `BE-P0-01B` vì batch này giữ nguyên baseline kỹ thuật hiện hành).*

---

# Phần II — Kế hoạch Triển khai (`IMPLEMENTATION_PLAN` — Bước 4 `Plan`)

## 1. Hai kịch bản thực thi tại `BE-P0-01B`

| Tiêu chí | Kịch bản A: Nhập & Kiểm định Patch Codex Cloud | Kịch bản B: Tái triển khai TDD sạch từ Spec/Plan |
|---|---|---|
| **Điều kiện kích hoạt** | Owner cung cấp file `.patch`/diff hoặc bản sao file từ checkout Codex Cloud. | Không còn truy cập checkout Codex Cloud hoặc Owner chọn viết mới sạch sẽ. |
| **Cách xử lý tên hàm RPC D8 (`000500`)** | Giữ nguyên tên hàm và tên tham số trong patch Cloud để khớp 100% với test đi kèm. | Dùng chữ ký chuẩn hóa `public.submit_consent(p_class_id uuid, p_student_id uuid, p_submitted_on date)`. |
| **Quy trình kiểm soát chất lượng** | **Không áp mù toàn cục:** tách patch theo đúng 3 Batch; loại bỏ các file `BACKEND_D2*_CHECKPOINT.md` ở gốc repo; rà soát từng dòng SQL/TS/JS đối chiếu `SECURITY.md` mục 1.4 (bổ sung `, pg_temp` vào `search_path`, kiểm tra khóa `stations` tránh `40P01`, kiểm tra nhánh `23505`); chạy test xác minh từng batch. | Viết test trước cho từng batch → chạy xác nhận `FAIL` trên trạng thái trước batch → viết migration/RPC/Edge/client tối thiểu → chạy xác nhận `PASS` rồi mới chuyển sang batch kế tiếp. |

---

## 2. Phạm vi file & Quyền sở hữu (`BE-P0-01B` & `BE-P0-01C`)

| Đợt | Thao tác | Đường dẫn file | Mục đích & Quyền sở hữu |
|---|---|---|---|
| **Batch 1 (Đ1 Hardening)** | Tạo mới | `supabase/migrations/20261126000300_gioi-han-quyen-ghi.sql` | Thu hồi `TRUNCATE`/`REFERENCES`/`TRIGGER` trên 8 bảng; khóa cột `INSERT` trên `class_sessions` |
| **Batch 1 (Đ1 Hardening)** | Tạo mới | `supabase/functions/station/result-schema.ts` | Kiểm tra cấu trúc sâu, whitelist khóa và giới hạn chuỗi `<= 256` cho `SessionResult` & envelope |
| **Batch 1 (Đ1 Hardening)** | Chỉnh sửa | `supabase/functions/station/handlers.ts` | Đọc stream trần 64 KiB, kiểm tra `sessionId` (`409 session_mismatch`), suy `is_test` từ DB, đối chiếu buổi + học viên cả ở nhánh `23505` |
| **Batch 1 (Đ1 Hardening)** | Chỉnh sửa | `web/instructor/js/api-supabase.js` | Bỏ `status: "chua-bat-dau"` khi tạo lịch ở dòng `971-976` |
| **Batch 1 (Đ1 Hardening)** | Chỉnh sửa | `web/app/js/core/storage.js` | Sửa dòng `223` (`return savedLocal;`) chỉ trả `true` khi ghi bền thành công |
| **Batch 1 (Đ1 Hardening)** | Chỉnh sửa | `web/app/js/screens/goi6/station-remote.js` | Lưu & lọc hàng đợi theo `sessionId`, khóa tuần tự Web Locks + fallback, báo lỗi ghi bền |
| **Batch 1 (Đ1 Hardening)** | Chỉnh sửa | `web/app/js/screens/goi6/station-api.js` | Chụp cố định `sessionId` + học viên + UUID cho lượt C4, nối `sessionId` vào `station-remote` |
| **Batch 1 (Đ1 Hardening)** | Chỉnh sửa | `web/app/js/screens/goi6/c4-luot-tap.js` *(+ `fixtures/goi6.js` / CSS Khu C nếu cần)* | Hiện thông báo `"Chưa lưu được kết quả."` và nút `"Thử lại"` khi lưu thất bại |
| **Batch 1 (Đ1 Hardening)** | Sinh lại | `web/app/precache.json` | Cập nhật qua `node web/app/tools/precache.mjs` |
| **Batch 1 (Đ1 Hardening)** | Chỉnh sửa | `supabase/tests/01_lop-hoc.test.sql`, `web/app/test/app-shell.test.mjs`, `web/app/test/be-station-remote.test.mjs`, `web/app/test/goi6-station-mode.test.mjs`, `web/app/test/be-station-function.test.mjs`, `web/instructor/test/be-api-supabase.test.mjs` | Bộ test-first cho quyền bảng/cột, schema, `sessionId`, storage và C4 |
| **Batch 2 (Đ2A)** | Tạo mới | `supabase/migrations/20261126000400_khoa-buoi-khi-ghi-ket-qua.sql` | Tạo RPC `record_station_result` (`SECURITY INVOKER`, `service_role` only, khóa `class_sessions FOR SHARE → students → stations`) |
| **Batch 2 (Đ2A)** | Chỉnh sửa | `supabase/functions/station/handlers.ts` | Gọi RPC `record_station_result` thay cho chuỗi `POST turn_results` + `PATCH stations` rời |
| **Batch 2 (Đ2A)** | Chỉnh sửa | `web/app/test/be-station-function.test.mjs`, `supabase/tests/02_rpc-giang-vien.test.sql` | Thêm ca đóng buổi xen giữa xác thực & ghi (`401 station_closed`), gửi đồng thời cùng UUID và kiểm tra quyền gọi RPC |
| **Batch 3 (Đ2B)** | Tạo mới | `supabase/migrations/20261126000500_dong-bo-giao-dich-consent.sql` | Chuyển tính `include_in_research` vào trong `record_station_result` (sau khóa `students`); thêm RPC D8 `SECURITY DEFINER`; thu hồi ghi trực tiếp `consents` |
| **Batch 3 (Đ2B)** | Chỉnh sửa | `supabase/functions/station/handlers.ts` | Bỏ lần đọc `has_research_consent` ngoài giao dịch; nhận `include_in_research` từ `record_station_result` |
| **Batch 3 (Đ2B)** | Chỉnh sửa | `web/instructor/js/api-supabase.js` | Chuyển `markConsentSubmitted` (`1362-1388`) sang gọi RPC D8 |
| **Batch 3 (Đ2B)** | Tạo mới | `supabase/tests/station_transaction_checks.py` | Kiểm thử tranh chấp khóa 2 kết nối Postgres + `pg_blocking_pids` (Đ2A mặc định + `--test-consent` / `--audit-consent` Đ2B) |
| **Batch 3 (Đ2B)** | Chỉnh sửa | `supabase/tests/01_lop-hoc.test.sql`, `supabase/tests/02_rpc-giang-vien.test.sql`, `web/instructor/test/be-api-supabase.test.mjs` | Kiểm thử thu hồi ghi trực tiếp `consents`, RPC D8 (`not_owner`, `under18`, không bật cờ lượt cũ) |
| **Doc Sync (`BE-P0-01C`)** | Chỉnh sửa | Các file trong mục 4 bên dưới | Đồng bộ trạng thái `REPORTED` → `IMPLEMENTED` / `VERIFIED` sau kiểm chứng |
| **Mọi đợt** | **CẤM SỬA** | `web/vision/**`, `kill_test_1/clips*`, `20261126000100_*.sql`, `20261126000110_*.sql`, `20261126000200_*.sql` | Bảo toàn hợp đồng Vision và không bao giờ sửa ngược migration lịch sử đã phát hành |

---

## 3. Các bước thực hiện tuần tự (Test-First qua 3 Batch)

### Cổng 0 — Điều kiện tiên quyết (Trước khi viết bất kỳ dòng code nào của `BE-P0-01B`)
1. - [ ] Hoàn tất phần runtime của **`BE-P0-02`** trên Docker local: xác nhận `npx supabase@3.4.0 test db` xanh (`39 + 63 = 102` assertions như đã xác minh tĩnh), ghi lại bảng quyền hiệu lực `has_table_privilege` tại `668b7ce`, chạy `be-station-function.test.mjs` baseline xanh.
2. - [ ] Nhận **Owner Approval** cho 4 quyết định ở Phần I mục 9.

### Batch 1 — Đ1 Hardening (`000300` + `result-schema.ts` + Offline Queue `sessionId` + Storage/C4)
1. - [ ] **Bước 1.1 — Test-first Batch 1:**
   - Thêm assertion pgTAP vào `01_lop-hoc.test.sql` (cập nhật `select plan(...)` tương ứng): kiểm tra `has_table_privilege` cho `TRUNCATE`/`REFERENCES`/`TRIGGER` = `false` trên 8 bảng; kiểm tra `authenticated` chèn `class_sessions(class_id, kind, scheduled_on)` thành công nhưng chèn kèm `status` hoặc `UPDATE` trực tiếp bị lỗi `42501`.
   - Thêm unit/integration tests vào `be-api-supabase.test.mjs` (payload tạo lịch không chứa `status`), `app-shell.test.mjs` (`storage.set` trả `false` khi cả IDB và `localStorage` hỏng), `be-station-remote.test.mjs` & `goi6-station-mode.test.mjs` (lọc theo `sessionId`, giữ mục buổi khác & mục thiếu `sessionId`, tuần tự hóa Web Locks + fallback, C4 hiện `"Chưa lưu được kết quả."` + `"Thử lại"` giữ nguyên UUID), và `be-station-function.test.mjs` (`409 session_mismatch`, `400` trường lạ/chuỗi `> 256`, `409 result_id_conflict` khi trùng UUID khác học viên, `is_test` lấy từ DB).
   - Chạy bộ test để xác nhận các test mới đều **`FAIL`** đúng kỳ vọng trên code baseline.
2. - [ ] **Bước 1.2 — Triển khai SQL & Edge Batch 1:**
   - Viết `supabase/migrations/20261126000300_gioi-han-quyen-ghi.sql`.
   - Viết `supabase/functions/station/result-schema.ts` và cập nhật `supabase/functions/station/handlers.ts` (đọc stream tối đa `64 KiB`, validate `sessionId` + schema sâu, suy `is_test` từ DB, sửa cả pre-check lẫn nhánh bắt `23505` truy vấn lại DB để đối chiếu `class_session_id` + `student_id` và cập nhật `stations`).
3. - [ ] **Bước 1.3 — Triển khai Client Web & PWA Batch 1:**
   - Sửa `web/instructor/js/api-supabase.js:971-976` bỏ `status`.
   - Sửa `web/app/js/core/storage.js:223`, `station-remote.js`, `station-api.js`, `c4-luot-tap.js`.
   - Chạy `node web/app/tools/precache.mjs` cập nhật `web/app/precache.json`.
4. - [ ] **Bước 1.4 — Xác minh Batch 1:** Áp dụng migration `000300`, chạy lại toàn bộ pgTAP, 3 bộ Node tests và `be-station-function.test.mjs` live → tất cả **`PASS`**.

### Batch 2 — Đ2A: Atomic Result Recording (`000400` + `record_station_result`)
1. - [ ] **Bước 2.1 — Test-first Batch 2:**
   - Bổ sung vào `be-station-function.test.mjs` ca đóng buổi xen giữa sau xác thực và trước lệnh ghi kết quả (mong đợi `401 station_closed`, `0` dòng mới trong `turn_results`, hàng đợi giữ nguyên UUID + `sessionId`) và ca gửi đồng thời 2 request cùng UUID (`1× 201` + `1× 200`, `1` dòng trong DB); bổ sung kiểm tra quyền `EXECUTE` trên `record_station_result` vào `02_rpc-giang-vien.test.sql`.
   - Chạy xác nhận ca mới **`FAIL`** (trả `201` thay vì `401` khi chưa có RPC khóa buổi).
2. - [ ] **Bước 2.2 — Triển khai SQL & Edge Batch 2:**
   - Viết `supabase/migrations/20261126000400_khoa-buoi-khi-ghi-ket-qua.sql` tạo `public.record_station_result` (`SECURITY INVOKER`, `SET search_path = public, pg_temp`, chỉ cấp `EXECUTE` cho `service_role`, khóa `class_sessions FOR SHARE → students FOR SHARE → stations FOR NO KEY UPDATE`).
   - Cập nhật `supabase/functions/station/handlers.ts` chuyển thao tác ghi sang `db.rpc("record_station_result", ...)` và ánh xạ mã lỗi chuẩn xác.
3. - [ ] **Bước 2.3 — Xác minh Batch 2:** Áp dụng migration `000400`, chạy pgTAP và `be-station-function.test.mjs` live → tất cả **`PASS`**.

### Batch 3 — Đ2B: Consent Transaction Locking, D8 RPC & Concurrency Suite (`000500` + `station_transaction_checks.py`)
1. - [ ] **Bước 3.1 — Test-first Batch 3:**
   - Viết `supabase/tests/station_transaction_checks.py` (gồm nhóm ca Đ2A mặc định và nhóm ca `--test-consent` / `--audit-consent` dùng 2 kết nối PostgreSQL + `pg_blocking_pids`); chạy `--test-consent` trên trạng thái Batch 2 để tái hiện và xác nhận **`FAIL`** ở ca `withdraw_consent` thắng khóa trước nhưng lượt chờ vẫn ghi `include_in_research = true`.
   - Cập nhật `be-api-supabase.test.mjs` (kỳ vọng `markConsentSubmitted` gọi RPC D8 thay vì upsert `consents`), bổ sung pgTAP kiểm tra `authenticated` bị từ chối ghi trực tiếp `consents` và kiểm tra RPC D8 (`not_owner`, `under18`, không đổi cờ lượt cũ).
2. - [ ] **Bước 3.2 — Triển khai SQL, Edge & Client Batch 3:**
   - Viết `supabase/migrations/20261126000500_dong-bo-giao-dich-consent.sql`: thay chữ ký `record_station_result` tự đọc consent bằng câu lệnh riêng sau khóa `students` tại `READ COMMITTED`; thêm RPC D8 (`SECURITY DEFINER`, `SET search_path = public, pg_temp`, kiểm tra `not_owner`, khóa `students FOR UPDATE`); thu hồi `INSERT, UPDATE, DELETE, TRUNCATE` trên `consents` khỏi `anon`, `authenticated` và đổi policy sang `consents_select_own`. **Giữ nguyên không chạm vào logic xóa dòng `include_in_research = true` của `withdraw_consent` (`POL-01`).**
   - Cập nhật `supabase/functions/station/handlers.ts` bỏ lời gọi `has_research_consent` rời, nhận `include_in_research` từ kết quả `record_station_result`.
   - Cập nhật `web/instructor/js/api-supabase.js:1362-1388` gọi RPC D8.
3. - [ ] **Bước 3.3 — Xác minh toàn diện (`BE-P0-01C`):**
   - Chạy kiểm chứng sạch từ đầu (nếu được Owner duyệt `db reset` trên local `aidright-dev`) qua toàn bộ chuỗi `000100` → `000110` → `000200` → `000300` → `000400` → `000500`.
   - Chạy đủ toàn bộ lệnh kiểm thử ở Phần I mục 8 (`npm test`, `npm run test:app` có `SUPABASE_LOCAL_URL`, `npm run test:instructor`, `precache.mjs`, `npx supabase@3.4.0 test db`, `station_transaction_checks.py` mặc định và `--test-consent`).
   - Thực hiện **Independent Code Review** (`CODE_REVIEW.md`) và đồng bộ **Doc Maintenance Matrix** (mục 5 bên dưới) trước khi trình Owner Acceptance.

---

## 4. Thiết kế Khóa Giao dịch PG 17, Tương thích Lockstep Release & Chiến lược Rollback

### 4.1 Ma trận Khóa Dòng (Row-Level Locks) trên PostgreSQL 17

Thứ tự lấy khóa chuẩn hóa bắt buộc xuyên suốt các RPC mới: **`public.class_sessions` → `public.students` → `public.stations`** (sau đó mới đọc/ghi `public.consents` hoặc `public.turn_results`):

| Thao tác / RPC | `class_sessions` | `students` | `stations` | Tương tác tranh chấp & Chống Deadlock |
|---|---|---|---|---|
| `record_station_result` (`000400`/`000500`) | **1.** `FOR SHARE` | **2.** `FOR SHARE` | **3.** `FOR NO KEY UPDATE` | Nhiều trạm khác nhau ghi song song trong cùng buổi không chặn nhau ở bước 1 (`FOR SHARE` tương thích `FOR SHARE`); cùng 1 trạm gửi trùng song song tuần tự hóa an toàn ở bước 3 mà không bị lỗi nâng cấp khóa (`40P01`). |
| `end_class_session` (`000200:138`) | **1.** `FOR UPDATE` | — | **2.** `UPDATE` (`FOR NO KEY UPDATE`) | Xung đột ngay tại bước 1 (`class_sessions`) với `FOR SHARE` của `record_station_result` trước khi chạm tới `stations` → **0 deadlock** giữa đóng buổi và ghi kết quả. |
| `withdraw_consent` (`000200:401`) | — | **1.** `FOR UPDATE` | — | Xung đột ngay trên dòng `students` với bước 2 của `record_station_result` và bước 1 của RPC D8. Lượt ghi chờ khóa xong sẽ chạy câu lệnh `SELECT` mới ở `READ COMMITTED` nên luôn nhìn thấy trạng thái `withdrawn_at` vừa commit. |
| RPC D8 `submit_consent` (`000500`) | — | **1.** `FOR UPDATE` | — | Tuần tự hóa hoàn toàn với `withdraw_consent`, `resolve_temp_student` và `record_station_result` trên cùng dòng `students` (kể cả khi học viên chưa có dòng trong `consents`). |
| `resolve_temp_student` (`000200:330`) | — | **1.** `FOR UPDATE` (`temp` → `target`) | **2.** `UPDATE` (`FOR NO KEY UPDATE`) | Tuân thủ đúng chiều `students → stations` cùng hướng với bước 2 → bước 3 của `record_station_result`. |

> **Giới hạn kỹ thuật ghi nhận trung thực (`SECURITY.md` mục 1.5):** Thứ tự khóa này triệt tiêu race condition và ngăn deadlock giữa các RPC nêu trên, nhưng **không tự động bao phủ** các giả thuyết ngoài phạm vi như mở trạm `POST /station/open` vs `end_class_session` (`INV-02`), sửa trực tiếp `classes.under18`/`classes.kind` (`INV-04`), hoặc xóa dây chuyền `ON DELETE CASCADE` (`INV-05`) — các mục này được giữ trong Investigation Register để điều tra riêng sau `BE-P0-01C`.

### 4.2 Yêu cầu Phát hành Đồng bộ (Lockstep Release)

Khi sau này đưa lên môi trường chia sẻ (Staging / Pilot tại `OPS-01`, `OPS-03`), cả 3 thành phần **PostgreSQL Migrations (`000300`–`000500`) + Edge Function `station` + Web Giảng viên & App PWA (`precache.json` mới)** bắt buộc phát hành **trong cùng một cửa sổ bảo trì (lockstep)** vì có 4 điểm gãy tương thích chéo phiên bản:
1. Web giảng viên cũ gửi `status: "chua-bat-dau"` khi tạo lớp sẽ bị migration `000300` từ chối (`42501`).
2. App PWA cũ gửi `POST /station/results` thiếu `sessionId` sẽ bị Edge Function mới từ chối (`400`); trước khi nâng cấp trạm phải đồng bộ hết hàng đợi của buổi đang mở và tải lại Service Worker mới trước khi mở buổi tiếp theo.
3. Edge Function bản Đ2A gọi `record_station_result` có tham số `p_include_in_research` sẽ lỗi chữ ký nếu DB đã lên `000500` (hoặc ngược lại).
4. Web giảng viên cũ gọi `.from("consents").upsert(...)` ở D8 sẽ bị migration `000500` từ chối (`42501`); ngược lại web mới gọi RPC D8 sẽ lỗi `404` nếu DB chưa chạy `000500`.

### 4.3 Chiến lược Khôi phục / Rollback khi gặp sự cố

- **Trên môi trường Local (`BE-P0-01B` / `BE-P0-01C`):**
  - Không bao giờ sửa đè lên `000100`, `000110`, `000200`.
  - Nếu một batch gặp lỗi test hoặc xung đột migration trong quá trình phát triển local: dừng mở rộng thay đổi ngay lập tức (`AGENT_WORKFLOW.md` mục 4), bảo toàn log lỗi, sửa trực tiếp file migration mới chưa phát hành (`000300`/`000400`/`000500`) và chỉ chạy lại `npx supabase@3.4.0 db reset` trên DB local thử nghiệm khi đã được Owner cho phép. Tuyệt đối không chạy lệnh Git phá hủy (`git reset --hard`, `git checkout -- .`).
- **Nguyên tắc cho Staging/Production về sau (forward-only rollback migration):**
  - Không xóa ngược file migration đã áp dụng trên môi trường chia sẻ; nếu cần hoàn tác khẩn cấp, phải dùng một **compensating forward migration** mới (ví dụ cấp lại quyền cột/bảng hoặc tạo wrapper tương thích chữ ký RPC) đi kèm rollback đồng bộ bundle Edge Function và Web/PWA.

---

## 5. Checklist Doc Maintenance Matrix (`AGENT_WORKFLOW.md` mục 7)

Các tài liệu bắt buộc cập nhật đồng bộ tại bước `BE-P0-01C` (ngay sau khi toàn bộ kiểm thử đạt `PASS` và trước Final Checkpoint):

- [ ] [`docs/CURRENT_STATE.md`](../CURRENT_STATE.md): Cập nhật snapshot mục 0 (`Verification scope`, `Owner acceptance status`), chuyển trạng thái Đ1 Hardening, Đ2A, Đ2B-mini, Đ2B ở mục 1 & mục 2 từ `REPORTED` sang `IMPLEMENTED` + `VERIFIED (Local)` kèm số liệu test thực tế; vẫn giữ `POL-01`, `MED-01`, `SPEC-01` ở mục 4.
- [ ] [`docs/architecture/DATABASE_SCHEMA.md`](../architecture/DATABASE_SCHEMA.md): Bổ sung 3 migrations `000300`, `000400`, `000500`; cập nhật bảng quyền `class_sessions` (3 cột `INSERT`) và `consents` (chỉ `SELECT` cho `authenticated`); thêm mục mô tả `record_station_result` và RPC D8 kèm cấu hình `search_path = public, pg_temp`.
- [ ] [`docs/architecture/API_CONTRACTS.md`](../architecture/API_CONTRACTS.md): Chuyển mục 5 (`REPORTED`) lên hợp đồng chính thức ở mục 1 & mục 2 (`sessionId` bắt buộc + `409 session_mismatch`, `result-schema.ts`, `is_test` từ DB, đối chiếu buổi + học viên ở cả 2 nhánh trùng UUID, bỏ `status` khi tạo lịch, thêm RPC `record_station_result` và RPC D8).
- [ ] [`docs/architecture/BACKEND_ARCHITECTURE.md`](../architecture/BACKEND_ARCHITECTURE.md): Cập nhật kiến trúc xử lý giao dịch nguyên tử, ma trận khóa PostgreSQL 17 và mô hình phân quyền bảng/cột đã thực thi.
- [ ] [`docs/architecture/DATA_FLOW.md`](../architecture/DATA_FLOW.md): Cập nhật sơ đồ luồng `POST /station/results` (qua `record_station_result`), luồng D8 (`markConsentSubmitted` qua RPC) và luồng hàng đợi offline lọc theo `sessionId` + Web Locks + cảnh báo C4.
- [ ] [`docs/adr/`](../adr/README.md): Cập nhật trạng thái từ `REPORTED — Codex Cloud` sang `IMPLEMENTED` / `VERIFIED (Local)` tại `README.md` và trong 5 ADR: [`ADR-0002`](../adr/0002-rls-and-authorization-boundaries.md), [`ADR-0003`](../adr/0003-uuid-based-idempotency.md), [`ADR-0004`](../adr/0004-atomic-station-result-recording.md), [`ADR-0005`](../adr/0005-consent-transaction-locking.md), [`ADR-0006`](../adr/0006-offline-queue-strategy.md) (giữ nguyên các Open Questions của `POL-01` và `BE-P1-*`).
- [ ] [`docs/engineering/SECURITY.md`](../engineering/SECURITY.md): Cập nhật bảng đối chiếu mục 2 (đóng các lỗ hổng P0 đã khắc phục, giữ phân tách trung thực các mục `POL-01`, `INV-*` và `OPS-*`).
- [ ] [`docs/engineering/TESTING.md`](../engineering/TESTING.md): Cập nhật trạng thái `supabase/tests/station_transaction_checks.py` đã có trong repo kèm hướng dẫn chạy thực tế và số lượng assertion pgTAP/Node/Edge mới.
- [ ] [`docs/BACKLOG.md`](../BACKLOG.md): Cập nhật trạng thái `BE-P0-02`, `BE-P0-01A`, `BE-P0-01B`, `BE-P0-01C` (và phần identity của `INV-07`), mở khóa các hạng mục phụ thuộc sau `BE-P0-01C`.

---

## 6. Cổng phê duyệt Owner (Bước 5 `Owner Approval`)

- **Trạng thái duyệt:** `PENDING` (chờ Independent Review và Owner xem xét 4 quyết định ở Phần I mục 9 trước khi chuyển sang `BE-P0-01B`).
- **Ghi chú / Điều chỉnh từ Owner:** *(chờ cập nhật)*
