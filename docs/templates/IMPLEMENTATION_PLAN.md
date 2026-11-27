# Kế hoạch Triển khai — `<TASK-ID>: <Tên ngắn gọn>`

> Dùng cho Bước 4 (`Plan`) của `docs/engineering/AGENT_WORKFLOW.md`. Kế hoạch lớn theo đợt lưu tại `docs/plans/YYYY-MM-DD-<ten>.md`; quy ước cho gói màn hình UI xem kèm `docs/agent-tasks/quy-uoc-goi-man.md`.

- **Ngày lập:** `YYYY-MM-DD`
- **Baseline source code:** `<git commit hash>`
- **Đặc tả liên kết:** `<đường dẫn TASK_SPEC hoặc đề bài trong docs/agent-tasks/>`
- **Mức rủi ro:** `Cao (Full 10-step)` | `Thấp (Lightweight)`

---

## 1. Phạm vi file & Quyền sở hữu

| Thao tác | Đường dẫn file | Mục đích |
|---|---|---|
| Tạo mới | `...` | `...` |
| Chỉnh sửa | `...` | `...` |
| Chỉ đọc / Cấm sửa | `web/vision/*`, `...` | Tham chiếu hợp đồng |

## 2. Các bước thực hiện theo thứ tự

Đánh dấu `- [x]` khi hoàn thành từng bước:

1. - [ ] **Bước 1 — Test-first:** Viết test tái hiện lỗi hoặc khẳng định hợp đồng mới; chạy xác nhận `FAIL`.
2. - [ ] **Bước 2 — Triển khai Backend / Migration / RPC / Edge (nếu có):**
   - Nêu rõ tên migration mới (không sửa ngược migration cũ), thứ tự khóa `FOR UPDATE`, thay đổi RLS/grants.
3. - [ ] **Bước 3 — Triển khai Client / UI (nếu có):**
   - Nêu rõ thay đổi `web/app/` hoặc `web/instructor/`; nếu sửa `web/app/`, thêm bước chạy `node web/app/tools/precache.mjs`.
4. - [ ] **Bước 4 — Xác minh thực tế (`TESTING.md`):** Chạy toàn bộ lệnh kiểm thử liên quan và ghi nhận kết quả trung thực.
5. - [ ] **Bước 5 — Đồng bộ tài liệu (Doc Maintenance Matrix):** Cập nhật các file đánh dấu ở mục 4 bên dưới.

## 3. Lưu ý Giao dịch, Tương thích & Rollback (cho task Backend / API)

- **Thứ tự khóa & Race condition cần tránh:** `...`
- **Tương thích client ↔ server:** Có yêu cầu triển khai cùng đợt giữa migration, Edge Function và web/PWA không?
- **Chiến lược khôi phục (Rollback / Reset local):** `...`

## 4. Checklist Doc Maintenance Matrix (`AGENT_WORKFLOW.md` mục 7)

Đánh dấu các tài liệu bắt buộc cập nhật trong task này:
- [ ] `docs/CURRENT_STATE.md`
- [ ] `docs/architecture/DATABASE_SCHEMA.md`
- [ ] `docs/architecture/API_CONTRACTS.md`
- [ ] `docs/architecture/BACKEND_ARCHITECTURE.md`
- [ ] `docs/architecture/DATA_FLOW.md`
- [ ] `docs/adr/` (tạo ADR mới hoặc cập nhật)
- [ ] `docs/engineering/TESTING.md`
- [ ] `docs/BACKLOG.md`

## 5. Cổng phê duyệt Owner (Bước 5)

- **Trạng thái duyệt:** `PENDING` | `APPROVED`
- **Ghi chú / Điều chỉnh từ Owner:** `...`
