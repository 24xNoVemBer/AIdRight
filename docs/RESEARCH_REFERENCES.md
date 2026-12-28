# Cơ sở kỹ thuật và nguồn tài nguyên

## Tham khảo đã đối chiếu ngày 28/12/2026

- [American Heart Association, 2025, Part 12 – Resuscitation Education Science](https://pubmed.ncbi.nlm.nih.gov/41122895/). Mục 6.1 bàn về thiết bị phản hồi trong huấn luyện CPR. Đây là cơ sở để nghiên cứu cách phản hồi cho người học, không xác nhận hiệu quả của AIdRight hoặc các ngưỡng trong app.
- [Bazarevsky và cộng sự, 2020, BlazePose](https://arxiv.org/abs/2006.10204). Cơ sở về theo dõi tư thế trên thiết bị. Không dùng kết quả của bài báo làm FPS, độ chính xác hay độ trễ của MVP.
- [Google AI Edge, Pose Landmarker cho web](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web). Phân biệt điểm khớp đầu ra của mô hình với nhịp và lỗi do [mã AIdRight](architecture/CPR_PIPELINE.md) suy ra.

## Phạm vi quyền sử dụng

Repo công khai nhưng không có LICENSE cấp dự án tại mốc `3bb3d1f`. [Hướng dẫn GitHub về giấy phép](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository). Nếu các chủ sở hữu đồng thuận cho phép tái sử dụng rộng rãi, có thể cân nhắc MIT cho **phần mã tự viết** sau khi xác nhận quyền của từng bên. Chưa áp dụng giấy phép mới.

| Thành phần | Thông tin tìm được | Việc cần xác minh trước khi phân phối rộng |
|---|---|---|
| MediaPipe và model Pose | [pose.js](../web/vision/pose.js) ghim Tasks Vision 0.10.14 và model float16 bản 1, tải từ mạng | Kiểm tra điều khoản của thư viện và trọng số riêng. Không đóng gói lại model trong bản này. |
| Font và biểu tượng | [Hồ sơ thiết kế](../design/hifi/final/assets/SOURCES.md) ghi Be Vietnam Pro theo OFL 1.1 | Kiểm tra thông báo bản quyền và bản OFL tương ứng với các tệp WOFF2 đang phân phối. |
| Thư viện nhúng | [Mã QR](../web/app/js/components/qr-encoder.js) giữ thông báo MIT. [Supabase JS](../web/instructor/vendor/supabase-js.mjs) có nhãn phiên bản | Kiểm tra nguồn bản bundle, thành phần đi kèm và các thông báo cần giữ. License dưới .agents chỉ áp dụng cho thành phần tương ứng. |
| Ảnh, giọng đọc và bản mẫu | Có [prompt minh họa](../design/illustrations/codex/prompts.md), [âm thanh tiếng Việt](../web/app/audio/vi/) và ảnh trạng thái giao diện | Xác nhận quyền hình, giọng đọc và quyền dùng bên ngoài. Ảnh kiểm thử không chứng minh sản phẩm đã nhận dạng đúng. |
| Dữ liệu | [Nhãn](../kill_test_1/labels.csv) và [tín hiệu đã trích](../web/vision/test/) có trong Git. README cũ ghi nguồn thử gồm video hướng dẫn bên thứ ba | Kiểm tra quyền dùng và chia sẻ tín hiệu dẫn xuất. Không kèm video gốc, không suy diễn đã được phép dùng dataset bên ngoài. |

Không có video demo thực được xác nhận trong cây mã chính. Không dùng hình concept phần cứng, thiết kế Figma hoặc clip do AI tạo để thay cho thử nghiệm thiết bị.
