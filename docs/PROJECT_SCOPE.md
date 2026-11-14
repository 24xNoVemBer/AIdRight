# Project Scope / First AIde Vòng 1

**Nguồn:** README và bảng phân công Vinh ngày 10/11/2026. **Mục đích:** khóa phạm vi, tránh Codex tự mở rộng sản phẩm.

## Bối cảnh
First AIde hỗ trợ **luyện tập sơ cứu** thông qua camera, phản hồi bằng âm thanh tiếng Việt và kết quả theo bước. Bản Vòng 1 tập trung vào lỗi thao tác nguy hiểm, không phải hệ thống cứu hộ thời gian thực hay thiết bị y tế.

## Round 1 bắt buộc
1. Web app trên điện thoại: xin quyền camera sau, khung hình ngang ở màn luyện tập, HTTPS.
2. Module Đuối nước trẻ em theo **bản nháp quy trình dự án**; lỗi warning/fatal theo cấu hình; chuyển bước đúng.
3. Bộ phát tín hiệu giả để phát triển độc lập với CV.
4. UI từ Figma: màn khung 01–11 của Vòng 1 (lưu ý khung 00 là style guide), đủ lớn để đọc từ 2 m.
5. Âm thanh hướng dẫn, bíp nhịp và quy tắc ưu tiên phát.
6. Tích hợp với tín hiệu Han, demo một lỗi co giật.
7. Buổi quay dữ liệu có đồng ý; thí điểm 10 lượt, kết quả lưu trên máy; quay video demo 30 giây và 2 phút.

## Không thuộc Round 1
App native offline, bảng quản lý lớp, lớp học thực sự, chứng nhận xác thực, tài khoản học viên production, thương mại hóa, mở đủ 6 module.

## Ràng buộc y khoa
- Hướng dẫn và lời nhắc là **draft**; chưa có cố vấn y tế: không tự cho rằng đã đúng y khoa.
- Giữ cảnh báo *chỉ để luyện tập*, không dùng trong cấp cứu thật; gặp nạn nhân thật gọi 115.
- Nhịp và chu kỳ trong repo là **tham số của bản thiết kế**, phải được cố vấn đánh giá trước phát hành.

## Tiêu chí thành công kỹ thuật
- Đi từ màn đầu đến kết quả bằng mock theo cấu hình, có unit tests và manual smoke.
- Lỗi fatal đi qua `detect → latch → pause → clear → resume same step`; lịch sử lỗi được giữ để chấm Chưa đạt.
- Có ít nhất một kiểm thử trên điện thoại thật qua HTTPS; không tự xác nhận khi chưa chạy.
- Báo cáo khác biệt giữa mock, tích hợp với Han và độ chính xác AI đo được.
