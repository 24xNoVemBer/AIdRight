# Việc 13 — Gói 7: web giảng viên (D0–D8, Đ1)

- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High). Nhánh `ui/web-instructor` (tách từ `ui/d1-tich-hop`). Thư mục: `web/instructor/` (app riêng, desktop 1440×900).
- Đọc `AGENTS.md`, `docs/agent-tasks/quy-uoc-goi-man.md` (áp dụng tương tự, thay `web/app/...goiN` bằng `web/instructor/`), mục 5.2 của kế hoạch `docs/plans/ui-d1-plan.md` (nhánh `ui/plan-d1`), spec phần web giảng viên.
- Nguồn Figma: `design/hifi-ref/figma/mvp-web-giang-vien-outline.txt` và `mvp-web-giang-vien.json`. Token và component: dùng lại `web/app/css/tokens.css`, `components.css`, `js/components/*` (import đường dẫn tương đối, **không sửa**). Cần component mới cho desktop (bảng, thanh bên…) thì dựng trong `web/instructor/`.

## Màn Đ1

| Màn | Figma |
|---|---|
| D0 Đăng nhập, quên mật khẩu | 83:6, 83:25 |
| D2 Danh sách lớp, trống | 83:40, 83:136 |
| D2.1 Chi tiết lớp: thí điểm can thiệp, đối chứng | 83:163, 83:271 |
| D3 Tạo lớp, có học viên dưới 18 | 83:356, 83:450 |
| D4 Buổi học đang chạy, ghép tên tạm | 83:573, 83:685 |
| D5 Học viên | 83:811 |
| D6 Xuất | 83:902 |
| D8 Phiếu đồng ý, xác nhận rút đồng ý, lớp dưới 18 | 83:949, 94:339, 94:442 |

**Không làm** D1 Tổng quan, D7 Ôn lại, D9 Tổ chức (Đ2). Mục thanh bên có nhãn "Đ2" thì hiện như Figma (mờ, không bấm được).

## Hành vi

- **Chưa có máy chủ.** Không làm đăng nhập thật: D0 kiểm tra rỗng rồi vào D2. Dữ liệu từ `web/instructor/js/fixtures.js` qua `web/instructor/js/api.js` (async, sau này thay API thật). Không gọi mạng.
- Router hash giống app (`#/<id>?state=`), mỗi trạng thái Figma mở được bằng `?state=`. Có trang `web/instructor/dev.html` liệt kê mọi màn.
- D4: QR buổi học hiển thị bằng một SVG giả (ô vuông có nhãn "Mã QR"), không thêm thư viện QR. Danh sách lượt tập cập nhật từ fixture theo thời gian (giả lập realtime).
- D6 xuất: tạo file CSV thật trong trình duyệt từ fixture (không cần .xlsx); tên nút, cột đúng Figma.
- Lớp dưới 18: chỉ hiện mã học viên, đúng Figma.
- Không thêm nội dung y khoa, không màu ngoài token.

## Xong khi

- Đủ màn và trạng thái, ảnh 1440×900 trong `web/instructor/docs/` (thêm tham số kích thước cho `tools/shoot.mjs` hoặc viết `web/instructor/tools/shoot.mjs`; không sửa file của app), `web/instructor/docs/check.md` theo quy ước.
- Test trong `web/instructor/test/` chạy được bằng `node --test`; thêm script `test:instructor` vào `web/package.json`.
- Commit lên `ui/web-instructor`: "Gói 7: web giảng viên". Không push.
