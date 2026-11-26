# Báo Cáo Kiểm Tra Định Lượng — Gói 0 (`web/app/`)

Ngày thực hiện: `18/11/2026` (cập nhật sau review `05b`) · Nhánh: `ui/core-tokens-components` · Trình duyệt kết xuất: `Google Chrome Headless (--headless=new, deviceScaleFactor = 1)` · Công cụ quét: `impeccable detect` (`v4.9.1`).

---

## 1. Đối chiếu với Bản Hi-Fi Chốt (`design/hifi/final/`), Figma & Cập nhật `05b`

1. **Khớp tuyệt đối bộ biến `tokens.css` (`100%`):**
   - Toàn bộ biến màu (`--color-*`), kiểu chữ (`--font-size-*`), khoảng cách (`--space-4` .. `--space-88`), bo góc (`--radius-2` .. `--radius-full`), bóng đổ và thời lượng chuyển động trong `web/app/css/tokens.css` khớp 100% giá trị với `design/hifi/final/assets/tokens.css`.
   - Không thêm bất kỳ mã màu mới nào ngoài `tokens.css`; `0` mã màu hex/rgb gán cứng trong `web/app/css/components.css` và `web/app/js/**/*.js`.
2. **Các mục điều chỉnh theo `05-goi-0-nen-tang.md` và `05b-sua-goi-0.md`:**
   - **Đã loại bỏ `Session/Counter` (`75:53`), `BadgeĐợt` (`74:176`) và biến thể `Card/Hero type=review` (`74:30`, thuộc Đ2 "đến hạn ôn").**
   - **Cầm máu nhấc tay là LỖI NGUY HIỂM phủ đỏ toàn màn (`80:384`):** Khi `mode === "bleed"` và `holdState === "lifted"` (hoặc `status === "lifted"`), `createSessionHud()` buộc bật `Session/DangerOverlay` với icon SVG `✕` thật kèm nguyên văn Figma `80:384` (*"LỖI NGUY HIỂM"*, *"Ép lại ngay, đừng mở khăn!"*, *"Máu chưa cầm thì chưa được buông tay"*, *"Phiên tạm dừng cho đến khi sửa xong"*), đồng thời ẩn hoàn toàn dải hổ phách đáy (`hidden = true`).
   - **Rà soát nguyên văn chữ từ Figma / Spec / Hi-Fi chốt:** Toàn bộ câu chữ hiển thị bên trong 28 nhóm component trên `gallery.html` đã đối chiếu trực tiếp với `E:/Project/First_AIde/design/hifi-ref/figma/*-outline.txt` và `design/hifi/final/screens/*.html`.
3. **Điểm tinh chỉnh kỹ thuật nhỏ so với bản hi-fi chốt:**
   - Thêm `flex-shrink: 0` cho `.session-pause-btn` và `.session-topbar__right` để nút tạm dừng luôn giữ cứng vùng chạm `44×44px`.
   - Dưới `@media (prefers-reduced-motion: reduce)`, tắt biến đổi không gian (`transform: none`) và đặt `--duration-fast: 0ms` thay vì ép `0.01ms !important` toàn cục.
   - Chuẩn hoá màu cho 10 tệp minh hoạ tư thế/đạo cụ `web/app/assets/illustrations/h1..h5-*.svg` sang đúng bảng màu `tokens.css`.

---

## 2. Chữ chưa có nguồn Figma trực tiếp & Quyết định đã chốt

1. **Lời nhắc khi ép nhanh trên B6 — Nguồn: Quyết định của Han (18/11/2026):**
   - Figma hiện chưa có khung màn hình riêng cho trạng thái nhịp nhanh (`> 120 lần/phút`, mới có `Session/RateRing state=fast` `75:27`).
   - **Đã chốt (Han 18/11):** Lời nhắc trắng giữa màn dùng **`"Ép chậm hơn"`** (đối xứng với `"Ép nhanh hơn"` ở khung `80:237`), dải cảnh báo hổ phách ở đáy dùng **`"NHANH"`**.
2. **Các chuỗi chữ phụ trợ kỹ thuật không nằm trên khung vẽ Figma (chỉ dùng cho trình đọc màn hình, vỏ chờ Gói 0 hoặc chú thích trang `gallery.html`):**
   - **Thuộc tính trợ năng (`aria-label` / `aria-valuetext`) kế thừa nguyên văn từ bản hi-fi chốt `design/hifi/final/screens/*.html`:** `"Điều hướng chính"`, `"Tiến độ phiên tập"`, `"Tiến độ CPR Cấp 2"`, `"Thời gian đã tập 1 phút 24 giây"`, `"Nhịp ép tim hiện tại: 112 lần mỗi phút, đúng nhịp"`, `"Chu kỳ 2 trên 5"`.
   - **Nút dẫn tạm ở vỏ chờ `web/app/index.html` (`js/pwa.js`):** `"Thư viện thành phần"` (chỉ để mở `gallery.html` khi Gói 0 chưa dựng luồng màn hình; Gói 1 sẽ thay bằng Trang chủ / A0).
   - **Tiêu đề phân nhóm & dòng chú thích đối chiếu (`.gallery-caption`) ngoài khung component trên `web/app/gallery.html`:** `"App học viên (390×844)"`, `"Pictogram · Illustration (390×844)"`, `"Chế độ trạm · Web giảng viên (390px)"`, `"Phiên tập (nền tối) (844×390)"`, và các nhãn ghép `<Tên Figma> · <biến thể> (<node id>)` theo yêu cầu mục 4 của `05-goi-0-nen-tang.md`.
   - **Thông báo lỗi tham số nội bộ (`throw new Error(...)` trong `js/components/*.js`):** chỉ phục vụ bắt lỗi lập trình khi thiếu tham số bắt buộc, không bao giờ xuất hiện trên giao diện người dùng.

---

## 3. Đo tương phản WCAG 2.1 cho các cặp tổ hợp trong Gói 0

| # | Thành phần | Biến chữ / ký hiệu | Bề mặt nền | Tỷ lệ đo thực | Kết quả |
|---:|---|---|---|---:|:---:|
| 1 | `Button` (`kind=text`) | `--color-brand-cobalt` (`#1751C5`) | `--color-bg-app` (`#F8F7F4`) / `--color-bg-card` (`#FFFFFF`) | **6.45:1 / 6.95:1** | Đạt |
| 2 | `StatusChip` (`status=warn`) & `Web/StudentCell` (`fail`) | `--color-text-primary` (`#0F1720`) | `--color-status-warning` (`#F59E0B`) | **8.40:1** | Đạt |
| 3 | Viền `StatusChip` (`status=warn`) | `--color-text-secondary` (`#3E4C59`) | `--color-bg-card` (`#FFFFFF`) / `--color-status-warning` (`#F59E0B`) | **8.81:1 / 4.30:1** | Đạt |
| 4 | `StatusChip` (`status=danger`) | `--color-status-danger-solid` (`#C81E1E`) | `--color-session-danger-subtle` (`#FFF1F2`) / `--color-bg-card` (`#FFFFFF`) | **5.22:1 / 5.74:1** | Đạt |
| 5 | `LevelPath/Step` (`state=done`, chấm tròn) | `--color-on-brand` (`#FFFFFF`) | `--color-text-primary` (`#0F1720`) | **18.05:1** | Đạt |
| 6 | `LevelPath/Step` (`state=current`, chấm tròn) | `--color-on-brand` (`#FFFFFF`) | `--color-brand-cobalt` (`#1751C5`) | **6.95:1** | Đạt |
| 7 | `Input` (`::placeholder`) | `--color-text-muted` (`#4A5562`) | `--color-bg-card` (`#FFFFFF`) | **7.59:1** | Đạt |
| 8 | `Station/NameTile` (`state=done`, dòng trạng thái) | `--color-brand-cobalt-ink` (`#0F3A8D`) | `--color-brand-cobalt-subtle` (`#E7F0FE`) | **9.10:1** | Đạt |
| 9 | `Station/NameTile` (`state=busy`) | `--color-text-secondary` (`#3E4C59`) / `--color-text-muted` (`#4A5562`) | `--color-bg-subtle` (`#ECEAE4`) | **7.33:1 / 6.31:1** | Đạt |
| 10 | Vành `Session/RateRing` (`slow`/`fast`) & `Setup/Condition` (`met=false`) | `--color-status-warning` (`#F59E0B`) | Đĩa tối `68%` trên tường trắng `#FFFFFF` + phủ tối `74%` | **7.24:1** | Đạt |
| 11 | Vành `Session/HoldTimer` (`state=lifted`) | `--color-status-danger` (`#EF4444`) | Đĩa tối `68%` trên tường trắng `#FFFFFF` + phủ tối `74%` | **4.26:1** *(phi văn bản ≥ 3.0:1)* | Đạt |

---

## 4. Kết quả chạy `impeccable detect` & `node --test`

```text
# impeccable detect (tĩnh + kết xuất trình duyệt thực tế)
> impeccable.cmd detect --json index.html gallery.html css js
[]  (EXIT: 0 — 0 errors, 0 warnings, 0 advisories)

> impeccable.cmd detect --json --viewport 390x844 http://127.0.0.1:8124/web/app/index.html
[]  (EXIT: 0 — 0 errors, 0 warnings, 0 advisories)

> impeccable.cmd detect --json --viewport 1280x900 http://127.0.0.1:8124/web/app/gallery.html
[]  (EXIT: 0 — 0 errors, 0 warnings, 0 advisories)
```

```text
# Kiểm thử tự động trong web/
> npm run test:app
✔ FAB/Gọi 115 có đúng nhãn trợ năng, không có chữ trên nút, và chỉ nút trong Dialog mới gọi tel:115
✔ Card/Hero, Card/Module, ProgressBar, LevelPath/Step, StatusChip và TabBar trả đúng thuộc tính trợ năng
✔ Input, Select, Illustration, Station/*, Web/* và gallery.js hoạt động đúng quy tắc từ ngữ & không trùng ID
✔ tokens.css khớp 100% biến màu, chữ, khoảng cách, bo góc với bản hi-fi chốt
✔ components.css và js/**/*.js không chứa mã màu gán cứng ngoài tokens.css, không màu tím, không emoji
✔ Service Worker lưu sẵn toàn bộ file của web/app (cache-first), không lưu model 9 MB, chạy không lỗi cú pháp
✔ Đã loại bỏ hoàn toàn Session/Counter và BadgeĐợt khỏi thư viện Đợt 1
✔ HUD B6 và toàn bộ Session/* tuyệt đối không render số lần ép hay số hơi thổi dù truyền tín hiệu giả có count
✔ Luật cảnh báo & lỗi nguy hiểm trên B6: cảnh báo ẩn ngay không qua 'đã sửa'; 'đã sửa' chỉ dùng sau lỗi nguy hiểm
✔ Cầm máu nhấc tay (HoldTimer lifted) là LỖI NGUY HIỂM phủ đỏ toàn màn, không bao giờ render dải cảnh báo hổ phách
ℹ tests 10 / pass 10 / fail 0

> npm test
ℹ tests 14 / pass 14 / fail 0
```
