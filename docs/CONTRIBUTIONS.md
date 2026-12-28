# YIRLoDT_Reach | Đội ngũ và minh chứng đóng góp

## Phân công dự án

Ba thành viên phụ trách các mảng bổ trợ nhau: AI, phát triển sản phẩm và kinh tế. Bảng dưới mô tả trách nhiệm hiện tại và nhiệm vụ tiếp theo, không khẳng định tất cả đầu việc đã hoàn thành.

| Thành viên | Vai trò chính | Phạm vi phụ trách |
|---|---|---|
| Nguyễn Văn Tuấn Anh | AI & Computer Vision | Nghiên cứu, phát triển thuật toán nhận diện tư thế và phân tích chuyển động; xây dựng phương pháp đánh giá, đo sai số và cải thiện độ ổn định trên thiết bị. |
| Lê Quang Vinh | Phát triển sản phẩm & tích hợp hệ thống — Hardware R&D | Phát triển ứng dụng học viên, web giảng viên và backend; tích hợp Computer Vision vào luồng luyện tập, quản lý dữ liệu và phối hợp hoàn thiện trải nghiệm người dùng. Nghiên cứu mở rộng kit cảm biến: lựa chọn manikin thương mại, phương án tích hợp cảm biến không phá hủy, chi phí kỹ thuật và kế hoạch kiểm chứng. |
| Trần Kiều Minh Dũng | Kinh tế & phát triển thị trường — Hỗ trợ Computer Vision | Phân tích khách hàng và đối thủ, khảo sát nhu cầu, xây dựng mô hình doanh thu, giá và chi phí dự kiến; hỗ trợ nhóm AI chuẩn bị dữ liệu, xây dựng tình huống thử và đối chiếu kết quả khi triển khai kiểm thử. |

**Phạm vi kit:** nghiên cứu phương án mở rộng, chưa phải phần cứng đã chế tạo hoặc tích hợp vào MVP. Xem [lộ trình](ROADMAP.md). Mỗi thành viên cần xác nhận nhiệm vụ và minh chứng thực tế của mình trước khi phỏng vấn.

## Minh chứng để giám khảo đối chiếu

| Mảng | Tài liệu / mã nguồn | Cần chuẩn bị thêm |
|---|---|---|
| Computer Vision | [Mã Vision](../web/vision/), [pipeline CPR](architecture/CPR_PIPELINE.md), [kết quả replay](validation/replay-8s.csv) | Đo trên thiết bị, cách chọn mẫu, trường hợp nhận diện sai hoặc thiếu tín hiệu. |
| Phát triển sản phẩm và hệ thống | [Ứng dụng học viên](../web/app/), [web giảng viên](../web/instructor/), [Supabase](../supabase/), [hướng dẫn chạy thử](SETUP.md), [thiết kế Figma](https://www.figma.com/design/0R6q7yDNWMyeBdWrxbrrhP/?node-id=71-3) | Minh chứng lịch sử triển khai, demo trực tiếp và giải thích luồng từ camera đến phản hồi, lưu kết quả. |
| Kinh tế và hỗ trợ CV | [Định hướng sản phẩm và thị trường](PRODUCT_STRATEGY.md), [phương pháp kiểm chứng](TECHNICAL_VALIDATION.md) | Kết quả khảo sát/phỏng vấn đã thực hiện, giả định giá và chi phí, nhật ký hỗ trợ kiểm thử nếu có. |
| Hardware R&D | [Lộ trình kit](ROADMAP.md) | Tài liệu R&D riêng của nhóm (khi có quyền chia sẻ), phương án lựa chọn thiết bị, dự toán và đề cương kiểm chứng. Chưa có số đo phần cứng trong repo này. |

## Đối chiếu lịch sử Git

Phạm vi là lịch sử dẫn đến `main` tại `3bb3d1f`, gồm 173 commit, trong đó 132 commit không phải merge. Git ghi nhận 5 chuỗi tên tác giả. Các chuỗi tên trong lịch sử Git không nhất thiết là 5 thành viên riêng biệt; không tự ghép bí danh hoặc quy toàn bộ thay đổi cho tác giả merge. Không dùng số commit để tính tỷ lệ công việc.

| Tên hiển thị trong Git | Ví dụ có thể kiểm tra bằng git show | Nội dung quan sát được |
|---|---|---|
| `valentino` | `eb23e28`, `017c5dc` | Quy tắc phát hiện tư thế nhấc và theo dõi chạm cho cầm máu |
| `vinlee15` | `98ea9bd`, `0aec7a2` | Căn chỉnh, đếm ngược CPR, điều hướng quay lại |
| `tanonvioa` | `7e5b360` | Backend và xử lý lượt ngoại tuyến cần giảng viên duyệt |
| Tác giả merge | `03bf4cd`, `3f063d4`, `3bb3d1f` | Đối chiếu hai tên còn lại trực tiếp trong Git. Merge thể hiện tích hợp, không chứng minh tác giả đã viết toàn bộ thay đổi. |

```sh
git shortlog -sn 3bb3d1f
git shortlog -sn --no-merges 3bb3d1f
git log --graph --oneline --decorate --all
git log --oneline 3bb3d1f -- web/vision
git log --oneline 3bb3d1f -- web/app/js/session supabase
git show --stat eb23e28
git blame 3bb3d1f -- web/vision/rate.js
```

[Quy tắc làm việc trong repo](../AGENTS.md) và [hồ sơ bàn giao UI](handoff/ui-v2/README.md) cung cấp bối cảnh bổ sung. Bảng phân công hiện tại không sửa lịch sử Git và không thay thế xác nhận về đầu việc thực tế của từng thành viên. Với đóng góp ngoài Git, đội nên đối chiếu tài liệu, thiết kế hoặc biên bản có quyền chia sẻ và nêu phần từng người có thể giải thích. Không công bố email, thông tin liên hệ hoặc tên cá nhân bổ sung khi chưa được phép.

Repo có [tài liệu làm việc với AI](agent-tasks/) và [nguồn minh họa](../design/illustrations/codex/prompts.md). Đợt chuẩn bị phỏng vấn ngày 28/12/2026 có Codex hỗ trợ rà soát, viết tài liệu và công cụ kiểm thử. Người review cần kiểm tra diff và kết quả trước khi nhận thay đổi.
