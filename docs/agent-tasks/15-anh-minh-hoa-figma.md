# Việc 15 — Thay hình tự vẽ bằng ảnh minh hoạ Figma

- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High). Nhánh `ui/anh-minh-hoa` (tách từ `ui/d1-tich-hop`).
- Đọc `AGENTS.md`, `docs/agent-tasks/quy-uoc-goi-man.md`.

## Vấn đề

Figma dùng **ảnh minh hoạ** (fill IMAGE) cho đạo cụ và các khung minh hoạ. Các gói trước không có file ảnh nên tự vẽ icon/SVG thay thế (ví dụ B1 dùng icon búp bê, gối, thú bông thay cho ảnh Figma). Ảnh đã được xuất:

- Ảnh: `E:/Project/First_AIde/design/hifi-ref/figma/images/*.png` (22 hình vẽ, không có ảnh người thật).
- Bảng ánh xạ: `E:/Project/First_AIde/design/hifi-ref/figma/images-map.json` (file → node Figma → màn).

| Màn | Figma | Ảnh |
|---|---|---|
| A0 Chào 1/3, 2/3, 3/3 | 76:6, 76:19, 76:32 | 542bdfdec5, d199c7cb05, 34c8604feb |
| A0c Quyền camera | 76:71 | 5c17f3483b |
| A1.2 thẻ kỹ năng (9 trạng thái) | 76:390, 76:413, 111:818, 111:905, 149:741, 149:763, 149:785, 149:807, 151:753 | xem bảng ánh xạ |
| A2 trống | 77:207 | 9be1af98fa |
| A3.4 Mở chế độ trạm | 77:471 | 070f01aafa |
| B1 CPR: búp bê, gối, thú bông | 79:6 | 3980547558, f90765e995, d2aa7b7163 |
| B1 Cầm máu: khăn, áo/vải | 79:29 | 92e979e300, 8ae2545955 |
| B2 Đặt máy CPR, Cầm máu | 79:50, 79:67 | 95d3ef27b9, 1d654e24e8 |
| B3 Xoay ngang | 79:113 | b03e8ec771 |

## Làm

1. Chép ảnh vào `web/app/assets/illustrations/`, đặt tên có nghĩa (ví dụ `b1-bup-be.webp`, `a0-chao-1.webp`). Thu nhỏ để app nhẹ: rộng tối đa gấp 2 khung hiển thị, chuyển WebP bằng `ffmpeg` (đã cài sẵn), giữ nền trong suốt. Ghi tổng dung lượng vào `check.md`.
2. Thay hình tự vẽ ở đúng các màn trên bằng `<img>` (hoặc mở rộng component `Illustration` để nhận ảnh). Kích thước, bo góc, nền khung theo Figma (`mvp-app.json`). Chữ mô tả hình (nếu có) chỉ để ở `alt`, không hiện thành chú thích. Ảnh thuần trang trí cạnh chữ đã đủ nghĩa (đạo cụ B1) dùng `alt=""`.
3. Được sửa: file màn của Gói 1, 2, 3, 5 liên quan, `js/components/illustration.js`, `js/components/pictogram.js` nếu cần, CSS màn tương ứng, test liên quan. Không sửa `web/vision/*`.
4. **Không** dùng 5 ảnh nền camera B4/B6 trong Figma (không có trong thư mục, đừng tự xuất).
5. Chạy `node web/app/tools/precache.mjs`, chụp lại mọi màn bị ảnh hưởng (`shoot.mjs`), đặt ảnh trước/sau vào `web/app/docs/anh-minh-hoa/`.

## Xong khi

- `cd web && npm test && npm run test:app && npm run test:instructor` qua hết.
- `web/app/docs/anh-minh-hoa/check.md`: từng màn, ảnh dùng, ảnh trước/sau, dung lượng.
- Commit lên `ui/anh-minh-hoa`: "Thay hình tự vẽ bằng ảnh minh hoạ Figma". Không push.
