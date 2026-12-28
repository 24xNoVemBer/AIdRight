# YIRLoDT_Reach | Đối chiếu đóng góp

Phạm vi là lịch sử dẫn đến `main` tại `3bb3d1f`, gồm 173 commit, trong đó 132 commit không phải merge. Git ghi nhận 5 chuỗi tên tác giả. Chưa có căn cứ coi đó là 5 thành viên riêng biệt hoặc ghép các bí danh. Không dùng số commit để tính tỷ lệ công việc.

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

[Quy tắc làm việc trong repo](../AGENTS.md) và [hồ sơ bàn giao UI](handoff/ui-v2/README.md) cung cấp bối cảnh bổ sung. Phân công cũ không thay thế xác nhận của thành viên. Với đóng góp ngoài Git, đội nên đối chiếu tài liệu, thiết kế hoặc biên bản có quyền chia sẻ và nêu phần từng người có thể giải thích. Không công bố email, thông tin liên hệ hoặc tên cá nhân bổ sung khi chưa được phép.

Repo có [tài liệu làm việc với AI](agent-tasks/) và [nguồn minh họa](../design/illustrations/codex/prompts.md). Đợt chuẩn bị phỏng vấn ngày 28/12/2026 có Codex hỗ trợ rà soát, viết tài liệu và công cụ kiểm thử. Người review cần kiểm tra diff và kết quả trước khi nhận thay đổi.
