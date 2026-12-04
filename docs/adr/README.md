# Architectural Decision Records (ADR) — AIdRight

**Nguồn sự thật baseline:** Git commit `668b7ce` trên nhánh `main` (Baseline Backend Đ1 — PR #11).  
**Cập nhật lần cuối:** 2026-11-26.

Bộ tài liệu này tái dựng (reconstruct) các quyết định kiến trúc cốt lõi của backend và luồng đồng bộ trạm AIdRight từ source code thực tế tại `668b7ce`, spec thiết kế và các báo cáo bàn giao/Codex Cloud. Không quyết định nghiệp vụ hay chính sách đồng ý nghiên cứu nào chưa được PO phê duyệt bị tự ý chốt trong các ADR này.

---

## 1. Quy ước trạng thái ADR

Mỗi ADR và từng cơ chế bên trong sử dụng thống nhất các nhãn sau:

| Nhãn | Ý nghĩa |
|---|---|
| `RECONSTRUCTED` | Quyết định được tái dựng hồi tố từ source code và tài liệu lịch sử, không phải ADR được ký duyệt trước khi viết code. |
| `AS-IS` | Cơ chế đang thực sự tồn tại và chạy trong source code workspace tại commit `668b7ce`. **Không đồng nghĩa đã được PO phê duyệt vĩnh viễn.** |
| `PARTIAL` | Đã triển khai một phần ở `668b7ce` nhưng còn khoảng trống kỹ thuật, lỗi phân quyền hoặc race condition đã biết. |
| `REPORTED — Codex Cloud` | Cơ chế/bản sửa chỉ xuất hiện trong 4 báo cáo Codex Cloud (`docs/reports/codex-cloud/`), **chưa tồn tại trong workspace `668b7ce` và chưa lên `main`**. |
| `PROPOSED` | Đề xuất kỹ thuật hoặc giá trị tạm thời đang chờ xác nhận chính thức. |
| `APPROVED` | Đã được chốt trong spec sản phẩm/UI (`docs/specs/`) hoặc hợp đồng dữ liệu Đ1 (`docs/plans/2026-11-26-backend-d1.md`). |
| `UNKNOWN` | Chưa có đủ bằng chứng hoặc chưa có quyết định chính thức từ PO / Owner / Cố vấn y tế. |

> **Quy tắc quản trị ADR:** Việc Owner đồng ý giữ hướng kiến trúc (architecture direction) **không** tự động chuyển ADR sang trạng thái đã triển khai (`implemented`), đã kiểm chứng (`verified`) hay đã nghiệm thu implementation — chỉ được cập nhật trạng thái thực thi khi có source code thực tế trong workspace và bằng chứng kiểm thử tương ứng (`docs/engineering/DEFINITION_OF_DONE.md`).

---

## 2. Quy ước phân tách Rationale

Mục **Rationale** trong mỗi ADR luôn tách rõ 3 mức độ tin cậy để tránh suy diễn lịch sử thành sự thật:

- **`EVIDENCED`:** Lý do được ghi nhận trực tiếp trong spec, kế hoạch triển khai, bình luận code hoặc hành vi ràng buộc rõ ràng trong `668b7ce` (bắt buộc kèm đường dẫn file/dòng).
- **`INFERRED`:** Lý do kỹ thuật suy luận hợp lý từ cấu trúc code/nền tảng hiện có nhưng không có tài liệu ghi rõ lý do chọn lựa ban đầu.
- **`UNKNOWN`:** Lý do lựa chọn hoặc chính sách nghiệp vụ không xác định được từ kho mã nguồn và tài liệu hiện có; cần PO / Owner xác nhận.

---

## 3. Mục lục ADR

| ID | Tiêu đề | Trạng thái (`668b7ce`) | Liên hệ Codex Cloud (`REPORTED`) |
|---|---|---|---|
| [ADR-0001](./0001-supabase-postgresql-architecture.md) | Kiến trúc Supabase/PostgreSQL & Edge Function `station` cho máy trạm không tài khoản | `RECONSTRUCTED` · `AS-IS` | Chưa có thay đổi kiến trúc tổng thể; Đ1 Hardening–Đ2B bổ sung RPC và validation |
| [ADR-0002](./0002-rls-and-authorization-boundaries.md) | Phân quyền RLS theo chủ lớp, `SECURITY DEFINER` RPC & cô lập `service_role` | `RECONSTRUCTED` · `PARTIAL` (`AS-IS`) / `REPORTED — Codex Cloud` | Đ1 Hardening (`000300`) & Đ2B (`000500`) thu hồi quyền bảng và ghi trực tiếp |
| [ADR-0003](./0003-uuid-based-idempotency.md) | Chống trùng kết quả bằng UUID phía client (`SessionResult.id` → `turn_results.id`) | `RECONSTRUCTED` · `PARTIAL` (`AS-IS`) / `REPORTED — Codex Cloud` | Đ1 Hardening bổ sung đối chiếu `student_id` & `sessionId`; Đ2B nêu rủi ro UUID đã xóa |
| [ADR-0004](./0004-atomic-station-result-recording.md) | Ghi kết quả tại trạm: đa yêu cầu PostgREST (`AS-IS`) vs RPC nguyên tử có khóa | `RECONSTRUCTED` · `PARTIAL` (`AS-IS`) / `REPORTED — Codex Cloud` | Đ2A (`000400`) & Đ2B (`000500`) thay bằng RPC `record_station_result` có `FOR SHARE`/`FOR UPDATE` |
| [ADR-0005](./0005-consent-transaction-locking.md) | Khóa giao dịch đồng ý nghiên cứu (`consents`) & tranh chấp ghi/rút | `RECONSTRUCTED` · `PARTIAL` (`AS-IS`) / `REPORTED — Codex Cloud` | Đ2B-mini (audit) & Đ2B (`000500`) đồng bộ đọc/ghi consent dưới khóa `students` + RPC D8 |
| [ADR-0006](./0006-offline-queue-strategy.md) | Chiến lược hàng đợi offline FIFO trên thiết bị (`first-aide-db`) | `RECONSTRUCTED` · `PARTIAL` (`AS-IS`) / `REPORTED — Codex Cloud` | Đ1 Hardening đổi lọc sang `sessionId`, thêm Web Locks, sửa cờ ghi bền & cảnh báo C4 |
| [ADR-0007](./0007-cam-mau-khong-dung-ai-d1.md) | Cầm máu không dùng AI ở Đ1: đồng hồ giữ ép, đo nhấc tay bằng cảm ứng màn hình | `APPROVED` (04/12/2026) · chờ nghiệm thu trên `cam-mau/khong-ai` | Không liên quan |

---

## 4. Liên kết tài liệu liên quan

- Trạng thái thực tế hệ thống: [`docs/CURRENT_STATE.md`](../CURRENT_STATE.md)
- Kiến trúc backend, lược đồ CSDL & luồng dữ liệu: [`docs/architecture/BACKEND_ARCHITECTURE.md`](../architecture/BACKEND_ARCHITECTURE.md), [`docs/architecture/DATABASE_SCHEMA.md`](../architecture/DATABASE_SCHEMA.md), [`docs/architecture/DATA_FLOW.md`](../architecture/DATA_FLOW.md)
- Luật nghiệp vụ & trạng thái phê duyệt: [`docs/specs/BUSINESS_RULES.md`](../specs/BUSINESS_RULES.md)
- Báo cáo Codex Cloud (tham chiếu lịch sử, chưa có trong workspace): [`docs/reports/codex-cloud/`](../reports/codex-cloud/)
