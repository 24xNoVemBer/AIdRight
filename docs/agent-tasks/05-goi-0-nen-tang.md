# Việc 05 — Gói 0: nền tảng PWA, token và component dùng chung

- Người giao: Claude (điều phối, review).
- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High).
- Đọc `AGENTS.md` trước. Mọi quy tắc trong đó là bắt buộc.

## Đã chốt (Han duyệt 18/11)

- **Nền tảng: PWA.** HTML/CSS/JS thuần, ES modules, **không bước build**, không framework, không CDN. Chạy được khi mất mạng.
- Kế hoạch tổng: `docs/plans/ui-d1-plan.md` (đã có trong nhánh này). Gói này là **Gói 0** trong mục 6 của kế hoạch.
- Nguồn giao diện: bản hi-fi chốt `design/hifi/final/` (đã có trong nhánh này): `DESIGN.md`, `assets/tokens.css`, `assets/components.css`, fonts, icon, pictogram, 7 màn mẫu.

## Chỉnh so với kế hoạch

- **Bỏ `Session/Counter`** khỏi Đ1. Spec không có bộ đếm ở B6 lẫn B7.
- **Bỏ `BadgeĐợt`.** Đây là nhãn ghi chú trong Figma, không phải UI.
- Khoảng chừa đáy Trang chủ: dùng `--space-88` như hi-fi chốt.
- Gói 4 (B6) sẽ dựng bằng tín hiệu giả theo hợp đồng JSON, không chờ Gói 3. Nên `Session/*` ở gói này phải nhận trạng thái qua thuộc tính, không tự đọc camera.

## Việc cần làm

Tạo app trong `web/app/`. Không sửa `web/vision/*` và `web/serve.py`.

1. **Khung PWA**
   - `web/app/index.html` (vỏ app, chưa cần luồng màn), `manifest.webmanifest`, `sw.js`.
   - `sw.js` lưu sẵn toàn bộ file của app (cache-first) để chạy offline. Chưa cache model 9 MB: việc đó thuộc Gói 3.
   - Icon PWA: vẽ SVG/PNG đơn giản từ logo trong hi-fi, không dùng ảnh ngoài.
2. **Token và chữ**
   - `web/app/css/tokens.css`: chép từ hi-fi chốt, giữ đúng tên biến.
   - `web/app/assets/fonts/`: Be Vietnam Pro `.woff2` nội bộ.
3. **Component**
   - `web/app/css/components.css` và `web/app/js/components/*.js`. Mỗi component là một hàm trả về phần tử DOM, nhận dữ liệu và trạng thái qua tham số. Không có số, chữ mẫu viết cứng trong component.
   - Danh sách và biến thể theo mục 4 của kế hoạch, trừ 2 mục bị bỏ ở trên.
   - Ưu tiên làm kỹ nhóm dùng cho Trang chủ và B1–B7: `Button`, `ProgressBar`, `Card/Hero`, `Card/Module`, `LevelPath/Step`, `StatusChip`, `ListRow/History`, `TabBar`, `Dialog`, `FAB/Gọi 115`, `Pictogram`, `Setup/Condition`, toàn bộ `Session/*`.
   - Nhóm trạm và web giảng viên (`Station/*`, `Web/*`, `QR`, `Input`, `Select`) chỉ cần bản cơ bản đúng token.
   - `FAB/Gọi 115` mở `Dialog` xác nhận. Chỉ nút trong hộp mới là `<a href="tel:115">`.
4. **Trang trưng bày** `web/app/gallery.html`
   - Hiện mọi component, mỗi biến thể một ô, có nhãn tên Figma và node id.
   - Phần `Session/*` đặt trong khung 844×390 nền tối; phần app đặt trong khung 390 rộng.
5. **Kiểm thử**
   - `web/app/test/*.test.mjs` chạy bằng `node --test`: kiểm tra component trả đúng thuộc tính trợ năng (nhãn "Gọi 115", `role`, `aria-*`), và B6 không render số lần ép hay số hơi thổi.
   - Thêm script `test:app` vào `web/package.json`, không đổi script `test` cũ.
6. **Ảnh kiểm tra** (không commit nếu nặng quá 2 MB tổng)
   - Chụp `gallery.html` bằng Chrome/Edge headless, lưu `web/app/docs/gallery-*.png`.
   - Ghi `web/app/docs/check.md`: so với hi-fi chốt, chỗ nào lệch; đo tương phản các cặp màu mới (nếu có); kết quả `impeccable detect`; kết quả `node --test`.

## Không được làm

- Không dựng màn hình hay luồng chuyển màn. Đó là các gói sau.
- Không thêm màu ngoài `tokens.css`. Không màu tím, không emoji.
- Không đọc, dùng `kill_test_1/clips*`. Không dùng ảnh camera mẫu có người thật.

## Xong khi

- `python web/serve.py` rồi mở `http://localhost:8123/web/app/gallery.html` thấy đủ component, không lỗi console.
- `node --test` trong `web/` qua hết.
- Commit lên nhánh `ui/core-tokens-components`, thông điệp "Gói 0: khung PWA, token và component". Không push.
- Trả lời ngắn bằng tiếng Việt: đã làm gì, component nào còn sơ sài, chỗ nào còn băn khoăn.
