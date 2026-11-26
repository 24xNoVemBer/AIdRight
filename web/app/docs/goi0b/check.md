# Báo Cáo Kiểm Tra — Gói 0b: Vỏ App Chung (`ui/app-shell`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/app-shell` · Phạm vi: `docs/agent-tasks/06-goi-0b-vo-app.md`.

---

## 1. Hạng mục đã hoàn thành

1. **Bộ định tuyến (`web/app/js/core/router.js`):**
   - Định tuyến bằng hash `#/<id>?state=<trạng thái>` (kèm các tham số truy vấn bổ sung).
   - Nhận module màn hình ES chuẩn `{ id, orientation: "portrait" | "landscape", render(ctx) → HTMLElement, destroy?() }`.
   - Cung cấp `ctx = { params, store, go(id, params), back() }`, tự động dọn dẹp `destroy()` khi đổi màn.
   - Tự động nạp CSS theo gói `./css/screens/goi1.css` … `./css/screens/goi5.css`.
   - Màn hình chưa có tệp thực thi hiển thị màn chờ `"Chưa làm: <id>"` đúng hướng dọc/ngang, **0 lỗi console** và **0 lỗi mạng 404**.
2. **Danh mục màn Đợt 1 (`web/app/js/screens/manifest.js`):**
   - Liệt kê đầy đủ toàn bộ màn Đ1 của Khu A, Khu B (Gói 1–5, có `module` và `states` gộp theo màn) và Khu C, Khu D (Gói 6–7, `module: null`).
   - Loại bỏ tuyệt đối toàn bộ 7 màn Đợt 2 (`A0b Xếp cấp` `76:60`, `Trang chủ · đến hạn ôn` `76:191`, `A2 Tổng quan` `77:229`, `A4 Vào lớp` `77:485`, `D1 Tổng quan` `83:1039`, `D7 Ôn lại` `83:1072`, `D9 Tổ chức` `83:1125`).
   - Tạo sẵn tệp CSS rỗng `web/app/css/screens/goi1.css` … `goi5.css` để các gói làm song song không đụng tệp nhau.
3. **Kho dữ liệu & Lưu trữ (`web/app/js/core/store.js`, `web/app/js/core/storage.js`):**
   - Lưu trên thiết bị qua **IndexedDB**, dự phòng **`localStorage`** và bộ nhớ trong phiên; mọi thao tác đều bọc `try/catch`.
   - Quản lý hồ sơ người học (`UserProfile`), cài đặt phiên tập (`SessionSettings`), tiến độ theo `module · biến thể · cấp`, danh sách `SessionResult`, hàm `clearAll()` cho A3.2 và kênh truyền đối tượng `vision` tạm thời từ B4/B5 sang B6 (`setActiveVision` / `getActiveVision`).
   - Định nghĩa đầy đủ kiểu JSDoc `SessionResult` theo spec mục B7 & B6x và hàm chuẩn hoá `normalizeSessionResult` (cưỡng bức `depth: "chưa đo"`, có lỗi nguy hiểm thì không bao giờ tính `"pass"`, phiên `"interrupted"` không tính là chưa đạt).
4. **Khung xem máy tính & Trang danh mục (`web/app/index.html`, `web/app/dev.html`, `web/app/css/shell.css`):**
   - `index.html`: trên màn rộng tự đặt ứng dụng vào khung điện thoại đúng kích thước nội dung `390×844` (`portrait`) hoặc `844×390` (`landscape`); thêm `?frame=0` để tắt khung phục vụ chụp ảnh chuẩn kích thước.
   - `dev.html`: liệt kê toàn bộ `103` tổ hợp `id × state` Đợt 1, có bộ lọc theo gói và nhãn trạng thái `"Đã làm"` / `"Chưa làm"`.
5. **Công cụ (`web/app/tools/shoot.mjs`, `web/app/tools/precache.mjs`, `web/app/sw.js`):**
   - `precache.mjs`: quét `web/app/` sinh `web/app/precache.json`; `sw.js` đọc trực tiếp `./precache.json` trong sự kiện `install`.
   - `shoot.mjs [gói]`: khởi chạy máy chủ tĩnh nội bộ + Chrome/Edge Headless qua giao thức CDP thuần Node (không cần cài thêm thư viện ngoài), chụp mọi `id × state` của gói ra `web/app/docs/goi<N>/<id>-<state>.png` đúng kích thước `390×844` hoặc `844×390`.
6. **Dữ liệu mẫu (`web/app/js/fixtures/common.js`, `goi1.js` … `goi5.js`):**
   - `common.js`: người dùng mẫu `"Lan"`, tiến độ CPR biến thể Đuối nước Cấp 2 `60%`, 1 `SessionResult` đạt (`79:143` / `92:992`) và 1 `SessionResult` chưa đạt (`79:199` / `92:1012`) khớp từng con số với Figma.
   - `goi1.js` … `goi5.js`: tệp rỗng hợp lệ cho từng gói.

---

## 2. Tổng hợp danh mục màn Đợt 1 trong `manifest.js`

| Gói | Khu | Số mã `id` | Số trạng thái (`id × state`) | Kích thước chuẩn | Đường dẫn module |
|:---:|:---:|---:|---:|---|---|
| Gói 1 | A | 6 | 10 | `390×844` | `./js/screens/goi1/*.js` |
| Gói 2 | A | 5 | 15 | `390×844` | `./js/screens/goi2/*.js` |
| Gói 3 | B | 5 | 15 | `390×844` (B1–B3), `844×390` (B4–B5) | `./js/screens/goi3/*.js` |
| Gói 4 | B | 3 | 15 | `844×390` | `./js/screens/goi4/*.js` |
| Gói 5 | B, A | 8 | 14 | `844×390` (B7 tóm tắt), `390×844` (còn lại) | `./js/screens/goi5/*.js` |
| Gói 6 | C | 7 | 19 | `390×844` (C1–C2), `844×390` (C3–C6) | `null` *(chỉ liệt kê)* |
| Gói 7 | D | 8 | 15 | `1440×900` | `null` *(chỉ liệt kê)* |
| **Tổng** | **A–D** | **42** | **103** | | |

---

## 3. Đề xuất cho Gói 0

- **Không có thay đổi chặn:** Toàn bộ component của Gói 0 (`web/app/js/components/*`, `tokens.css`, `components.css`, `gallery.html`) được giữ nguyên 100%, không chỉnh sửa bất kỳ dòng nào.
- **Lưu ý nhỏ cho các gói màn 1–5 khi gọi `createButton`:** thuộc tính thu gọn chiều ngang nút trong `js/components/button.js` là `fullWidth: false` (sinh lớp `.btn--inline`).

---

## 4. Kết quả kiểm tra tự động & `impeccable detect`

- `cd web && npm test`: **14/14 đạt** (bộ kiểm thử thị giác máy tính `web/vision`).
- `cd web && npm run test:app`: **14/14 đạt** (kiểm thử Gói 0 + kiểm thử router, store/storage khi lỗi, manifest không chứa Đ2, fixtures B7, `dev.html`, `precache.json`).
- Kiểm tra trình duyệt thực tế (`Chrome Headless CDP`): mở `dev.html` (103 liên kết), khung máy tính dọc `390×844`, khung máy tính ngang `844×390` và điều hướng qua các gói đạt **0 lỗi console / 0 lỗi mạng**.
- `impeccable detect --json index.html dev.html css js`: `[]` (`0 errors, 0 warnings, 0 advisories`).
