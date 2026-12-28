> **Metadata lưu trữ:** Bản lưu báo cáo Codex Cloud do Owner cung cấp ngày 26/11/2026.
> **Trạng thái đối chiếu workspace `668b7ce`:** **`REPORTED — Codex Cloud, chưa có trong workspace và chưa lên GitHub `main`.** Đường dẫn đã căn lại theo cây mã hiện nay. Số dòng gốc chỉ có ý nghĩa lịch sử, xem bản nguyên văn bằng Git tại `3bb3d1f`.

---

# Báo cáo gia cố backend AIdRight Đ1

| Mục | Nội dung |
|---|---|
| Ngày | 26/11/2026 |
| Phạm vi | Quyền ghi PostgreSQL, hợp đồng ghi kết quả của trạm, đồng bộ offline theo buổi |
| Môi trường xác minh | Supabase CLI 3.4.0, PostgreSQL 17, Edge Runtime và Node 24 trên Cloud local |
| Trạng thái | Đã triển khai trong checkout, áp dụng migration local và kiểm thử với dữ liệu mẫu |

## 1. Phân tích và thực hiện

Sol phụ trách migration và kiểm thử quyền, xác thực dữ liệu tại Edge Function và hàng đợi client. Phần tích hợp kiểm tra luồng qua API ứng dụng, bổ sung xử lý khi C4 chưa lưu được lượt, cập nhật hợp đồng API và tạo lại manifest ngoại tuyến.

### Quyền ghi PostgreSQL

- **Trước khi sửa.** Role `authenticated` có quyền `TRUNCATE` trên `consents`. Quyền ở mức bảng này nằm ngoài kiểm tra từng dòng của RLS. Giảng viên cũng có quyền ghi trực tiếp vào các cột trạng thái và QR của `class_sessions`. [RLS ban đầu](../../../supabase/migrations/20261126000110_rls.sql) (mốc cũ L13)
- **Cách sửa.** Migration thu hồi `TRUNCATE`, `REFERENCES` và `TRIGGER` đối với `PUBLIC`, `anon` và `authenticated` trên tám bảng nghiệp vụ. Giảng viên trực tiếp chèn lịch với ba cột `class_id`, `kind` và `scheduled_on`. Database đặt mặc định `chua-bat-dau`. Bắt đầu buổi, đổi QR và kết thúc buổi vẫn dùng RPC kiểm tra chủ lớp. Web giảng viên đã bỏ cột `status` khỏi yêu cầu tạo lịch. [Migration](../../../supabase/migrations/20261126000300_gioi-han-quyen-ghi.sql) · [Tạo lịch](../../../web/instructor/js/api-supabase.js) (mốc cũ L971)

### Hợp đồng ghi kết quả tại trạm

- **Trước khi sửa.** Một kết quả có thể mang thêm trường JSON ngoài hợp đồng miễn là vừa giới hạn kích thước. Máy chủ cũng có thể lấy loại lượt từ cờ `isTest` do trình duyệt gửi. [Test tích hợp](../../../web/app/test/be-station-function.test.mjs) (mốc cũ L475)
- **Cách sửa.** Edge Function đọc tối đa 64 KiB của toàn thân yêu cầu, kiểm tra `sessionId` và loại trường ở mọi cấp của `SessionResult`. Nó trả `400` cho dữ liệu sai cấu trúc, `409 session_mismatch` khi mã buổi khác buổi đã xác thực của trạm, và `413` khi vượt kích thước. `is_test` lấy từ loại buổi trong DB. Một ID đã ghi chỉ được xác nhận là gửi trùng khi cùng buổi và cùng học viên. Các nhãn hiển thị được giữ dưới dạng chuỗi ngắn, tối đa 256 ký tự. Đây là kiểm tra hợp đồng cấu trúc và kiểu dữ liệu. [Edge Function](../../../supabase/functions/station/handlers.ts) (mốc cũ L619) · [Schema kết quả](../../../supabase/functions/station/result-schema.ts)

### Đồng bộ offline và lỗi lưu trên thiết bị

- **Trước khi sửa.** Hàng đợi lọc theo lớp, còn API ghi theo mã trạm hiện tại. Lượt tập chưa gửi có thể đi theo buổi kiểm tra mới của cùng lớp. Một số đường ghi storage cũng báo thành công khi chỉ ghi được vào bộ nhớ tạm. [Client trạm](../../../web/app/js/screens/goi6/station-remote.js) · [Storage](../../../web/app/js/core/storage.js)
- **Cách sửa.** App giữ buổi và học viên của lượt từ khi mở C4, rồi dùng cùng UUID cho các lần gửi lại. Hàng đợi chỉ gửi khi trạm thuộc buổi gốc. Mục của buổi khác và dữ liệu cũ thiếu mã buổi vẫn nằm trên thiết bị để đối soát. Các thao tác thêm, sửa và dọn hàng đợi được tuần tự hóa trong một cửa sổ và giữa các tab khi trình duyệt có Web Locks. Lượt offline được xác nhận đã lưu khi thao tác ghi bền thành công. C4 bổ sung thông báo kỹ thuật “Chưa lưu được kết quả.” và nút “Thử lại” khi thao tác lưu thất bại. [Gửi và xếp hàng](../../../web/app/js/screens/goi6/station-remote.js) (mốc cũ L243) · [Ghi bền](../../../web/app/js/core/storage.js) (mốc cũ L210) · [Luồng C4](../../../web/app/js/screens/goi6/c4-luot-tap.js) (mốc cũ L271)

## 2. Kiểm thử và kết quả

| Kiểm tra | Kết quả | Phạm vi |
|---|---:|---|
| pgTAP trên Supabase local | 107/107 | 44 kiểm tra schema và RLS, 63 kiểm tra RPC. Thêm kiểm tra quyền hiệu lực, cột được phép chèn và tạo lịch đúng chủ lớp. |
| `npm run test:app` | 68/68 | Có cả 9 kiểm tra Edge Function trên Supabase local. Bộ test bao gồm yêu cầu sai buổi, sai cấu trúc, gửi trùng, dữ liệu quá lớn và thử lưu lại từ C4. |
| `npm run test:instructor` | 15/15 | API giảng viên, luồng tạo lịch với giá trị mặc định, fixtures và các kiểm tra giao diện hiện có. |
| `npm test` | 14/14 | Bộ kiểm tra Vision có sẵn trong repo. |
| Giảng viên gọi API thật | Đạt | Tài khoản mẫu tạm đăng nhập, tạo lớp và lịch, bắt đầu buổi, đổi QR và kết thúc buổi. |
| Client → Edge Function → PostgreSQL | Đạt | Mô phỏng mất mạng lúc gửi. Mở lại đúng buổi gửi thành công và ghi đúng `class_session_id`. Mở buổi kiểm tra khác cùng lớp giữ lượt tập cũ trong hàng đợi và DB chưa có dòng cho lượt đó. |

Hai kiểm tra đầu cuối chạy trên dịch vụ local với dữ liệu thử tạm. Ca offline dùng client thật với lỗi mạng được mô phỏng tại bước gửi. Bộ kiểm tra C4 dùng DOM shim. Camera trên thiết bị thật và môi trường production nằm ngoài kết quả xác minh này.

## 3. Lưu ý khi phát hành

1. Phát hành migration, web giảng viên, Edge Function và PWA trong cùng cửa sổ nâng cấp. Web cũ còn gửi `status` lúc tạo lịch. PWA cũ gửi kết quả thiếu `sessionId`. Sau khi cập nhật, xác nhận hai trình duyệt đã tải bản mới trước khi mở buổi. [Migration](../../../supabase/migrations/20261126000300_gioi-han-quyen-ghi.sql) · [Hợp đồng API](../../plans/2026-11-26-backend-d1.md) · [Manifest](../../../web/app/precache.json)
2. Đồng bộ các lượt đang chờ khi buổi gốc còn mở và trước khi nâng cấp trạm. Sau nâng cấp, các mục cũ thiếu mã buổi hoặc thuộc buổi đã đóng cần đối soát. Tải lại app giữ hàng đợi trên cùng thiết bị, còn mã trạm chỉ nằm trong bộ nhớ phiên. Người dùng cần mở lại trạm hợp lệ của buổi gốc để gửi tiếp. [Hàng đợi](../../../web/app/js/screens/goi6/station-remote.js) (mốc cũ L473)

## 4. Các việc tiếp theo

- **Giao dịch ghi kết quả và đồng ý nghiên cứu.** Kiểm tra phiên, kiểm tra phiếu và ghi kết quả vẫn diễn ra qua nhiều yêu cầu. Cần chốt chính sách lưu hồ sơ luyện tập khi rút đồng ý rồi kiểm tra tình huống đóng buổi hoặc rút đồng ý đồng thời với ghi kết quả. [Ghi kết quả](../../../supabase/functions/station/handlers.ts) (mốc cũ L757) · [Rút đồng ý](../../../supabase/migrations/20261126000200_rpc-giang-vien.sql) (mốc cũ L396)
- **Chỉnh sửa nghiệp vụ và hiệu năng.** Việc tạo lớp, danh sách học viên và lịch vẫn là ba yêu cầu riêng. Đổi học viên sau khi đã gửi vẫn cần thao tác phía máy chủ. Roster còn truy vấn từng phiếu đồng ý và các lệnh xuất cần được thử với dữ liệu lớn hơn giới hạn phân trang. [Tạo lớp](../../../web/instructor/js/api-supabase.js) (mốc cũ L899) · [Đổi học viên](../../../web/app/js/screens/goi6/station-api.js) (mốc cũ L1241) · [Roster](../../../supabase/functions/station/handlers.ts) (mốc cũ L380)
- **Đối soát hàng đợi.** Phiên bản này giữ mục chưa đủ thông tin trên thiết bị. Quy trình cho giảng viên giải quyết các mục đó, hoặc loại một mục không hợp lệ đang chặn lượt gửi tiếp theo của cùng buổi, vẫn cần thiết kế. [Thử gửi lại](../../../web/app/js/screens/goi6/station-remote.js) (mốc cũ L473)
