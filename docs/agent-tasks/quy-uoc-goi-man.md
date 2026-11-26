# Quy ước chung cho các gói màn (Gói 1 trở đi)

Áp dụng cho mọi agent dựng màn Đ1. Đọc cùng `AGENTS.md` và đề bài gói của mình.

## Nguồn

- Giao diện: `web/app/css/tokens.css`, `web/app/css/components.css`, component trong `web/app/js/components/` (Gói 0). Mẫu màn: `design/hifi/final/screens/`.
- Chữ, luồng, node id: Figma xuất sẵn ở `E:/Project/First_AIde/design/hifi-ref/figma/` (đọc `mvp-app-outline.txt` trước, cần chi tiết thì `mvp-app.json`). Ảnh low-fi: `E:/Project/First_AIde/design/hifi-ref/lowfi/`. Không dùng MCP figma.
- Hành vi: `docs/specs/2026-11-14-ui-ux-mvp-design.md` mục 5 và phụ lục.
- Vỏ app (Gói 0b): `web/app/js/core/` (router, store, storage), `web/app/js/screens/manifest.js`, `web/app/js/fixtures/`.

## Được sửa gì

- **Chỉ** file thuộc gói mình: `web/app/js/screens/<gói>/**`, `web/app/css/screens/<gói>.css`, `web/app/js/fixtures/<gói>.js`, `web/app/test/<gói>-*.test.mjs`, `web/app/docs/<gói>/**`, và phần riêng của gói ghi trong đề bài.
- **Không sửa** `tokens.css`, `components.css`, `js/components/*`, `js/core/*`, `manifest.js` của gói khác. Cần thêm hay đổi component thì dựng tạm trong thư mục gói mình và ghi đề xuất vào `web/app/docs/<gói>/check.md` mục "Đề xuất cho Gói 0".
- Không sửa `web/vision/*`, `web/serve.py`.
- Chạy `node web/app/tools/precache.mjs` sau khi thêm file để cập nhật danh sách offline.

## Chữ và nội dung

- Chữ trên màn lấy **nguyên văn** từ Figma/spec. Chuỗi không có nguồn thì không tự đặt: dùng chuỗi gần nhất có thật và ghi vào `check.md` mục "Chữ chưa có nguồn".
- Không thêm nội dung y khoa ngoài spec. Không emoji, không glyph thay icon, không màu ngoài token.
- Màn nhãn Đ2 không làm.

## Mỗi màn

- Đăng ký đúng `id` đã có trong `manifest.js`. Hỗ trợ tham số `?state=` cho mọi trạng thái Figma, dữ liệu mẫu đặt trong `fixtures/<gói>.js`.
- Đúng kích thước: dọc 390×844, ngang 844×390. Vùng chạm ≥ 44, chữ ≥ 4.5:1, mọi nút có nhãn trình đọc màn hình.
- Chụp bằng `node web/app/tools/shoot.mjs <gói>` → `web/app/docs/<gói>/<id>-<state>.png`.
- `web/app/docs/<gói>/check.md`: bảng từng màn × trạng thái, node Figma, điểm lệch so với ảnh low-fi/hi-fi, kết quả `impeccable detect`, kết quả test.

## Xong khi

- `cd web && npm test && npm run test:app` qua hết, không lỗi console khi mở từng màn.
- Commit lên nhánh của gói, thông điệp ghi trong đề bài. Không push, không merge.
- Trả lời ngắn bằng tiếng Việt: đã làm màn nào, còn gì chưa chắc.
