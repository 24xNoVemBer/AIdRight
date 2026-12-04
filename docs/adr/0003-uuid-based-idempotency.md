# ADR-0003: Chống trùng kết quả bằng UUID phía client (`SessionResult.id` → `turn_results.id`)

- **Status:** `RECONSTRUCTED` · `PARTIAL` (`AS-IS` tại `668b7ce`) / `REPORTED — Codex Cloud` (Đ1 Hardening, Đ2A, Đ2B chưa có trong workspace)
- **Date:** 2026-11-26
- **Scope:** `web/app/js/screens/goi6/station-remote.js`, `station-api.js`, `supabase/functions/station/handlers.ts`, `supabase/migrations/20261126000100_lop-hoc.sql`

---

## Context

Máy trạm tại lớp học thường hoạt động trong điều kiện Wi-Fi yếu hoặc mất mạng gián đoạn. Khi gửi `POST /station/results`, kết nối có thể đứt sau khi máy chủ đã ghi xong nhưng trước khi trình duyệt nhận phản hồi, khiến máy trạm đưa lượt vào hàng đợi offline và gửi lại (retry), hoặc hai yêu cầu gửi lại chạy đồng thời.

Hệ thống cần bảo đảm cơ chế **idempotent**: gửi lại cùng một lượt tập/kiểm tra không bao giờ tạo bản ghi thứ hai trong `turn_results`, đồng thời phát hiện được xung đột nếu một UUID bị tái sử dụng cho ngữ cảnh khác.

---

## Decision

### Bổ sung Đ3A-mini trên handoff

Tạo lớp sử dụng UUID yêu cầu riêng. `create_class_atomic` phân xử bằng khóa duy nhất theo giảng viên và UUID trong schema nội bộ. Bản ghi lưu hash của dữ liệu chuẩn hóa và ID lớp, cùng giao dịch với lớp, roster và lịch. Retry đọc lại dữ liệu hiện tại của lớp sau khi kiểm tra chủ sở hữu. Xóa lớp theo luồng hiện tại cũng xóa bản ghi chống trùng. Web giữ UUID chưa xác nhận trong phiên tab theo digest, giữ bản dự phòng trong RAM khi không dùng được sessionStorage. [Kết quả kiểm tra](../reports/2026-11-27-backend-autonomous-checkpoint.md)

### Đang thực thi (`AS-IS` tại `668b7ce`)

1. **Client sinh và cố định UUID ngay khi hoàn tất lượt:**
   - `ensureResultUuid()` (`station-remote.js:31-50`) chuẩn hóa `SessionResult.id` thành UUID v4 chữ thường (dùng `crypto.randomUUID()` hoặc fallback `crypto.getRandomValues`), được gọi tại `station-api.js:1069-1071` và giữ nguyên khi xếp hàng đợi offline hoặc retry (`station-remote.js:229, 361, 480-487`).
2. **PostgreSQL lấy chính UUID này làm khóa chính `turn_results.id`:**
   - `turn_results.id uuid primary key default gen_random_uuid()` (`20261126000100_lop-hoc.sql:97`); Edge Function truyền trực tiếp `id: resultId` khi chèn (`handlers.ts:759`).
3. **Phân biệt mới (`201`), trùng hợp lệ (`200`) và xung đột (`409`) tại Edge Function (`handlers.ts:685-714, 775-778`):**
   - Trước khi chèn, Edge đọc `turn_results?id=eq.<resultId>`.
   - Nếu đã tồn tại và `existing.class_session_id !== session.id` → trả `409 result_id_conflict`.
   - Nếu đã tồn tại và cùng `class_session_id` → cập nhật `stations.last_seen_at`, `current_student_id = null`, trả `200 { id, duplicate: true, includeInResearch }`.
   - Nếu xảy ra tranh chấp đồng thời vượt qua bước đọc đầu và bị PostgreSQL từ chối bằng `23505` (unique violation) ở bước `POST turn_results` → Edge bắt `409`/`23505` và trả `200 { id: resultId, duplicate: true, includeInResearch }`.
4. **Client coi cả `200` và `201` là thành công** và xóa mục khỏi hàng đợi (`station-remote.js:393, 489`).

### Khoảng trống hiện hành trong `668b7ce` (`AS-IS` gaps)

1. **Chưa đối chiếu `student_id` và payload khi xác nhận trùng:** ở bước đọc trước (`handlers.ts:687-701`), Edge chỉ chọn và so sánh `class_session_id`, **không kiểm tra `existing.student_id === studentId` hay tính tương đương của payload/`outcome`**. Một yêu cầu gửi lại với cùng `result.id` trong cùng buổi nhưng đổi sang học viên khác (hoặc mang payload khác, xem `INV-07`) vẫn nhận `200 duplicate: true` và bị xóa khỏi hàng đợi mà không báo xung đột.
2. **Nhánh bắt `SQLSTATE 23505` trả `200` mù và không `PATCH stations`:** tại `handlers.ts:775-778`, khi đụng khóa chính do gửi đồng thời (`insertRes.status === 409 || insertRes.errorCode === "23505"`), Edge trả thẳng `200` với `includeInResearch` cục bộ vừa tính mà **không truy vấn lại bản ghi đã thắng cuộc trong DB** để xác minh trùng khớp `class_session_id`, `student_id`, payload hay `include_in_research` thật (thậm chí khác buổi cũng bị trả `200` thay vì `409`), và bỏ qua bước cập nhật `stations`.
3. **UUID bị xóa sau `withdraw_consent` không còn dấu vết:** vì `withdraw_consent` xóa vật lý các dòng `turn_results` có `include_in_research = true` (`20261126000200_rpc-giang-vien.sql:430-432`), nếu thiết bị offline sau đó gửi lại một lượt lịch sử đã bị xóa, DB không còn khóa chính cũ để nhận diện trùng và sẽ chèn lại bản ghi mới (với `include_in_research = false` nếu đã rút đồng ý).

### Đã báo cáo (`REPORTED — Codex Cloud`, chưa có trong workspace)

- **Đ1 Hardening (`REPORTED`):** chỉ xác nhận `200 duplicate` khi bản ghi hiện có khớp **cả `class_session_id` lẫn `student_id`**, đồng thời kiểm tra `sessionId` từ payload (`409 session_mismatch`).
- **Đ2A & Đ2B (`REPORTED`):** giữ khóa chính UUID `turn_results.id` trong PostgreSQL để phân xử race condition, đối chiếu danh tính buổi + học viên khi retry; đồng thời **Đ2B ghi nhận rõ rủi ro retry UUID đã bị xóa sau `withdraw_consent` vẫn còn mở** và cần PO chốt chính sách trước khi thiết kế bảng lưu dấu UUID (tombstone).

---

## Alternatives

1. **Dùng bảng `idempotency_keys` riêng kết hợp header `Idempotency-Key`:**
   - Hỗ trợ lưu phản hồi gốc và giữ dấu vết ngay cả khi xóa bản ghi nghiệp vụ, nhưng tăng thêm bảng, khóa đồng bộ và cơ chế dọn dẹp TTL cho hệ thống MVP nhỏ.
2. **Để server sinh UUID và chống trùng bằng khóa tự nhiên `(class_session_id, student_id, recorded_at)`:**
   - Không đáng tin cậy vì đồng hồ thiết bị có thể lệch hoặc trôi giữa các lượt, và một học viên có thể thực hiện nhiều lượt tập trong cùng buổi.

---

## Rationale

### `EVIDENCED`
- **Hợp đồng dùng `SessionResult.id` làm khóa chính `turn_results.id` và trả `201`/`200`:** quy định trực tiếp trong `docs/plans/2026-11-26-backend-d1.md:31,78,112,194` (kèm test `ket-qua-gui-trung-khong-nhan-doi`).
- **Đảm bảo UUID phía client:** `station-remote.js:29-50` và `station-api.js:1069-1071`.
- **Ràng buộc khóa chính ở DB:** `20261126000100_lop-hoc.sql:97`.

### `INFERRED`
- Tái sử dụng trực tiếp UUID `SessionResult.id` làm `PRIMARY KEY` giúp PostgreSQL tự động phân xử gửi đồng thời ở mức chỉ mục duy nhất mà không cần bảng phụ.
- Nhánh bắt `23505` ở `handlers.ts:776-777` được viết giản lược ở Đ1 baseline nên bỏ sót bước đối chiếu lại bản ghi đã tồn tại.

### `UNKNOWN`
- Hành vi nghiệp vụ mong muốn khi một lượt offline cũ có UUID trùng với bản ghi đã bị xóa bởi `withdraw_consent` (từ chối, bỏ qua im lặng hay ghi lại với `include_in_research = false`) chưa có quyết định từ PO.

---

## Consequences

### Tích cực
- Đơn giản, ít chi phí vận hành: không cần thêm bảng idempotency riêng ở MVP Đ1.
- Đảm bảo retry nhiều lần từ hàng đợi offline không nhân đôi kết quả trong điều kiện thông thường.

### Đánh đổi
- Phụ thuộc vào sự tồn tại liên tục của dòng `turn_results` để nhận diện trùng; xóa vật lý dòng làm mất năng lực chống trùng cho UUID đó.
- Nếu người dùng đổi học viên (`"Không phải tôi"`) sau khi lượt đã gửi lên server, việc giữ nguyên UUID mà không có endpoint chỉnh sửa phía server sẽ tạo xung đột nếu gửi lại.

### Rủi ro còn tồn tại (`AS-IS` tại `668b7ce`)
- **Chưa đối chiếu `student_id`** khi gặp UUID trùng (`handlers.ts:699`) và **nhánh `23505` không đối chiếu lại DB** (`handlers.ts:776-777`) có thể trả `200` sai cho yêu cầu xung đột.
- **Tái xuất hiện bản ghi đã rút đồng ý:** retry lịch sử sau `withdraw_consent` có thể tạo lại bản ghi với UUID cũ.

---

## Evidence

- `supabase/migrations/20261126000100_lop-hoc.sql:96-110` (`turn_results.id uuid primary key`)
- `supabase/migrations/20261126000200_rpc-giang-vien.sql:430-432` (`withdraw_consent` xóa vật lý `turn_results`)
- `supabase/functions/station/handlers.ts:670-673, 685-714, 754-783` (kiểm tra UUID, đọc trước, nhánh `23505`)
- `web/app/js/screens/goi6/station-remote.js:31-50, 229, 361, 393, 480-492` (`ensureResultUuid`, coi `200`/`201` là thành công)
- `web/app/js/screens/goi6/station-api.js:1069-1071, 1259-1265` (tạo `resultId` và giới hạn `"Không phải tôi"`)
- `docs/reports/codex-cloud/codex-d1-hardening-report.md:27` và `docs/reports/codex-cloud/codex-d2b-report.md:42` (`REPORTED`)

---

## Open questions

1. **PO (`POL-01`):** Khi học viên đã rút đồng ý (`withdraw_consent`), nếu máy trạm sau đó gửi lại một lượt offline cũ có UUID trùng lượt đã xóa (hoặc chưa từng gửi trước đó), hệ thống phải: (a) từ chối/bỏ qua hoàn toàn, (b) lưu bản ghi luyện tập với `include_in_research = false`, hay (c) dùng cơ chế tách/xóa mềm thay vì xóa vật lý?
2. **Kỹ thuật / PO (`BE-P1-02`):** Khi học viên bấm `"Không phải tôi"` sau khi lượt đã đồng bộ (`prevRecord.synced === true`), có thiết kế endpoint/RPC đổi `student_id` phía máy chủ (trước Pilot hay Đ2) hay giữ quy trình ghép/xử lý thủ công ở web giảng viên?
3. **Kỹ thuật (`INV-07` — Duplicate UUID nhưng payload khác):** Nếu một yêu cầu retry gửi cùng `result.id`, cùng `class_session_id` và cùng `student_id` nhưng mang **payload hoặc `outcome` khác** bản ghi đã lưu (ví dụ do lỗi client hoặc thao tác sửa cục bộ), máy chủ nên trả `200` (giữ bản ghi đầu) hay phát hiện sai lệch (ví dụ so sánh hash payload → `409`)?
4. **PO / Kỹ thuật (`BE-P1-01`, `INV-08` — Retry sau khi buổi đóng):** Khi máy trạm gửi lại một lượt đã xếp hàng offline nhưng buổi học gốc đã kết thúc (`401 station_closed`), quy trình đối soát hay đồng bộ muộn được phép xử lý thế nào?
5. **Kỹ thuật (`INV-09` — Ambiguous commit):** Khi máy chủ đã commit thành công `201` nhưng rớt mạng trước khi client nhận phản hồi (client tưởng chưa gửi và giữ trong hàng đợi), sau đó buổi học đóng (`401 station_closed`) hoặc `withdraw_consent` xóa dòng trước khi client kịp retry, làm sao để client/giảng viên phân biệt "đã ghi thành công trước đó" với "chưa từng lên máy chủ"?

## Bổ sung Final Backend Polish

`01350` đối chiếu cột, timestamp, payload JSONB và học viên gốc có truy vết trước khi trả duplicate. D3 lưu UUID yêu cầu theo tài khoản và tab qua ACK chưa xác định, tuần tự hóa lưu và bỏ yêu cầu, và không lưu dữ liệu form. Xóa nháp kết thúc vòng đời khóa trên DB. Chính sách tombstone sau xóa vẫn chờ Owner.
