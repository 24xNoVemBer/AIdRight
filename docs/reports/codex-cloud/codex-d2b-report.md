> **Metadata lưu trữ:** Bản lưu báo cáo Codex Cloud do Owner cung cấp ngày 26/11/2026.
> **Trạng thái đối chiếu workspace `668b7ce`:** **`REPORTED — Codex Cloud, chưa có trong workspace và chưa lên GitHub `main`.** Đường dẫn đã căn lại theo cây mã hiện nay. Số dòng gốc chỉ có ý nghĩa lịch sử, xem bản nguyên văn bằng Git tại `3bb3d1f`.

---

# AIdRight — Backend Đ2B

**Trạng thái cuối · DONE — đã sửa và kiểm chứng trên Supabase local**

## Mốc 1 · Phạm vi

- Tiếp tục từ ca tái hiện đã xác minh ở Đ2B-mini. RPC ghi sẽ tự đọc và tính cờ nghiên cứu sau khi khóa học viên, với thứ tự khóa của Đ2A. Edge sẽ dùng cờ do RPC trả về.
- D8 hiện upsert `consents` trực tiếp và có thể cấp lại đồng ý. Đưa thao tác này qua RPC khóa `students` trước khi ghi phiếu. Giữ cách ghi phiếu và chính sách rút đồng ý hiện tại làm baseline kỹ thuật.
- Kiểm thử local hai thứ tự ghi/rút, hai ca đóng buổi Đ2A, quyền RPC và retry qua Edge.

## Mốc 2 · Giao dịch và quyền

- RPC ghi khóa buổi → học viên → trạm như Đ2A. Sau khi lấy khóa học viên, RPC dùng câu lệnh riêng để đọc consent và loại lớp trong giao dịch, rồi ghi và trả cờ `include_in_research`. Đã loại tham số cờ cũ khỏi RPC và lần đọc trước ở Edge. Khóa chính UUID, đối chiếu danh tính khi retry và mã lỗi đóng buổi vẫn dùng cơ chế Đ2A.
- `withdraw_consent` đã lấy `FOR UPDATE` trên `students`. RPC mới cho D8 cũng lấy `FOR UPDATE` trên cùng học viên trước khi ghi phiếu hoặc cấp lại, đồng thời kiểm tra lớp và chủ lớp. Quyền ghi trực tiếp bảng `consents` của các role trình duyệt đã được thu hồi, quyền đọc theo RLS vẫn áp dụng. `resolve_temp_student` đã khóa các học viên liên quan trước khi tính cờ nên không cần đổi trong batch này. Các lệnh quản trị đặc quyền vẫn cần tuân thủ quy trình dữ liệu riêng.
- RPC ghi vẫn là `SECURITY INVOKER`, chỉ `service_role` có quyền gọi trong các role API. D8 dùng RPC `SECURITY DEFINER` với kiểm tra chủ lớp. Rút đồng ý giữ nguyên hành vi xóa dòng có cờ `true`, làm baseline kỹ thuật tạm thời.

## Mốc 3 · Kiểm thử thực tế

| Kiểm tra local | Kết quả |
|---|---|
| `python3 supabase/tests/station_transaction_checks.py --test-consent` | Đạt cả hai thứ tự khóa. Rút trước thì lượt mới có cờ `false`. Ghi trước thì RPC trả `true` và lượt bị xóa khi rút commit. Xuất nghiên cứu trả 0 dòng sau khi rút ở cả hai ca. Cấp lại cho học viên dưới 18 chờ đúng khóa, ghi đủ hai ngày phiếu và không bật lại cờ lượt cũ. Giảng viên ngoài lớp bị từ chối. |
| `python3 supabase/tests/station_transaction_checks.py` | Đạt 2/2 ca khóa đóng buổi Đ2A, đồng thời xác minh quyền RPC ghi của `anon`, `authenticated` và `service_role`. |
| Tích hợp Edge Function `station` | Đạt 10/10, gồm gửi đồng thời và retry cùng UUID chỉ tạo một dòng, sai buổi hoặc học viên, và giữ lượt trong hàng đợi khi đóng buổi xen giữa. |
| Client chọn lọc | Đạt 2/2 test hàng đợi offline và 2/2 test API consent giảng viên. |

## File thay đổi trong Đ2B

- [Migration `20261126000500_dong-bo-giao-dich-consent.sql`](../../../supabase/migrations/20261126000500_dong-bo-giao-dich-consent.sql) thay chữ ký RPC ghi và thêm RPC gửi phiếu có khóa.
- [Edge handler](../../../supabase/functions/station/handlers.ts) (mốc cũ L762) đọc cờ từ kết quả RPC.
- [API giảng viên](../../../web/instructor/js/api-supabase.js) (mốc cũ L1362) chuyển D8 từ upsert trực tiếp sang RPC. [Test API](../../../web/instructor/test/be-api-supabase.test.mjs)
- [Script kiểm tra giao dịch](../../../supabase/tests/station_transaction_checks.py) cập nhật các ca Đ2A theo chữ ký mới và thêm ca consent. `--audit-consent` vẫn là bí danh của `--test-consent`.
- `BACKEND_D2B_CHECKPOINT.md` ghi các mốc và kết quả.

## Còn mở và bàn giao

- PO cần quyết định chính sách giữ hoặc xóa hồ sơ luyện tập khi rút đồng ý, dữ liệu đã xuất, ý nghĩa của cấp lại đồng ý, chính sách lưu trữ dữ liệu dưới 18 và mốc hiệu lực đối với lượt offline lịch sử. Batch này tính theo consent tại thời điểm ghi, theo baseline hiện có. Các dòng có thể đã bị đánh dấu sai từ trước vẫn cần được đánh giá sau khi có chính sách.
- Baseline xóa dòng nghiên cứu nên UUID của dòng đã xóa không còn để nhận diện retry lịch sử. Batch sau cần chốt hành vi với những lần gửi lại như vậy trước khi thiết kế cơ chế lưu dấu UUID hoặc xử lý dữ liệu lịch sử.
- Migration đã áp dụng trên Supabase local. Khi phát hành cần đưa migration, Edge Function và web giảng viên vào cùng đợt vì RPC ghi đổi chữ ký và D8 dùng RPC mới. Các thay đổi còn ở workspace Cloud dưới dạng uncommitted changes. GitHub và production chưa được cập nhật.
