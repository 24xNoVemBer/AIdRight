# Việc 11 — Gói 2: module và kỹ năng (A1, A1.1, A1.2, A1.3)

- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High). Nhánh `ui/module-skills` (tách từ `ui/d1-tich-hop`, đã có Gói 1, 3, 4). Thư mục gói: `goi2`.
- Đọc `AGENTS.md`, `docs/agent-tasks/quy-uoc-goi-man.md`, mục 5.1, 5.2 của kế hoạch `docs/plans/ui-d1-plan.md` (nhánh `ui/plan-d1`), spec mục A1, A1.1, A1.2, A1.3 và phụ lục CPR, Cầm máu.

## Màn (id đã có trong `manifest.js`)

| Màn | id | Figma | Hướng |
|---|---|---|---|
| A1 Chi tiết module CPR, Cầm máu | `a1-module` | 76:233, 76:277 | dọc |
| A1.1 Danh sách kỹ năng cấp 1 | `a1-1-ky-nang` | 76:314, 76:357 | dọc |
| A1.2 Thẻ kỹ năng (9 trạng thái) | `a1-2-the-ky-nang` | 76:390, 76:413, 111:818, 111:905, 149:741, 149:763, 149:785, 149:807, 151:753 | dọc |
| A1.3 Cấp 2 quy trình có nhắc | `a1-3-cap-2` | 76:433 | dọc |
| A1.3 Cấp 3 tình huống | `a1-3-cap-3` | 76:451 | dọc |

## Hành vi

- Trang chủ (Gói 1) mở `a1-module?state=<module>`. A1 đọc tiến độ từ store (`getProgress`), hiện cấp, kỹ năng, khoá/mở theo spec ("Cấp 2 mở khi kỹ năng camera chấm đạt 3 lần liên tiếp và kỹ năng tự xác nhận đã xác nhận, cùng biến thể"; "Cấp 3 mở khi đạt cấp 2 một lần").
- Biến thể (đuối nước, người lớn, trẻ em…) chọn đúng như Figma. Khi bắt đầu tập, gọi `ctx.go("b1-dao-cu", { module, cap, variant, skill })`: **bắt buộc truyền `variant` và `skill`** để B4–B6 dùng (hiện B6 tự mặc định `duoi-nuoc` khi thiếu). Đọc `web/app/js/session/steps.js` để dùng đúng tên biến thể, không sửa file đó.
- Kỹ năng tự xác nhận (A1.2): nút "Tôi đã làm được" lưu vào store qua `setProgress`, không mở camera.
- Gói 5 (B7) có nút "Về module" → `a1-module`; giữ đúng id.
- Không làm phần nhãn Đ2 (lịch ôn, "đến hạn ôn").

## Xong khi

- Đủ màn và trạng thái, ảnh trong `web/app/docs/goi2/`, `check.md` theo quy ước.
- Test: điều kiện mở cấp 2, cấp 3; tham số `variant`/`skill` truyền đúng sang `b1-dao-cu`; tự xác nhận lưu vào store.
- Commit lên `ui/module-skills`: "Gói 2: module và kỹ năng". Không push.
