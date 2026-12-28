# AIdRight | Hướng dẫn giám khảo

**Điểm nên kiểm tra đầu tiên** là cách một chuỗi chuyển động trở thành lời nhắc tiếng Việt. Có thể tái lập phần tính nhịp mà không cần camera, sau đó kiểm tra riêng khả năng nhận diện trên thiết bị.

## Nếu có một phút

1. Xem [hai trạng thái giao diện và bảng tính năng](README.md). Hình minh họa dùng dữ liệu mẫu.
2. Mở [kết quả đủ 8 đoạn](docs/validation/replay-8s.csv). Đoạn 04 quá ngắn, đoạn 06 mất trạng thái hoạt động ở cuối. Hai dòng này vẫn thuộc mẫu số.
3. Mở [bộ đo](web/vision/rate.js) tại `RateMeter._update`, rồi [máy phiên](web/app/js/session/engine.js) tại `onFrame`. Mô hình trả về điểm khớp. Đội dùng xử lý tín hiệu và quy tắc để quyết định phản hồi.

## Minh chứng và chuẩn bị phỏng vấn

- [Biên bản tái kiểm tra mã nguồn](docs/reports/2026-12-28-review-verification.md): kết quả chạy lại, các phép thử chưa thực hiện.
- [Checklist demo trực tiếp](docs/DEMO_CHECKLIST.md): thiết bị, số đo, phương án dự phòng và lịch sử Git.
- [Figma – MVP ứng dụng](https://www.figma.com/design/0R6q7yDNWMyeBdWrxbrrhP/?node-id=71-3): bản thiết kế, không thay thế ứng dụng chạy thật. Có thể cần quyền truy cập của chủ file.

## Chạy tại chỗ

Ở thư mục gốc, dùng Node 24 cho hai lệnh đầu, Python 3.12 cho lệnh cuối.

```sh
node web/tools/replay.mjs
node --test web/tools/session-flow.test.mjs
python web/serve.py 8123 web
```

| Địa chỉ trên máy chạy server | Cách kiểm tra |
|---|---|
| `http://localhost:8123/app/` | Chọn CPR cấp 1. Với hồ sơ mới, đạt **Đặt tay đúng chỗ** 3 lần liên tiếp trong cùng biến thể để mở **Ép đúng nhịp**. Căn chỉnh, chờ đếm ngược, quan sát lời nhắc khi tập trên đạo cụ. |
| `http://localhost:8123/vision/demo.html` | Chờ báo sẵn sàng rồi chọn **Mở camera**. Kiểm tra điểm cổ tay, `active`, `count`, `rate_bpm` và `zone`. Đây là màn kỹ thuật. |
| `http://localhost:8123/instructor/?api=fixtures` | Giao diện giảng viên với dữ liệu mẫu. Không dùng để kết luận đã đồng bộ lớp thật. |

**Nếu thời gian ngắn, mở trang Vision trước** để kiểm tra model và camera mà không phải mở khóa lộ trình. Hai lệnh Node kiểm tra tín hiệu lưu sẵn và tín hiệu tổng hợp. Chỉ phiên camera thật mới kiểm tra được khâu nhận diện trên thiết bị. [Xử lý sự cố](docs/SETUP.md) · [Thử thay tham số mà không sửa mã](docs/architecture/CPR_PIPELINE.md).

## Đối chiếu khi đánh giá

| Câu hỏi | Tìm ở đâu |
|---|---|
| Mô hình nào, tải ở đâu, dùng dữ liệu gì? | [createVision](web/vision/pose.js), [sơ đồ và chỉ số](docs/architecture/CPR_PIPELINE.md) |
| Vì sao có độ trễ? | [Cửa sổ đo và điều kiện cập nhật](web/vision/rate.js), [quy trình đo trên thiết bị](docs/TECHNICAL_VALIDATION.md) |
| Cầm máu dùng AI không? | [Theo dõi cảm ứng](web/app/js/session/touch-hold.js) và [quyết định thiết kế](docs/adr/0007-cam-mau-khong-dung-ai-d1.md) |
| Kết quả được lưu thế nào? | [Store](web/app/js/core/store.js), [luồng lớp học](docs/architecture/DATA_FLOW.md) |
| Ai đã thay đổi phần nào? | [Phân công, minh chứng và lịch sử theo module](docs/CONTRIBUTIONS.md). Chạy `git log --graph --oneline --all` và `git show --stat <mã-commit>` trong bản Git. |
| Ai trả tiền và mô hình kinh doanh thế nào? | [Định hướng sản phẩm và kế hoạch kiểm chứng thị trường](docs/PRODUCT_STRATEGY.md). Chưa xác nhận giá bán, chi phí hay doanh thu trên mỗi khách hàng. |
| Hướng mở rộng kit và người phụ trách? | [Phân công R&D](docs/CONTRIBUTIONS.md) và [lộ trình](docs/ROADMAP.md). Chưa có đo kiểm phần cứng trong repo. |
| Còn thiếu bằng chứng gì? | [Phép thử và giới hạn](docs/TECHNICAL_VALIDATION.md), [lộ trình](docs/ROADMAP.md) |

**Giới hạn quan trọng** · Một kết quả “đạt” trong app không chứng minh chất lượng CPR. Có nhánh chấm điểm cho phép thiếu mẫu nhịp. Chưa xác nhận độ sâu, độ hồi, chất lượng thổi hoặc hiệu quả đào tạo. Đánh giá bằng manikin có cảm biến và đo độ trễ trên điện thoại còn ở trạng thái **Pending Physical Validation**.
