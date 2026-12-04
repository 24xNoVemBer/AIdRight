# Điều tra Lỗi & Phân tích Nguyên nhân Gốc (RCA) — `<BUG-ID>`

> Bắt buộc dùng cho Bước 2 (`Diagnose`) khi xử lý bug tái hiện được hoặc lỗ hổng bảo mật/concurrency (`docs/engineering/AGENT_WORKFLOW.md`). **Nguyên tắc:** Tái hiện → Viết test `FAIL` trước → Phân tích nguyên nhân gốc → Xin duyệt (nếu rủi ro cao) → Sửa → Test `PASS`.

- **Ngày phát hiện:** `YYYY-MM-DD`
- **Baseline source code:** `<git commit hash>`
- **Mức độ nghiêm trọng:** `Blocker` | `Major` | `Minor`
- **Phân hệ ảnh hưởng:** `DB/RLS` | `RPC` | `Edge Function` | `App PWA` | `Web Giảng viên`

---

## 1. Triệu chứng & Hành vi kỳ vọng

- **Hành vi thực tế (Observed):** Mô tả ngắn gọn, kèm thông báo lỗi/HTTP status/SQLSTATE thực tế.
- **Hành vi kỳ vọng (Expected):** Dẫn chiếu đúng mục trong spec, `API_CONTRACTS.md` hoặc `SECURITY.md`.

## 2. Các bước tái hiện tối thiểu (Minimal Reproduction)

- **Môi trường:** Node / Docker / Supabase local / trình duyệt / chế độ (`fixtures` hoặc `live`).
- **Bước tái hiện:**
  1. `...`
  2. `...`
  3. Kết quả quan sát được: `...`

## 3. Bằng chứng Test-First (BẮT BUỘC trước khi sửa)

- **File & tên test mới:** `<đường dẫn file test>` — `<tên test>`
- **Lệnh chạy trước khi sửa:** `<lệnh cụ thể>`
- **Kết quả trước khi sửa:** `FAIL` — `<tóm tắt lỗi assertion khớp đúng triệu chứng>`

## 4. Phân tích Nguyên nhân Gốc (Root Cause Analysis — RCA)

- **Nguyên nhân trực tiếp (Direct Cause):** Chỉ rõ file, hàm và dòng code gây lỗi (ví dụ `supabase/functions/station/handlers.ts:754-773`).
- **Nguyên nhân hệ thống (Systemic Cause):** Tại sao lỗi xảy ra? (ví dụ: thiếu khóa dòng giữa 2 thao tác, thiếu kiểm tra quyền bảng, thiếu validate schema, lỗi đồng bộ hàng đợi offline...).
- **Bất biến bị vi phạm:** (RLS / `under18` / idempotency / zero media egress / consent / hợp đồng API...).

## 5. Phương án khắc phục & Phạm vi ảnh hưởng

- **Hướng sửa đề xuất:** Ngắn gọn, chỉ xử lý đúng nguyên nhân gốc, không mở rộng scope.
- **File cần sửa:** `...`
- **Rủi ro phụ / Tương thích cần lưu ý:** `...`
- **Cần Owner Approval trước khi sửa?** `Có` (nếu đụng DB/RLS/RPC/Edge/Contract/Consent) | `Không` (bug UI cô lập)

## 6. Xác minh sau sửa (Điền sau Bước 7)

- **Kết quả chạy lại test mới:** `PASS` (`<lệnh>`)
- **Kết quả kiểm thử hồi quy (`TESTING.md`):** `...`
- **Tài liệu đã đồng bộ:** `...`
