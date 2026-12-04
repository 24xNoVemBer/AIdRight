# Engineering Checkpoint — `<TASK-ID / Đợt công việc>`

> Dùng cho **Progress Checkpoint** (khi ngắt phiên, `BLOCKED` hoặc chưa qua Owner Acceptance) hoặc **Final Checkpoint** (sau Owner Acceptance — Bước 10 của `docs/engineering/AGENT_WORKFLOW.md`). Dùng đúng nhãn trạng thái `CURRENT_STATE.md`, thang trưởng thành 5 mức của `DEFINITION_OF_DONE.md` và nhãn kiểm thử của `TESTING.md`.

- **Ngày chốt:** `YYYY-MM-DD`
- **Loại checkpoint:** `Progress Checkpoint` | `Final Checkpoint`
- **Audit baseline / Current HEAD / Working tree:** `<baseline hash> / <HEAD hash> / <trạng thái WIP>`
- **Owner acceptance status:** `PENDING` | `CONDITIONALLY_ACCEPTED` | `ACCEPTED`
- **Liên kết:** `<TASK_SPEC / IMPLEMENTATION_PLAN / CODE_REVIEW>`

---

## 1. Task status (Trạng thái công việc)

- **Trạng thái thực thi (`BACKLOG.md`):** `IN_PROGRESS` | `BLOCKED` | `WAITING_OWNER_DECISION` | `WAITING_ACCEPTANCE` | `DONE`
- **Mức trưởng thành đạt được (`DEFINITION_OF_DONE.md`):** `Implemented` | `Local Verified` | `Staging Verified` | `Pilot-ready` | `Production-ready` *(Lưu ý: test bắt buộc bị `SKIPPED`/`NOT RUN` không đạt `Local Verified`)*
- **Tóm tắt ngắn gọn kết quả đạt được so với `TASK_SPEC`:** `...`

## 2. Verified changes (Thay đổi đã xác minh trong workspace)

- Liệt kê ngắn gọn các thay đổi **thực sự tồn tại trong workspace** kèm dẫn chiếu ngắn gọn (không đưa nội dung `REPORTED` từ bên ngoài vào mục này):
  - `...`

## 3. Files affected (Danh sách file bị ảnh hưởng)

| Loại | Đường dẫn file | Tóm tắt thay đổi |
|---|---|---|
| Tạo mới / Sửa / Xóa | `...` | `...` |

## 4. Test commands and results (Lệnh kiểm thử và kết quả thực tế)

| Mức (`TESTING.md`) | Thư mục chạy | Lệnh chính xác | Trạng thái & Số liệu | Ghi chú / Lý do Skip hoặc Block |
|---|---|---|---|---|
| Mức 1–2 | `web/` | `npm test` | `PASS` / `FAIL` / `NOT RUN` | `...` |
| Mức 1–2 | `web/` | `npm run test:app` | `...` | `...` |
| Mức 1–2 | `web/` | `npm run test:instructor` | `...` | `...` |
| PWA | gốc repo | `node web/app/tools/precache.mjs` | `...` | `...` |
| Mức 3 (DB) | gốc repo | `npx supabase@3.4.0 test db` | `...` | `...` |
| Mức 3 (Edge) | gốc repo | `SUPABASE_LOCAL_URL=http://127.0.0.1:54321 node --test web/app/test/be-station-function.test.mjs` | `...` | `...` |

## 5. Remaining risks (Rủi ro và giới hạn còn lại)

- Nêu trung thực các lỗ hổng/edge case chưa xử lý, hạng mục ngoài scope, và các kiểm chứng chưa chạy (ví dụ: Mức 4 thiết bị thật iOS/Android, Supabase Cloud).

## 6. Open decisions (Quyết định đang mở)

- Liệt kê các câu hỏi/chính sách cần Owner, PO, Cố vấn y tế hoặc Nhóm nghiên cứu chốt (kèm mã backlog như `POL-01`, `MED-01`, `SPEC-01` nếu có).

## 7. Next task (Bước tiếp theo đề xuất)

- Đề xuất 1 bước kế tiếp ưu tiên cao nhất theo `docs/BACKLOG.md` và điều kiện tiên quyết trước khi bắt đầu.
