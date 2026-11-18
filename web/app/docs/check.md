# Báo Cáo Kiểm Tra Định Lượng — Gói 0 (`web/app/`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/core-tokens-components` · Trình duyệt kết xuất: `Google Chrome Headless (--headless=new, deviceScaleFactor = 1)` · Công cụ quét: `impeccable detect` (`v4.9.1`).

---

## 1. Đối chiếu với Bản Hi-Fi Chốt (`design/hifi/final/`) và Quyết định Gói 0

1. **Khớp tuyệt đối bộ biến `tokens.css` (`100%`):**
   - Toàn bộ biến màu (`--color-*`), kiểu chữ (`--font-size-*`), khoảng cách (`--space-4` .. `--space-88`), bo góc (`--radius-2` .. `--radius-full`), bóng đổ và thời lượng chuyển động trong `web/app/css/tokens.css` khớp 100% giá trị với `design/hifi/final/assets/tokens.css` (có kiểm thử tự động trong `pwa-tokens.test.mjs`).
   - Không thêm bất kỳ mã màu mới nào ngoài `tokens.css`; `0` mã màu hex/rgb gán cứng trong `web/app/css/components.css` và `web/app/js/**/*.js`.
2. **Các mục điều chỉnh theo đúng `docs/agent-tasks/05-goi-0-nen-tang.md`:**
   - **Đã loại bỏ `Session/Counter` (`75:53`) và `BadgeĐợt` (`74:176`).**
   - **Khoảng chừa đáy Trang chủ:** giữ `--space-88` (`88px ≥ 84px`) cho `.app-scroll--with-fab` để `FAB/Gọi 115` không che nội dung.
   - **Tách camera khỏi `Session/*`:** toàn bộ `Session/*` và khung lắp ghép `createSessionHud()` nhận trạng thái thuần qua tham số (`props`), không tự gọi `getUserMedia`.
3. **Điểm tinh chỉnh nhỏ so với bản hi-fi chốt để sẵn sàng chạy thật:**
   - Thêm `flex-shrink: 0` cho `.session-pause-btn` và `.session-topbar__right` để nút tạm dừng trên thanh trên B6 luôn giữ cứng vùng chạm `44×44px` ngay cả khi tiêu đề bước dài.
   - Đổi `@media (prefers-reduced-motion: reduce)` từ ép `0.01ms !important` toàn cục sang tắt biến đổi không gian (`transform: none`) và đặt `--duration-fast: 0ms`, vừa loại bỏ chuyển động cho người nhạy cảm vừa giữ phản hồi đổi màu tức thì.
   - Chuẩn hoá màu cho 10 tệp minh hoạ tư thế/đạo cụ `web/app/assets/illustrations/h1..h5-*.svg` từ mã nháp Figma cũ (`#1F2933`, `#1F5FD1`, `#E8C4A8`…) sang đúng bảng màu `tokens.css` (`#0F1720`, `#1751C5`, `#FFFFFF`, `#E7F0FE`, `#ECEAE4`).

---

## 2. Đo tương phản WCAG 2.1 cho các cặp tổ hợp mới từ `tokens.css`

Ngoài 24 cặp văn bản và 14 cặp phi văn bản đã đạt `100%` trong `design/hifi/final/check.md`, các component mở rộng của Gói 0 chỉ ghép từ biến sẵn có trong `tokens.css` và đạt đầy đủ ngưỡng `≥ 4.5:1` (văn bản) / `≥ 3.0:1` (phi văn bản):

| # | Thành phần mới trong Gói 0 | Biến chữ / ký hiệu | Bề mặt nền | Tỷ lệ đo thực | Kết quả |
|---:|---|---|---|---:|:---:|
| 1 | `Button` (`kind=text`) | `--color-brand-cobalt` (`#1751C5`) | `--color-bg-app` (`#F8F7F4`) / `--color-bg-card` (`#FFFFFF`) | **6.45:1 / 6.95:1** | Đạt |
| 2 | `StatusChip` (`status=warn`) & `Web/StudentCell` (`fail`) | `--color-text-primary` (`#0F1720`) | `--color-status-warning` (`#F59E0B`) | **8.40:1** | Đạt |
| 3 | Viền `StatusChip` (`status=warn`) | `--color-text-secondary` (`#3E4C59`) | `--color-bg-card` (`#FFFFFF`) / `--color-status-warning` (`#F59E0B`) | **8.81:1 / 4.30:1** | Đạt |
| 4 | `StatusChip` (`status=danger`) & lỗi `Input` | `--color-status-danger-solid` (`#C81E1E`) | `--color-session-danger-subtle` (`#FFF1F2`) / `--color-bg-card` (`#FFFFFF`) | **5.22:1 / 5.74:1** | Đạt |
| 5 | `LevelPath/Step` (`state=done`, chấm tròn) | `--color-on-brand` (`#FFFFFF`) | `--color-text-primary` (`#0F1720`) | **18.05:1** | Đạt |
| 6 | `LevelPath/Step` (`state=current`, chấm tròn) | `--color-on-brand` (`#FFFFFF`) | `--color-brand-cobalt` (`#1751C5`) | **6.95:1** | Đạt |
| 7 | `Input` (`::placeholder`) | `--color-text-muted` (`#4A5562`) | `--color-bg-card` (`#FFFFFF`) | **7.59:1** | Đạt |
| 8 | `Station/NameTile` (`state=done`, dòng trạng thái) | `--color-brand-cobalt-ink` (`#0F3A8D`) | `--color-brand-cobalt-subtle` (`#E7F0FE`) | **9.10:1** | Đạt |
| 9 | `Station/NameTile` (`state=busy`, không giảm `opacity`) | `--color-text-secondary` (`#3E4C59`) / `--color-text-muted` (`#4A5562`) | `--color-bg-subtle` (`#ECEAE4`) | **7.33:1 / 6.31:1** | Đạt |
| 10 | Vành `Session/RateRing` (`slow`/`fast`) & `Setup/Condition` (`met=false`) | `--color-status-warning` (`#F59E0B`) | Đĩa tối `68%` trên tường trắng `#FFFFFF` + phủ tối `74%` | **7.24:1** | Đạt |
| 11 | Vành `Session/HoldTimer` (`state=lifted`) | `--color-status-danger` (`#EF4444`) | Đĩa tối `68%` trên tường trắng `#FFFFFF` + phủ tối `74%` | **4.26:1** *(phi văn bản ≥ 3.0:1)* | Đạt |

---

## 3. Kết quả chạy `impeccable detect`

Đã chạy bộ dò thiết kế của skill `impeccable` ở cả chế độ phân tích tĩnh lẫn chế độ kết xuất trình duyệt thật qua `http://localhost:8123`:

```text
# 1. Quét tĩnh mã nguồn (HTML, CSS, JS)
> impeccable.cmd detect --json index.html gallery.html css js
[]
STATIC EXIT: 0 (0 errors, 0 warnings, 0 advisories)

# 2. Quét kết xuất trình duyệt trên vỏ PWA (390×844)
> impeccable.cmd detect --json --viewport 390x844 http://localhost:8123/web/app/index.html
[]
INDEX URL EXIT: 0 (0 errors, 0 warnings, 0 advisories)

# 3. Quét kết xuất trình duyệt trên trang trưng bày gallery.html (1280×900)
> impeccable.cmd detect --json --viewport 1280x900 http://localhost:8123/web/app/gallery.html
[]
GALLERY URL EXIT: 0 (0 errors, 0 warnings, 0 advisories)
```

**Kiểm tra trình duyệt thực tế qua Chrome DevTools Protocol (`headless=new`):**
- `Service Worker` (`sw.js`): kích hoạt thành công (`swActive = true`), lưu sẵn toàn bộ `68` tài nguyên của `web/app/`.
- Lỗi `console.error` / ngoại lệ JS / lỗi mạng `404`: **`0`**.
- Vùng chạm tương tác (`58` phần tử đang hiển thị trên `gallery.html`): **`58/58` đạt `≥ 44×44px`** (`undersizedTouchTargets = []`).
- Độ ổn định toạ độ dọc vòng nhịp B6 (`CLS`): tâm `.rate-gauge__dial` giữ cố định tại **`top = 90.5px` (`CLS = 0.0px`)** trên cả `7/7` khung phiên tập (đang đo, đúng nhịp, chậm, nhanh, tay rời ngực, giữ ép, nhấc tay).
- Dung lượng bộ ảnh chụp `web/app/docs/gallery-*.png`: `4` tệp, tổng **`1.28 MB`** (`< 2 MB`).

---

## 4. Kết quả chạy `node --test` trong `web/`

```text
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
ℹ pass 9 / fail 0

> node --test (toàn bộ web/ gồm vision + app)
ℹ tests 23 (kèm 1 module helper) — pass 100%, fail 0
```
