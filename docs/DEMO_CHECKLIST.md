# Checklist demo trực tiếp — P-Innovation

[Hướng dẫn giám khảo](../REVIEWER_GUIDE.md) · [Cách chạy](SETUP.md) · [Minh chứng kỹ thuật](TECHNICAL_VALIDATION.md)

Đây là checklist đề xuất để đội tự thực hiện, chưa phải biên bản chạy camera trên thiết bị.

## Trước buổi phỏng vấn

- [ ] Xác nhận commit sẽ trình diễn và đường dẫn GitHub đúng nhánh, mở được khi chưa đăng nhập.
- [ ] Trên đúng thiết bị và mạng dự kiến, chạy ứng dụng, cấp quyền camera, tải mô hình; dùng đạo cụ mô phỏng, không ép trên người.
- [ ] Mở sẵn bài CPR cấp 1 **Ép đúng nhịp** (hoàn thành đủ ba lượt Đặt tay đạt trên cùng hồ sơ và biến thể) và trang Vision kỹ thuật.
- [ ] Kiểm tra vị trí đặt máy, màn hình thực hành ngang, loa, cáp sạc và kết nối. Thử mất khung rồi đưa người vào khung trở lại.
- [ ] Ghi kết quả thực tế bằng [mẫu đo](validation/physical-template.csv): điều kiện, số lần thử, số đo tham chiếu, số đo máy, lỗi và lượt thiếu dữ liệu. Không điền số ước đoán.
- [ ] Mở terminal đã kiểm tra, chạy lệnh replay; chuẩn bị sẵn [bảng CSV](validation/replay-8s.csv) và đường đọc mã.
- [ ] Mỗi thành viên xác nhận nhiệm vụ thật và phần có thể giải thích: [phân công và lịch sử đóng góp](CONTRIBUTIONS.md). Chuẩn bị minh chứng ngoài Git nếu có.
- [ ] Chuẩn bị khách hàng trả tiền, căn cứ nhu cầu, giá dự kiến/cách xác định giá và chi phí đơn vị; phân biệt dữ liệu đã có với giả định trong [định hướng kinh doanh](PRODUCT_STRATEGY.md).
- [ ] Nếu quay video gửi BTC, ghi một lượt chạy thật liền mạch theo yêu cầu của BTC; không trình bày mockup như sản phẩm đã chạy.

## Nếu giám khảo yêu cầu kiểm chứng

| Yêu cầu | Chuẩn bị |
|---|---|
| Chạy với dữ liệu mới | Camera Vision hoặc luồng CPR PWA trên đạo cụ, để giám khảo quan sát phản hồi. |
| Giải thích cách tính | `web/vision/rate.js` → `web/app/js/session/engine.js` → UI; [kiến trúc](architecture/CPR_PIPELINE.md). |
| Đổi tham số | So sánh `node web/tools/replay.mjs` và `node web/tools/replay.mjs --window 6` trên cùng fixture. Không đổi ngưỡng chuyên môn. |
| Kiểm chứng số liệu | [Tám hàng kết quả](validation/replay-8s.csv), phương pháp, hai mẫu thiếu và sai số đếm. |
| Lịch sử làm việc | `git log --graph --oneline --all`, `git show --stat <commit>`. |

## Khi demo gặp trục trặc

Dùng replay để giải thích tầng xử lý tín hiệu nếu camera hoặc model không chạy được; nói rõ đây là tín hiệu đã trích, không phải demo camera. Xem [xử lý sự cố](SETUP.md#4-khi-demo-gặp-lỗi). Không dùng video đã quay hay dữ liệu giả để thay thế yêu cầu chạy trực tiếp của giám khảo.

Chỉ đánh giá trong phạm vi chức năng đã triển khai. Kịch bản lựa chọn–hành động và kit cảm biến là hướng mở rộng; kết quả hiện tại chưa thay thế hướng dẫn của chuyên gia hay kiểm định sơ cứu.
