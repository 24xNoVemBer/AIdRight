# ADR-0005: Khóa giao dịch đồng ý nghiên cứu (`consents`) & tranh chấp ghi/rút

- **Status:** `RECONSTRUCTED` · `PARTIAL` (`AS-IS` tại `668b7ce`) / `REPORTED — Codex Cloud` (Đ2B-mini & Đ2B `000500` chưa có trong workspace)
- **Date:** 2026-11-26
- **Scope:** `supabase/migrations/20261126000100_lop-hoc.sql`, `20261126000200_rpc-giang-vien.sql`, `supabase/functions/station/handlers.ts`, `web/instructor/js/api-supabase.js`

---

## Context

Lớp thí điểm (`thi-diem-can-thiep`, `thi-diem-doi-chung`) thu thập dữ liệu nghiên cứu dựa trên điều kiện đồng ý hợp lệ (`has_research_consent(student_id)`):
- Lớp người lớn (`under18 = false`): cần `adult_on IS NOT NULL` và `withdrawn_at IS NULL`.
- Lớp dưới 18 tuổi (`under18 = true`): cần **đủ cả** `school_on IS NOT NULL` và `parent_on IS NOT NULL`, cùng `withdrawn_at IS NULL`.

Cờ `turn_results.include_in_research` xác định lượt nào thuộc phạm vi nghiên cứu. Có 4 thao tác cùng tác động hoặc phụ thuộc vào trạng thái consent của một học viên:
1. Trạm ghi kết quả (`POST /station/results`).
2. Giảng viên rút đồng ý trên D8 (`withdraw_consent`).
3. Giảng viên đánh dấu đã nộp phiếu đồng ý trên D8 (`markConsentSubmitted`).
4. Giảng viên ghép học viên tên tạm vào học viên chính thức (`resolve_temp_student`).

Nếu các thao tác này không đồng bộ trên cùng một điểm khóa, trạng thái consent đọc ra trước khi ghi có thể bị lỗi thời (stale read) ngay khi giảng viên rút hoặc đổi phiếu đồng ý đồng thời.

---

## Decision

### Đang thực thi (`AS-IS` tại `668b7ce`)

1. **Hàm tính trạng thái đồng ý `public.has_research_consent(student_id)`** (`20261126000100_lop-hoc.sql:188-206`): hàm `SQL STABLE` kiểm tra `consents.withdrawn_at IS NULL` và đủ ngày phiếu theo `classes.under18`.
2. **Hai RPC giảng viên ĐÃ khóa `FOR UPDATE` trên dòng `students`:**
   - `withdraw_consent(p_student_id)` (`20261126000200_rpc-giang-vien.sql:414-433`): khóa `FOR UPDATE OF s` trên `students`, upsert `consents.withdrawn_at = now()`, và **xóa vật lý** mọi `turn_results` có `student_id = p_student_id AND include_in_research = true` trong 1 giao dịch.
   - `resolve_temp_student(p_temp_id, p_target_id)` (`20261126000200_rpc-giang-vien.sql:350-393`): khóa `FOR UPDATE OF s` trên `p_temp_id` rồi `p_target_id`, gọi `has_research_consent(p_target_id)`, cập nhật `turn_results.student_id` + `include_in_research`, `stations.current_student_id` và `students.merged_into`.
3. **Hai thao tác CHƯA khóa đồng bộ với `students` trong `668b7ce` (`AS-IS` gaps):**
   - **Ghi kết quả tại trạm (`handlers.ts:748-773`):** Edge gọi `rpc/has_research_consent` trong 1 HTTP request riêng rồi truyền `include_in_research` sang một request `POST turn_results` khác. Không có khóa nào trên `students` nên `withdraw_consent` có thể xen giữa và commit trước, nhưng lượt ghi vẫn lưu `include_in_research = true`.
   - **Ghi nhận phiếu đồng ý D8 (`api-supabase.js:1362-1388`):** trình duyệt gọi trực tiếp `client.from("consents").upsert(...)` (có đặt `withdrawn_at: null`), không đi qua RPC và không lấy khóa `FOR UPDATE` trên `students`.
4. **Lọc hai tầng khi xuất nghiên cứu:** `export_research_rows` (`20261126000200_rpc-giang-vien.sql:623-624`) lọc đồng thời `tr.include_in_research = true AND public.has_research_consent(s.id) = true`, nên nếu chưa cấp lại đồng ý thì dòng ghi muộn chưa lọt ngay vào CSV nghiên cứu; nhưng nếu cấp lại đồng ý (`withdrawn_at = null`), dòng bị gán cờ sai trước đó có thể đủ điều kiện xuất lại.

### Đã báo cáo (`REPORTED — Codex Cloud`, chưa có trong workspace)

- **Đ2B-mini (`REPORTED`):** audit và tái hiện trực tiếp race condition trên Supabase local bằng 2 kết nối Postgres (`station_transaction_checks.py --audit-consent`), xác nhận kể cả khi Đ2A đã khóa `students` thì việc đọc `has_research_consent` ngoài giao dịch ở Edge vẫn gây ghi `include_in_research = true` sau khi rút đồng ý.
- **Đ2B (`20261126000500_dong-bo-giao-dich-consent.sql`, `REPORTED`):**
  - Chọn dòng **`students`** làm điểm khóa đồng bộ chung cho mọi thao tác consent (vì học viên có thể chưa có dòng trong `consents`).
  - Trong `record_station_result` (giữ thứ tự khóa `class_sessions` → `students` → `stations`), sau khi khóa dòng `students`, thực hiện **câu lệnh đọc consent & loại lớp riêng bên trong cùng giao dịch** (ở mức cô lập `READ COMMITTED`, câu lệnh sau khi nhận khóa sẽ nhìn thấy trạng thái đã commit mới nhất của `withdraw_consent` hoặc RPC D8), tự tính và ghi `include_in_research`, trả cờ về cho Edge (bỏ tham số cờ từ Edge).
  - Chuyển D8 `markConsentSubmitted` sang một RPC `SECURITY DEFINER` kiểm tra chủ lớp và khóa `FOR UPDATE` trên `students` trước khi ghi `consents`; đồng thời thu hồi quyền ghi trực tiếp bảng `consents` từ các role trình duyệt.
  - **Lưu ý quan trọng từ Đ2B:** giữ nguyên hành vi `withdraw_consent` xóa dòng `include_in_research = true` chỉ như **baseline kỹ thuật tạm thời**, không tự chốt thay PO.

---

## Alternatives

1. **Khóa trên bảng `consents` thay vì `students`:**
   - Không khả thi khi học viên chưa từng có dòng trong `consents` (không có hàng để `SELECT ... FOR UPDATE`), buộc phải chèn hàng rỗng trước hoặc dùng advisory lock.
2. **Dùng PostgreSQL `pg_advisory_xact_lock(hashtext(student_id))`:**
   - Khóa được ngay cả khi chưa có dòng `consents`, nhưng dễ quên gọi nhất quán giữa các RPC và ít trực quan hơn khóa hàng `students` vốn đã tồn tại trong mọi thao tác liên quan học viên.
3. **Tách bảng kết quả luyện tập và kết quả nghiên cứu (hoặc xóa mềm / đặt `include_in_research = false` khi rút đồng ý thay vì `DELETE`):**
   - Giải quyết triệt để mâu thuẫn giữa giữ hồ sơ luyện tập (Thông tư 19) và xóa dữ liệu nghiên cứu, đồng thời giữ lại được khóa chính UUID cho idempotency — **nhưng đây là quyết định chính sách dữ liệu bắt buộc chờ PO phê duyệt**, không được tự đổi ở tầng kỹ thuật.

---

## Rationale

### `EVIDENCED`
- **Điều kiện đồng ý & bảo vệ dưới 18 tuổi:** `docs/plans/2026-11-26-backend-d1.md:21-22,81`, `20261126000100_lop-hoc.sql:188-206`.
- **Hành vi `withdraw_consent` hiện hành dùng `FOR UPDATE OF s` trên `students` và xóa dòng `include_in_research = true`:** `20261126000200_rpc-giang-vien.sql:414-433`, `docs/plans/2026-11-26-backend-d1.md:98,224`.
- **Phân tích race condition & chọn `students` làm điểm khóa chung + đọc lại consent sau khi khóa tại `READ COMMITTED`:** `docs/reports/codex-cloud/codex-d2b-mini-report.md:10-35` và `codex-d2b-report.md:10-20` (`REPORTED`).
- **Mâu thuẫn hiện hành giữa xóa dòng `include_in_research = true` và giữ hồ sơ luyện tập:** ghi nhận tại `docs/CURRENT_STATE.md:63`, `docs/specs/BUSINESS_RULES.md:55`, `docs/plans/2026-11-26-backend-d1.md:224`, `codex-d2b-mini-report.md:24-28`.

### `INFERRED`
- Trong Đ1 baseline, `withdraw_consent` chỉ xóa dòng `include_in_research = true` vì thiết kế giả định bảng `turn_results` chứa xen kẽ lượt luyện tập (`false`) và nghiên cứu (`true`), chưa tính đến trường hợp trên lớp thí điểm mọi lượt sau khi có phiếu đồng ý đều mang `include_in_research = true` nên xóa dòng đó sẽ làm mất luôn dòng đại diện của `export_practice_rows`.
- Trong `resolve_temp_student` (`20261126000200_rpc-giang-vien.sql:350-369`), thứ tự khóa đang là `p_temp_id` trước rồi `p_target_id` (không sắp theo thứ tự UUID), tiềm ẩn rủi ro deadlock lý thuyết nếu 2 lệnh ghép chéo nhau chạy đồng thời (dù xác suất thực tế thấp do `is_temp` chỉ ghép một chiều).

### `UNKNOWN`
- Toàn bộ chính sách nghiệp vụ xung quanh vòng đời consent (xóa hẳn vs hạ cờ khi rút đồng ý, dữ liệu CSV đã xuất trước khi rút, có cho phép cấp lại đồng ý hay không, mốc hiệu lực với lượt offline lịch sử) **chưa được PO / nhóm nghiên cứu quyết định**.

---

## Consequences

### Tích cực (khi áp dụng thiết kế đồng bộ khóa `students`)
- Đảm bảo tính nhất quán tuần tự giữa ghi kết quả, rút đồng ý, đánh dấu phiếu D8 và ghép tên tạm: không thể ghi `include_in_research = true` sau khi `withdraw_consent` đã commit.
- Dùng `students` làm điểm khóa duy nhất hoạt động cả khi học viên chưa có dòng `consents`.

### Đánh đổi
- Mọi thao tác sửa `consents` (kể cả D8 và các script quản trị đặc quyền về sau) đều bắt buộc đi qua RPC hoặc tuân thủ đúng quy ước khóa `students` trước khi ghi.
- Cần giữ thứ tự khóa nhất quán (`class_sessions` → `students` → `stations`) để **giảm thiểu mạnh nguy cơ deadlock** giữa các RPC tuân thủ thứ tự đó *(lưu ý: không loại bỏ tuyệt đối mọi deadlock nếu có truy vấn ghi trực tiếp ngoài RPC, cập nhật đa dòng, khóa ngoại `FOR KEY SHARE`, khóa index/unique hoặc thao tác quản trị đồng thời)*.

### Rủi ro còn tồn tại (`AS-IS` tại `668b7ce` & Giả thuyết cần điều tra)
- **Race condition ghi kết quả vs rút đồng ý (P0 — `REPORTED` Đ2B chưa có trong workspace):** `handlers.ts:748` đọc consent ngoài giao dịch ghi → có thể ghi `include_in_research = true` sau khi học viên đã rút đồng ý.
- **Upsert trực tiếp `consents` ở D8 (`api-supabase.js:1382-1384`):** không khóa `students` và đặt `withdrawn_at: null`, có thể vô tình cấp lại đồng ý và làm lộ lại dòng mang cờ `include_in_research = true` bị ghi sai trước đó.
- **Mất hồ sơ luyện tập khi rút đồng ý (`AS-IS`, chờ PO chốt `POL-01`):** `withdraw_consent` (`20261126000200_rpc-giang-vien.sql:430-432`) xóa vật lý dòng `turn_results` vốn đang được `export_practice_rows` đọc chung.
- **Giả thuyết thay đổi thuộc tính lớp ảnh hưởng consent (`SUSPECTED RISK` — `INV-04` trong `docs/BACKLOG.md`):** `has_research_consent(student_id)` phụ thuộc `classes.under18` và `include_in_research` phụ thuộc `classes.kind <> 'thuong'`. Việc chỉ khóa dòng `students` không khóa dòng cha `classes`; nếu giảng viên sửa `classes.kind` hoặc `classes.under18` (hiện `authenticated` có policy `FOR ALL` trên `classes`) đồng thời với ghi kết quả/consent, phép tính consent có thể quan sát trạng thái lớp không nhất quán.

---

## Evidence

- `supabase/migrations/20261126000100_lop-hoc.sql:118-124, 188-206` (bảng `consents` và hàm `has_research_consent`)
- `supabase/migrations/20261126000200_rpc-giang-vien.sql:330-434, 523-545, 617-625` (`resolve_temp_student`, `withdraw_consent`, `export_practice_rows`, `export_research_rows`)
- `supabase/functions/station/handlers.ts:747-773` (đọc `has_research_consent` tách khỏi `POST turn_results`)
- `web/instructor/js/api-supabase.js:1362-1388` (`markConsentSubmitted` upsert trực tiếp `consents` với `withdrawn_at: null`)
- `docs/reports/codex-cloud/codex-d2b-mini-report.md:10-35` và `codex-d2b-report.md:10-43` (`REPORTED`)

---

## Open questions

1. **PO / Nhóm nghiên cứu (BẮT BUỘC chốt trước khi hoàn thiện chính sách dữ liệu):**
   - Khi rút đồng ý (`withdraw_consent`), hệ thống **xóa vật lý** dòng `turn_results` có `include_in_research = true`, hay **giữ dòng luyện tập (Thông tư 19)** và chỉ loại khỏi nghiên cứu (hạ cờ / xóa dữ liệu nghiên cứu riêng)?
   - Xử lý thế nào với dữ liệu nghiên cứu đã được giảng viên xuất CSV trước thời điểm rút đồng ý?
   - Có cho phép **cấp lại đồng ý** sau khi đã rút không? Nếu có, các lượt trước đó có được tính lại vào nghiên cứu hay chỉ áp dụng cho lượt mới?
   - **Mốc hiệu lực** áp dụng cho lượt tập offline lịch sử (tập trước khi rút nhưng gửi lên máy chủ sau khi rút, hoặc ngược lại): tính theo thời điểm tập (`recorded_at`) hay thời điểm máy chủ ghi nhận (`received_at`)?
   - Chính sách lưu trữ/xóa định kỳ dữ liệu lớp dưới 18 tuổi và cách xử lý retry UUID của bản ghi đã bị xóa (liên hệ ADR-0003).
2. **Kỹ thuật:** Sau khi PO chốt chính sách `POL-01`, cần đánh giá/rà soát dữ liệu lịch sử (nếu có), chuẩn hóa thứ tự khóa UUID trong `resolve_temp_student` để giảm thiểu nguy cơ deadlock hai chiều, và điều tra giả thuyết cập nhật `classes.kind`/`classes.under18` ảnh hưởng consent (`INV-04`).
