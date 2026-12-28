> **Metadata lưu trữ:** Bản lưu báo cáo Codex Cloud do Owner cung cấp ngày 26/11/2026.
> **Trạng thái đối chiếu workspace `668b7ce`:** **`REPORTED — Codex Cloud, chưa có trong workspace và chưa lên GitHub `main`.** Đường dẫn đã căn lại theo cây mã hiện nay. Số dòng gốc chỉ có ý nghĩa lịch sử, xem bản nguyên văn bằng Git tại `3bb3d1f`.

---

# AIdRight — Backend Đ2A

**Trạng thái cuối · DONE**

## Mốc 1 · Nguyên nhân và phương án

- Edge Function đọc trạng thái buổi khi xác thực mã trạm, rồi gửi một yêu cầu PostgREST khác để ghi `turn_results`. RPC `end_class_session` khóa dòng buổi bằng `FOR UPDATE`. Lệnh ghi hiện tại chỉ tham chiếu buổi bằng khóa ngoại, nên trạng thái có thể đổi thành `da-xong` sau khi Edge đã xác thực và trước khi ghi.
- Phương án tối thiểu là RPC ghi chỉ dành cho `service_role`. RPC khóa dòng buổi, kiểm tra lại buổi, học viên và trạm rồi chèn trong cùng giao dịch. Edge giữ kiểm tra schema, cách tính đồng ý và hợp đồng retry Đ1. Mã HTTP khi mất hiệu lực tiếp tục là `401 station_closed` để app giữ lượt offline.

## Mốc 2 · Đã tái hiện trên Supabase local

- Test mới cho yêu cầu đi qua xác thực, sau đó đưa buổi và trạm về trạng thái đã đóng ngay trước lệnh ghi. Mã cũ trả `201`, trong khi hợp đồng cần `401 station_closed`. Test thất bại đúng tại chỗ này.

## Mốc 3 · Đã áp dụng bản sửa local

- RPC `record_station_result` khóa và kiểm tra trạng thái buổi bằng `FOR SHARE`, xung đột với `FOR UPDATE` của `end_class_session`. RPC giữ khóa tới cuối giao dịch và kiểm tra học viên thuộc lớp, trạm thuộc buổi và trạm còn mở trước khi chèn. PostgreSQL vẫn dùng khóa chính của lượt để phân xử các lần gửi trùng. Edge giữ quy tắc trả `200` cho lượt đã có cùng buổi và học viên.
- RPC dùng `SECURITY INVOKER`. Trong các role API, chỉ `service_role` có quyền gọi. Chính sách RLS và RPC đóng buổi hiện có được giữ nguyên.

### File thay đổi trong Đ2A

- [Migration `20261126000400_khoa-buoi-khi-ghi-ket-qua.sql`](../../../supabase/migrations/20261126000400_khoa-buoi-khi-ghi-ket-qua.sql) thêm RPC ghi có khóa và quyền thực thi riêng.
- [handlers.ts](../../../supabase/functions/station/handlers.ts) (mốc cũ L769) chuyển thao tác ghi của trạm sang RPC và trả `401 station_closed` khi đóng thắng khóa.
- [be-station-function.test.mjs](../../../web/app/test/be-station-function.test.mjs) (mốc cũ L534) thêm ca đóng buổi xen giữa xác thực và ghi. Test cũng kiểm tra sai học viên, gửi đồng thời cùng UUID và retry.
- `BACKEND_D2A_CHECKPOINT.md` ghi lại các mốc và kết quả.

## Mốc 4 · Kiểm thử và bàn giao

- **Tích hợp `station` local đạt 10/10.** Sau bản sửa, ca đóng xen giữa trả `401 station_closed`, không tạo dòng mới và giữ đúng UUID và mã buổi trong hàng đợi khi thử lại. Hai yêu cầu đồng thời cùng UUID nhận một `201` và một `200`. Lần retry tiếp theo nhận `200`, với đúng một dòng trong DB. Sai buổi trả `409` và sai học viên trả `404`.
- **Kiểm tra khóa bằng hai kết nối PostgreSQL đạt 2/2.** Dùng `pg_blocking_pids` để xác nhận kết nối thứ hai thực sự chờ khóa. Khi giảng viên giữ khóa trước, giao dịch ghi bị từ chối sau commit và DB có 0 lượt. Khi trạm giữ khóa trước, kết quả được commit một lần rồi giao dịch đóng buổi hoàn tất. Ca kiểm tra khóa trực tiếp dùng script tạm ngoài repo. Test xen giữa được lưu trong bộ tích hợp.
- **Kiểm tra offline chọn lọc đạt 2/2.** Hàng đợi còn sau khi mở lại client. Lượt của buổi gốc và các mục cũ thiếu mã buổi được giữ khi mở buổi khác. Kiểm tra quyền hiệu lực xác nhận `anon` và `authenticated` không gọi được RPC. `git diff --check` đạt.
- **Tình trạng backend.** Migration và Edge Function đã được kiểm chứng trên Supabase local. Thay đổi Đ2A nằm trong workspace dưới dạng uncommitted changes. Production và GitHub chưa được cập nhật.

## Còn mở và đề xuất cho đợt sau

- Việc đọc trạng thái đồng ý nghiên cứu vẫn nằm ngoài giao dịch ghi. Cần chốt chính sách giữ hoặc xóa bản ghi luyện tập khi rút đồng ý trước khi xử lý tình huống ghi đồng thời với rút đồng ý.
- Lượt offline của buổi đã đóng vẫn nằm trên thiết bị. Quy trình đối soát cho giảng viên thuộc đợt phát triển riêng.
