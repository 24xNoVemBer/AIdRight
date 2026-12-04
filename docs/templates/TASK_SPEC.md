# Đặc tả Công việc — `<TASK-ID>: <Tên ngắn gọn>`

- **Ngày lập:** `YYYY-MM-DD`
- **Baseline source code:** `<git commit hash>`
- **Phân tầng quy trình (`AGENT_WORKFLOW.md`):** `Full 10-step` | `Lightweight`
- **Liên kết:** Backlog `<ID>` / Đề bài `docs/agent-tasks/<file>.md` / Kế hoạch `docs/plans/<file>.md`

---

## 1. Objective (Mục tiêu)

Mô tả ngắn gọn kết quả cần đạt được và giá trị kỹ thuật/sản phẩm của task này.

## 2. Problem (Vấn đề cần giải quyết)

- Hiện trạng thực tế (`AS-IS` kiểm chứng từ source code, kèm file & dòng):
- Rủi ro hoặc khoảng trống nếu không xử lý:
- *(Nếu liên quan báo cáo ngoài workspace như Codex Cloud, ghi rõ trạng thái `REPORTED` — chưa có trong workspace).*

## 3. Scope (Phạm vi)

- Danh sách file / thư mục **được phép tạo hoặc sửa**:
  - `...`
- Các phân hệ và hành vi nằm trong phạm vi:
  - `...`

## 4. Non-goals (Ngoài phạm vi)

- Những gì **không làm** trong task này (ví dụ: không sửa `web/vision/*`, không làm tính năng `(Đ2)`, không đổi chính sách consent chưa được duyệt, không deploy Cloud).

## 5. Expected behavior (Hành vi kỳ vọng)

Mô tả hành vi cụ thể cho từng luồng chính và tình huống biên (lỗi mạng, retry trùng UUID, hết hạn QR, lớp `under18`, không phải chủ lớp...).

## 6. Acceptance criteria (Tiêu chí nghiệm thu)

- [ ] Tiêu chí chức năng 1 (đo lường được)
- [ ] Tiêu chí chức năng 2
- [ ] Tiêu chí kiểm thử (`TESTING.md`, 0 test bắt buộc bị `SKIPPED`/`NOT RUN`) và cập nhật tài liệu theo Doc Maintenance Matrix (`AGENT_WORKFLOW.md` mục 7)

## 7. Constraints (Ràng buộc)

- Bảo mật & dữ liệu: zero media egress + phòng vệ payload `<= 64 KiB`, giảm thiểu định danh lớp `under18` (`display_name IS NULL`), RLS 8 bảng, không lộ bí mật hay production credentials (`SECURITY.md`).
- UI/UX (nếu có): bám Figma `0R6q7yDNWMyeBdWrxbrrhP` & `docs/specs/2026-11-14-ui-ux-mvp-design.md`, quy ước `docs/agent-tasks/quy-uoc-goi-man.md`.
- Lưu trữ cục bộ: giữ nguyên `first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`.
- GitHub Protection: không commit thẳng lên `main`, không push/merge khi chưa có yêu cầu của Owner.

## 8. Verification strategy (Chiến lược kiểm chứng)

- **Test-first (nếu là bug / logic backend):** tên test mới phải `FAIL` trước khi sửa và `PASS` sau khi sửa.
- **Lệnh kiểm thử dự kiến (`TESTING.md`):**
  - Mức 1–2 (Node): `cd web && npm test && npm run test:app && npm run test:instructor`
  - PWA precache (nếu sửa `web/app/`): `node web/app/tools/precache.mjs`
  - Mức 3 (nếu đụng DB/Edge): `npx supabase@3.4.0 db reset`, `npx supabase@3.4.0 test db`, chạy `web/app/test/be-station-function.test.mjs` với `SUPABASE_LOCAL_URL`
- **Giới hạn môi trường (nếu có):** ghi rõ phần nào dự kiến `NOT RUN` / `BLOCKED` (ví dụ chưa test thiết bị thật Mức 4).

## 9. Required owner decisions (Quyết định cần Owner phê duyệt)

- [ ] Quyết định 1: `<Mô tả ngắn gọn + các lựa chọn + khuyến nghị>`
- [ ] Quyết định 2 (nếu không có, ghi rõ: `Không có quyết định mở mới — chờ Owner duyệt Spec để sang bước Plan/Implement`).
