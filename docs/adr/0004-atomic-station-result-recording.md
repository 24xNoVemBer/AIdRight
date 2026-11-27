# ADR-0004: Ghi kết quả tại trạm — Đa yêu cầu PostgREST (`AS-IS`) vs RPC nguyên tử có khóa (`REPORTED`)

- **Status:** `RECONSTRUCTED` · `PARTIAL` (`AS-IS` tại `668b7ce`) / `REPORTED — Codex Cloud` (Đ2A `000400` & Đ2B `000500` chưa có trong workspace)
- **Date:** 2026-11-26
- **Scope:** `supabase/functions/station/handlers.ts` (`handleResults`), `supabase/migrations/20261126000200_rpc-giang-vien.sql` (`end_class_session`)

---

## Context

Khi giảng viên bấm kết thúc buổi học trên Web Khu D, `end_class_session(p_session_id)` khóa dòng `class_sessions` bằng `FOR UPDATE OF cs`, chuyển `status = 'da-xong'`, xóa QR và đóng toàn bộ `stations` (`closed_at = now()`) trong một giao dịch PostgreSQL (`20261126000200_rpc-giang-vien.sql:151-174`).

Đồng thời, một máy trạm đang mở có thể gửi `POST /station/results` đúng vào thời điểm chuyển giao đó. Theo hợp đồng Đ1, khi buổi đã kết thúc hoặc trạm đã đóng, yêu cầu từ trạm phải nhận `401 { error: "station_closed" }` và không được tạo dòng mới trong `turn_results` (để app giữ lượt lại trong hàng đợi offline thay vì ghi nhầm vào buổi đã đóng).

---

## Decision

### Đang thực thi (`AS-IS` tại `668b7ce`)

1. **`handleResults` thực hiện chuỗi 5–6 HTTP request PostgREST rời rạc**, mỗi request là một giao dịch PostgreSQL độc lập (`handlers.ts:621-791`):
   - Bước 1: `authenticateStation` đọc `stations` join `class_sessions` + `classes` và kiểm tra `station.closed_at === null` & `session.status === "dang-dien-ra"` (`handlers.ts:248-268`).
   - Bước 2: `GET students` xác minh `studentId` thuộc `cls.id` (`handlers.ts:675-681`).
   - Bước 3: `GET turn_results` kiểm tra trùng `resultId` (`handlers.ts:686-714`).
   - Bước 4: `POST rpc/has_research_consent` đọc trạng thái đồng ý nghiên cứu (`handlers.ts:748-752`).
   - Bước 5: `POST turn_results` chèn dòng mới (`handlers.ts:754-783`).
   - Bước 6: `PATCH stations` cập nhật `last_seen_at` và xóa `current_student_id` (`handlers.ts:785-788`).
2. **Nguyên nhân chính xác của cửa sổ TOCTOU giữa Bước 1 và Bước 5 (hành vi khóa khóa ngoại PostgreSQL 17):**
   - Trong PostgreSQL 17, lệnh `INSERT INTO turn_results` ở Bước 5 tự động lấy khóa nội bộ **`FOR KEY SHARE`** trên dòng cha `class_sessions(id)` (khóa ngoại), và **`FOR KEY SHARE` có xung đột với `FOR UPDATE`** của `end_class_session` *trong đúng lúc câu lệnh `INSERT` đang chạy*.
   - Tuy nhiên, vì Bước 1 (`authenticateStation`) và Bước 5 (`POST turn_results`) là **hai giao dịch HTTP PostgREST riêng biệt**, giao dịch Bước 1 không giữ khóa nào tới Bước 5; đồng thời Bước 5 chỉ kiểm tra sự tồn tại khóa ngoại chứ **không kiểm tra lại** `class_sessions.status = 'dang-dien-ra'` hay `stations.closed_at IS NULL`. Do đó, nếu `end_class_session` commit xen giữa Bước 1 và Bước 5, Bước 5 vẫn lấy được `FOR KEY SHARE` trên dòng buổi đã `da-xong` và chèn thành công (`201`)!
3. Ngoài ra, ở `668b7ce`, `handleResults` vẫn đọc `isTest` từ body client (`handlers.ts:733`, chỉ fallback sang `session.kind !== "tap"` khi client không gửi boolean) và chỉ validate 3 lớp kích thước `<= 64 KiB`, UUID, `outcome` — chưa có schema validation sâu theo từng trường của `SessionResult`.

### Đã báo cáo (`REPORTED — Codex Cloud`, chưa có trong workspace)

- **Đ2A (`20261126000400_khoa-buoi-khi-ghi-ket-qua.sql`, `REPORTED`):**
  - Chuyển thao tác xác minh cuối + chèn `turn_results` sang một PostgreSQL RPC nguyên tử `record_station_result` (`SECURITY INVOKER`, trong nhóm role API chỉ `service_role` có quyền `EXECUTE`).
  - Trong 1 giao dịch duy nhất, RPC lấy khóa tường minh theo thứ tự: **`class_sessions` (`FOR SHARE`) → `students` → `stations`**; kiểm tra lại `class_sessions.status = 'dang-dien-ra'`, học viên thuộc lớp, trạm thuộc buổi và `stations.closed_at IS NULL`, rồi chèn `turn_results`.
  - Theo bảng tương thích khóa PostgreSQL 17: **`FOR SHARE`** tương thích với **`FOR SHARE`** và **`FOR KEY SHARE`** (cho phép nhiều trạm ghi song song trong cùng buổi), nhưng xung đột trực tiếp với **`FOR NO KEY UPDATE`** và **`FOR UPDATE`** của `end_class_session`:
    - Nếu `end_class_session` giữ `FOR UPDATE` trước → `record_station_result` chờ tới lúc commit, đọc thấy buổi đã `da-xong` → từ chối để Edge trả `401 station_closed`, 0 dòng được tạo.
    - Nếu `record_station_result` giữ `FOR SHARE` trước → kiểm tra & commit 1 lần, sau đó `end_class_session` mới nhận `FOR UPDATE` để đóng buổi.
  - **Giới hạn phạm vi bảo đảm concurrency:** Thiết kế này **mới ở trạng thái `REPORTED` (chưa được kiểm chứng trên workspace local `668b7ce`)** và chỉ giải quyết đúng tranh chấp giữa `record_station_result` với `end_class_session` (không tự động bao phủ race mở trạm `POST /station/open` vs `end_class_session` `INV-02`, race `resolve_temp_student` vs ghi kết quả `INV-03`, hay các lệnh ghi trực tiếp ngoài RPC).
- **Đ2B (`20261126000500_dong-bo-giao-dich-consent.sql`, `REPORTED`):** mở rộng chính RPC `record_station_result` này để tự đọc consent sau khi khóa `students` và tính `include_in_research` bên trong cùng giao dịch (xem ADR-0005).

---

## Alternatives

1. **Giữ chuỗi PostgREST rời và thêm trigger `BEFORE INSERT ON turn_results` kiểm tra `class_sessions.status`:**
   - Có thể chặn ghi khi buổi đã đóng, nhưng để tránh race vẫn phải `SELECT ... FOR SHARE` trên `class_sessions` (và `stations`) bên trong trigger; đồng thời phân mảnh logic nghiệp vụ (idempotency, khóa thứ tự cố định, cập nhật `stations`, trả cờ `include_in_research`) giữa Edge và trigger.
2. **Dùng khóa `FOR UPDATE` thay vì `FOR SHARE` trên `class_sessions` khi ghi kết quả:**
   - Tuần tự hóa luôn các trạm khác nhau đang gửi kết quả cùng lúc trong cùng buổi (tối đa 6 trạm), gây chờ khóa không cần thiết; trong khi `FOR SHARE` cho phép nhiều trạm ghi song song mà vẫn chặn chặt `FOR UPDATE` của `end_class_session`.
3. **Kết nối PostgreSQL trực tiếp (`BEGIN ... COMMIT`) từ Deno Edge Function thay vì RPC:**
   - Yêu cầu quản lý pool kết nối Postgres trực tiếp từ môi trường serverless/Edge và giữ SQL giao dịch trong TypeScript thay vì quản lý theo migration chuẩn hóa cùng pgTAP.

---

## Rationale

### `EVIDENCED`
- **Hợp đồng đóng buổi phải vô hiệu trạm (`401 station_closed`):** `docs/plans/2026-11-26-backend-d1.md:115,197` và `20261126000200_rpc-giang-vien.sql:151-174` (`end_class_session` đã dùng `FOR UPDATE OF cs`).
- **Tái hiện race condition và phương án RPC `record_station_result` dùng `FOR SHARE`:** ghi nhận chi tiết trong `docs/reports/codex-cloud/codex-d2a-report.md:10-36` (`REPORTED`, đã đối chiếu bằng `pg_blocking_pids` trên Cloud local).
- **Lý do dùng `FOR SHARE` + `SECURITY INVOKER` (`service_role` only):** `codex-d2a-report.md:21-22` nêu rõ `FOR SHARE` xung đột đúng với `FOR UPDATE` của `end_class_session` và hạn chế đặc quyền bằng `SECURITY INVOKER` chỉ cấp cho `service_role`.

### `INFERRED`
- Ở Đ1 baseline (`668b7ce`), việc gọi PostgREST trực tiếp trong `handlers.ts` xuất phát từ thiết kế phân việc Đ1 (N3 viết Edge Function chỉ dùng REST client qua bảng đã tạo ở Việc 1, không tạo RPC bổ sung) nên bài toán race condition TOCTOU giữa xác thực và ghi chưa được xử lý.
- Giữ thứ tự khóa cố định (`class_sessions` → `students` → `stations`) trong thiết kế Đ2A/Đ2B giúp phòng tránh deadlock khi mở rộng thêm khóa consent (ADR-0005).

### `UNKNOWN`
- Chưa có dữ liệu tải thực tế về độ trễ khi nhiều trạm gửi đồng thời trong lớp đông trên Supabase Cloud (`ap-southeast-1`) để đo sự khác biệt thực tế giữa PostgREST rời và RPC nguyên tử.

---

## Consequences

### Tích cực (khi áp dụng và kiểm chứng local thiết kế RPC nguyên tử ở `BE-P0-01B`/`BE-P0-01C`)
- Đóng cửa sổ race condition TOCTOU giữa `record_station_result` và `end_class_session` trong phạm vi hai RPC này (không suy diễn bao phủ các luồng ngoài RPC như `INV-02`, `INV-03`).
- Cho phép tối đa 6 trạm ghi kết quả song song nhờ `FOR SHARE` tương thích `FOR SHARE`/`FOR KEY SHARE` trên `class_sessions`, nhưng tuần tự hóa nghiêm ngặt với `end_class_session` (`FOR UPDATE`).
- Giảm số round-trip HTTP giữa Edge Function và PostgREST cho mỗi lần ghi kết quả.

### Đánh đổi
- Chuyển một phần logic ghi từ TypeScript sang PL/pgSQL (`supabase/migrations/`), đòi hỏi phát hành đồng bộ migration + Edge Function khi đổi chữ ký RPC (đã lưu ý ở Đ2B `REPORTED`).

### Rủi ro còn tồn tại (`AS-IS` tại `668b7ce`)
- **Race condition đóng buổi (P0):** tại `668b7ce`, nếu `end_class_session` chạy giữa `handlers.ts:248` và `handlers.ts:754`, kết quả vẫn được chèn thành công (`201`) vào buổi `da-xong` thay vì trả `401 station_closed`.
- **Tin cậy cờ `isTest` từ client (`handlers.ts:733`):** client có thể gửi sai cờ `isTest` lệch với `class_sessions.kind` trong DB.
- **Cập nhật `stations.last_seen_at` (`handlers.ts:785-788`):** nằm tách sau bước insert và không kiểm tra kết quả trả về.

---

## Evidence

- `supabase/functions/station/handlers.ts:227-274, 621-791` (chuỗi 5–6 lệnh PostgREST rời, đọc `isTest` từ client ở dòng 733, `POST turn_results` trực tiếp ở dòng 754–773)
- `supabase/migrations/20261126000200_rpc-giang-vien.sql:138-175` (`end_class_session` khóa `FOR UPDATE OF cs`)
- `docs/reports/codex-cloud/codex-d2a-report.md:10-41` (`REPORTED` — thiết kế `record_station_result` và kết quả kiểm chứng trên Codex Cloud)
- `docs/reports/codex-cloud/codex-d1-hardening-report.md:24-27` (`REPORTED` — chuyển `is_test` lấy từ DB và validate schema sâu)

---

## Open questions

1. **Owner:** Xác nhận khôi phục RPC `record_station_result` (gộp bản Đ2A + Đ2B + kiểm tra schema Đ1 Hardening) vào workspace `main` theo thứ tự migration có kiểm soát?
2. **Kỹ thuật:** Bước cập nhật `stations.last_seen_at` và `current_student_id = null` khi ghi kết quả có nên gom luôn vào cùng giao dịch `record_station_result` để tránh trễ/sai trạng thái hiển thị D4 hay giữ ở Edge Function?
