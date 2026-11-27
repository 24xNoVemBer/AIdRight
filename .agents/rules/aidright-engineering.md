# AIdRight — Antigravity Workspace Pointer Rule

> **Nguồn quy tắc duy nhất:** [AGENTS.md](../../AGENTS.md). File này chỉ là con trỏ mỏng cho môi trường Antigravity, không sao chép hay ghi đè `AGENTS.md`.

- **Đọc có chọn lọc trước khi làm:** chỉ đọc `AGENTS.md`, `docs/CURRENT_STATE.md` và **đúng tài liệu liên quan đến task hiện tại** trong `docs/` (không mặc định nạp toàn bộ thư mục `docs/`).
- **Source of truth:** chỉ kết luận trạng thái hệ thống từ source code thực tế trong workspace (`git rev-parse --short HEAD`, `git status -sb`); không coi báo cáo ngoài workspace (`REPORTED`) là code đã triển khai.
- **Quy trình theo rủi ro (`docs/engineering/AGENT_WORKFLOW.md`):** thay đổi database, RLS, RPC, Edge Function, concurrency, consent, API contract hoặc kiến trúc bắt buộc đủ 10 bước, có Independent Reviewer và dừng xin **Owner Approval** trước khi code hoặc chạy `db reset`.
- **Ranh giới bảo vệ:** không sửa `web/vision/*`; không đọc/dùng `kill_test_1/clips*`; không dùng production credentials ở local/test; không tự cài/tải package (`npx`), skill, dependency hay thay đổi Git history/branch/commit/push/PR khi chưa có yêu cầu rõ ràng của Owner.
- **Đồng bộ tài liệu:** sau mọi thay đổi backend, cập nhật tài liệu liên quan theo *Doc Maintenance Matrix* trong `docs/engineering/AGENT_WORKFLOW.md` mục 7.
