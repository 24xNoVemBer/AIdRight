# Skills dự án AIdRight

Các gói dưới đây nằm trong `.agents/skills/<skill>/` của checkout `handoff/20261127`. Nội dung upstream được đối chiếu với archive tại SHA cố định. Giấy phép nằm cạnh từng skill.

| Skill | Trạng thái | Nguồn · commit |
|---|---|---|
| `supabase` | INSTALLED | [supabase/agent-skills](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase) · `c9be0e931b7930f7d02126d04774d904c381e7d7` |
| `supabase-postgres-best-practices` | INSTALLED | [supabase/agent-skills](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices) · `c9be0e931b7930f7d02126d04774d904c381e7d7` |
| `systematic-debugging` | INSTALLED | [obra/superpowers](https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7/skills/systematic-debugging) · `22f0b463e7a5e579904dd6211a520321035526f7` |
| `test-driven-development` | INSTALLED | [obra/superpowers](https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7/skills/test-driven-development) · `22f0b463e7a5e579904dd6211a520321035526f7` |
| `verification-before-completion` | INSTALLED | [obra/superpowers](https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7/skills/verification-before-completion) · `22f0b463e7a5e579904dd6211a520321035526f7` |
| `security-best-practices` | INSTALLED | [openai/skills](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/security-best-practices) · `49f948faa9258a0c61caceaf225e179651397431` |
| `gh-fix-ci` | SKIPPED | Phạm vi hiện tại là Supabase local và không có tác vụ GitHub Actions. |
| `skill-installer`, `skill-creator` | SKIPPED | Hai skill hệ thống không có trong catalog được cung cấp cho phiên này. Dùng archive đã duyệt để cài vào thư mục dự án. |

## Cách dùng và kiểm chứng

- Lead nạp `supabase` khi xử lý local stack/Edge và `supabase-postgres-best-practices` khi phân tích SQL, quyền hoặc khóa. Chỉ nạp `security-best-practices` cho review bảo mật được yêu cầu, chọn reference JS phù hợp. Phần SQL và Deno dùng thêm Foundation của AIdRight.
- Terra nạp TDD khi có lỗi cần sửa, `systematic-debugging` khi tìm nguyên nhân, và `verification-before-completion` khi ghi nhận kết quả. Luna chỉ nhận đường dẫn skill liên quan tới việc đang làm.
- Đã đọc header, workflow và kiểm kê nội dung trước khi cài. Các gói này không cần cài package để đọc. Script tùy chọn `find-polluter.sh` cần Bash và npm khi chủ động sử dụng. Đã kiểm tra script bằng cách đọc mã. Quy trình setup dùng bản archive đã đối chiếu.
- Luna High đã đọc trực tiếp `verification-before-completion/SKILL.md` theo đường dẫn giao việc và áp dụng quy tắc lấy bằng chứng mới. Native catalog của phiên hiện tại chưa liệt kê sáu skill. Kiểm tra discovery qua app-server/CLI bị chặn bởi vùng state chỉ đọc. Vì vậy dùng đường dẫn `.agents/skills/<skill>/SKILL.md` để nạp rõ ràng trong phiên này. Discovery tự động ở task Cloud mới chưa được kiểm chứng. Task mới cần checkout hoặc snapshot chứa các tệp này.
- Ưu tiên `AGENTS.md`, Engineering Foundation và phạm vi Owner duyệt. Áp dụng test-first cho thay đổi mới và bảo toàn WIP trước đó. Gợi ý xóa code của TDD, ghi môi trường vào log của debugging, và gợi ý MCP, PAT, advisor hoặc tự tạo migration qua `db pull` chỉ là hướng dẫn upstream. Dùng migration tiến, Supabase local và log đã lọc thông tin xác thực theo Foundation.
- Ba skill riêng về kiểm chứng, đồng bộ hợp đồng và bàn giao được hoãn. Foundation, ADR và các script hiện có đã mô tả đủ quy trình cho batch này.
