# Báo cáo Independent Code Review — `<TASK-ID / PR / Nhánh>`

> Thực hiện theo chuẩn tại `docs/engineering/CODE_REVIEW.md`. Reviewer phải kiểm chứng trực tiếp trên diff và source code workspace.

- **Ngày review:** `YYYY-MM-DD`
- **Reviewer:** `<Tên / Vai trò>`
- **Phạm vi review:** Commit/Diff `<hash hoặc phạm vi file>`, đối chiếu với `<TASK_SPEC / Plan>`

---

## 1. Cổng kiểm tra Auto-Reject (`docs/engineering/CODE_REVIEW.md` mục 2)

- [ ] Không sửa `web/vision/*` và không dùng/đóng gói `kill_test_1/clips*` hay ảnh mặt người thật.
- [ ] Không lộ `service_role`, QR token, station token, mật khẩu hay production credentials; không rò rỉ `display_name` cho `under18 = true`.
- [ ] Không xóa test, skip vô cớ, làm yếu assertion, hay coi test bắt buộc bị `SKIPPED`/`NOT RUN` là đạt.
- [ ] Không tự ý đổi API contract, lược đồ DB/RLS/RPC, chính sách consent, nội dung y khoa, chạy `db reset` chưa duyệt, tự cài/tải gói (`npx`/dependency) hoặc chữ UI chưa có nguồn khi chưa có Owner Approval.
- [ ] Mọi kết quả test đều có lệnh + thư mục chạy + kết quả thực tế; không đánh đồng `Local Verified` với `Staging Verified` / `Pilot-ready` / `Production-ready`.
- [ ] Không trộn lẫn nội dung `REPORTED` (Codex Cloud) thành `AS-IS`.
- [ ] Tuân thủ GitHub Protection; giữ nguyên định danh `first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`; đã chạy `precache.mjs` (nếu sửa `web/app/`).

> Nếu bất kỳ ô nào **KHÔNG ĐẠT** → đặt Verdict là **`REJECT`** và ghi rõ chi tiết ở mục 2.

---

## 2. Danh sách phát hiện (Findings)

| Mức độ | File & Dòng | Mô tả vấn đề | Yêu cầu khắc phục |
|---|---|---|---|
| `Blocker` / `Major` / `Minor` / `Nit` | `path/to/file:L10-L20` | `...` | `...` |

*(Nếu không có phát hiện nào, ghi rõ: `Không có phát hiện Blocker/Major/Minor`.)*

---

## 3. Kiểm chứng lệnh Test & Doc Maintenance Matrix

- **Kiểm tra báo cáo test của tác giả:**
  - Lệnh đã đối chiếu / chạy lại: `<lệnh>` → `PASS` | `FAIL` | `SKIPPED` | `NOT RUN` | `BLOCKED`
  - Mức kiểm thử đạt được (`TESTING.md`): `Mức 1` / `Mức 2` / `Mức 3` (`Mức 4: NOT RUN`)
- **Doc Maintenance Matrix (`AGENT_WORKFLOW.md` mục 7):**
  - Đã cập nhật đủ các tài liệu bắt buộc? `Đạt` | `Thiếu: <liệt kê file>`

---

## 4. Kết luận (Verdict)

- **Kết luận:** `APPROVE` | `REQUEST CHANGES` | `REJECT`
- **Tóm tắt điều kiện để sang Bước 9 (Owner Acceptance):** `...`
