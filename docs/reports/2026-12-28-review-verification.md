# Biên bản tái kiểm tra — hồ sơ phỏng vấn AIdRight

**Mốc kiểm tra:** 28/12/2026 (giờ Việt Nam). Nhánh `review/p-innovation-2027`, bắt đầu từ `3bb3d1f8ac57c7605e744d3093adda23ddcdccac`. Đây là lượt kiểm tra lại gói ZIP được chủ dự án cung cấp, không phải kiểm định y tế hay kiểm toán bảo mật.

[README](../../README.md) · [Hướng dẫn giám khảo](../../REVIEWER_GUIDE.md) · [Audit ban đầu](2026-12-28-review.md)

## Kết luận

Repo phù hợp để trình bày MVP và rà soát mã nguồn với giám khảo, nếu đội có phiên demo thực tế trên thiết bị. Tính năng, nguồn mã, điều kiện chạy và các phép đo nhỏ có thể đối chiếu. Chưa đủ bằng chứng để kết luận hiệu quả đào tạo, độ chính xác ngoài tập phát triển hoặc khả năng sẵn sàng triển khai.

Lượt rà soát này giữ những thay đổi hữu ích có sẵn trong ZIP, bổ sung vị thế sản phẩm CV-first, lộ trình kit tùy chọn, checklist demo, và kiểm thử tự động đối chiếu chính xác hai bảng CSV công bố. Không thay thuật toán Vision, logic chấm điểm, hợp đồng API, schema hay kiến trúc MVP.

## Kết quả thực thi

Môi trường: Linux x86_64, Node.js 24.24.0, npm 11.21.3, Python 3.12.16; không cài thêm dependency hoặc bật backend.

| Lệnh / nhóm | Kết quả |
|---|---|
| `npm --prefix web run test:all` | 351 qua, 0 lỗi, 1 bỏ qua trong tổng 352 test. 14 Vision, 285 App, 43 Instructor, 9 Tools. |
| Test bỏ qua | Một test gồm 6 tình huống Edge Function station, do chưa cấu hình Supabase local. |
| `python web/tools/smoke.py` | PASS: các đường vào app, instructor, vision, shared; 221 URL precache. |
| `node web/tools/replay.mjs` | 6/8 đoạn có BPM hoạt động cuối đoạn; 6/8 sai số không quá 5 bpm; MAE 2,97 bpm trên 6 đoạn đo được. |
| `node web/tools/replay.mjs --window 6` | 5/8 đoạn có số, 4/8 sai số không quá 5 bpm; MAE 4,08 bpm trên 5 đoạn đo được. |
| Test CSV mới | Hai kết quả CLI trùng khớp bảng CSV lưu trong repo; test so sánh nội dung sau khi chuẩn hóa xuống dòng. |
| `python kill_test_1/cpr_rate.py selftest` | PASS: năm tín hiệu tổng hợp, sai số lớn nhất 0,14 bpm; không phải đo camera. |
| `sha256sum -c docs/validation/checksums.txt` | 12/12 kiểm tra khớp. |
| `git diff --check` và `git fsck --full` | PASS. |

Mọi phép replay dùng fixture cổ tay đã trích, không đọc video gốc. Cả tám đoạn đều có số đếm thấp hơn nhãn. Chỉ số MAE không bao gồm các trường hợp không đo được. Đọc [phương pháp và dữ liệu đầy đủ](../TECHNICAL_VALIDATION.md).

## Các việc chủ đội cần xác nhận

1. Tập dượt và đo trên thiết bị thật, không dùng tín hiệu giả như camera. Xác nhận các trường hợp mất nhận diện, phản hồi và nhịp đếm thiếu.
2. Hoàn thiện minh chứng khảo sát người dùng và phân công từng thành viên bằng dữ liệu thật; repo không xác nhận danh tính hay vai trò ngoài lịch sử Git.
3. Cần chuyên gia duyệt nội dung và tiêu chí đánh giá, cũng như quy tắc xử lý khi thiếu tín hiệu; chưa đo được lực, độ sâu hoặc độ hồi bằng camera.
4. Chưa chạy lại backend live, trình duyệt thực, âm thanh, offline trọn phiên, kiểm định manikin hoặc cài đặt từ máy sạch. Chưa xác nhận quyền truy cập Figma bên ngoài, render GitHub hoặc giấy phép chung. Chủ repo cần duyệt trước khi công bố.
5. Không đưa bộ clip riêng, khóa, dữ liệu người dùng hoặc kết quả chưa đo vào kho công khai. Chỉ đưa nhánh review lên sau khi đội duyệt.

Xem [checklist demo](../DEMO_CHECKLIST.md) để chuẩn bị trên đúng thiết bị.

## Kiểm tra cuối — hoàn thiện phân công và định hướng kinh doanh

Bổ sung bảng phân công ba thành viên theo định hướng của đội, vai trò nghiên cứu kit, tài liệu [định hướng thị trường](../PRODUCT_STRATEGY.md) và đường đọc tương ứng cho giám khảo. Các đầu việc R&D, kiểm chứng thị trường và hỗ trợ đánh giá CV là phạm vi phụ trách, không phải tuyên bố đã thực hiện đầy đủ. Không gán bí danh Git cho thành viên khi chưa xác nhận.

- Chạy lại toàn bộ test web: **351 qua, 0 lỗi, 1 bỏ qua** (Supabase local).
- HTTP smoke: **221 URL precache**, PASS; SHA-256: **12/12**, PASS.
- Kiểm tra liên kết nội bộ và nhất quán tên thành viên trong các tài liệu cập nhật, `git diff --check`, `git fsck --full`: PASS.
- Không sửa mã runtime, Vision, backend, API hoặc dữ liệu kiểm thử. Các giới hạn về thiết bị thật, backend live, kết quả khảo sát và phần cứng vẫn như biên bản trên.
