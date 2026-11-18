# Báo Cáo Kiểm Tra — Việc 14: Hoàn Thiện Đ1 (Mục 1 & Mục 2 · `ui/hoan-thien`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/hoan-thien` · Phạm vi phân công: **Mục 1** (`sw.js`, `precache.mjs`, `pwa.js`) và **Mục 2** (`b4-can-chinh.js`) trong `docs/agent-tasks/14-hoan-thien-d1.md`. *(Mục 3 và Mục 4 do agent khác thực hiện trên nhánh riêng, không đụng tệp của Gói 1 và Gói 4).*

---

## 1. Các Mục Đã Sửa

### Mục 1 — App luôn nhận bản mới (`web/app/tools/precache.mjs`, `web/app/sw.js`, `web/app/js/pwa.js`, `web/app/precache.json`)

- **Nguyên nhân cũ:** `precache.json` chỉ lưu mảng đường dẫn tệp mà không có mã băm phiên bản; `sw.js` dùng tên kho cố định `first-aide-app-v1` với chiến lược `cache-first` nên khi cập nhật mã nguồn, trình duyệt vẫn chạy bản cũ từ bộ nhớ đệm.
- **Cách sửa:**
  1. `web/app/tools/precache.mjs`: băm SHA-256 đường dẫn và nội dung nhị phân của toàn bộ tệp runtime trong danh sách (loại trừ `./` và chính `./precache.json` để chạy lặp ổn định), xuất `{ "version": "<12-ký-tự-hex>", "assets": [...] }` vào `web/app/precache.json`.
  2. `web/app/sw.js`:
     - Đọc `version` và `assets` từ `./precache.json`, đặt tên kho vỏ ứng dụng là `first-aide-app-<version>`.
     - Sự kiện `install`: nạp toàn bộ `assets` vào kho mới rồi gọi `self.skipWaiting()`.
     - Sự kiện `activate`: xoá toàn bộ kho cũ (`first-aide-app-v1`, các bản `first-aide-app-*` cũ...), **giữ nguyên** kho bộ nhận diện `first-aide-vision-v1` (~9 MB), rồi gọi `self.clients.claim()`.
     - Sự kiện `fetch`: ưu tiên mạng có dự phòng bộ nhớ đệm khi ngoại tuyến cho `precache.json` (`no-store`); giữ `cache-first` cho tài nguyên vỏ ứng dụng và `first-aide-vision-v1`.
  3. `web/app/js/pwa.js`:
     - Đọc `version` mới từ `./precache.json` (`cache: "no-store"`) để đăng ký `./sw.js?v=<version>`, bảo đảm trình duyệt nhận biết bản cập nhật ngay cả khi tệp `sw.js` không đổi mã nguồn.
     - Lắng nghe `controllerchange` trên `navigator.serviceWorker`: chỉ tự tải lại trang **đúng 1 lần** khi trang đã có Service Worker cũ điều khiển trước đó (không tải lại ở lần cài đặt đầu tiên).
     - Khi người tập đang ở giữa phiên tập **B4–B6** (`b4-can-chinh`, `b5-muc-tieu`, `b6-cpr`, `b6-cam-mau`, `b6x`), **không tải lại giữa chừng** mà hoãn đến ngay sau khi rời khỏi các màn B4–B6.

### Mục 2 — Màn B4 ở chế độ giả không mở camera (`web/app/js/screens/goi3/b4-can-chinh.js`)

- **Nguyên nhân cũ:** `b4-can-chinh.js` chỉ kiểm tra `params.fake === "1"` và giữ nguyên `isStatic` khi đi kèm `state`, nên khi truyền các kịch bản giả khác (`?fake=dung-nhip`, `?fake=cham`, `?fake=nhac-tay`...) màn B4 vẫn rơi xuống nhánh mở camera thật (`navigator.mediaDevices.getUserMedia`) và gọi `createVision()`.
- **Cách sửa:**
  - Chuẩn hoá cờ `isFake` nhận mọi giá trị `fake` khác rỗng (`!== "0"`, `!== "false"`), ưu tiên chạy luồng giả kể cả khi URL còn tham số `state`.
  - Ở cả hai nhánh CPR và Cầm máu khi `isFake === true`: tuyệt đối không truy cập `navigator.mediaDevices`, không nạp hay gọi `createVision` từ `web/vision/pose.js`, đóng sạch handle thật cũ (nếu còn trong `store`), khởi tạo `createFakeVisionSession()` (`video: null`) và giữ nguyên lớp nền `camera-room-neutral.svg` + lớp phủ tối `74%`.

---

## 2. Cách Kiểm Tra & Kết Quả Test

1. **Bộ kiểm thử tự động (`cd web && npm test && npm run test:app && npm run test:instructor`):**
   - `npm test` (`web/vision`): **14/14 đạt** (không sửa bất kỳ tệp nào trong `web/vision/*`).
   - `npm run test:app` (`web/app/test/*.test.mjs`, gồm tệp mới `hoan-thien-sw-b4.test.mjs`): **50/50 đạt**
     - Đổi nội dung 1 tệp hoặc thêm tệp mới → `precache.mjs` sinh `version` mới ngay; chạy lại không đổi tệp → `version` giữ nguyên.
     - `sw.js` tạo kho `first-aide-app-<version>`, xoá `first-aide-app-v1` và kho băm cũ khi `activate`, giữ nguyên `first-aide-vision-v1` cùng dữ liệu model 9 MB.
     - `pwa.js` tải lại đúng 1 lần khi `controllerchange` trên trang đã có controller cũ; không tải lại khi đang ở `b4-can-chinh`, `b5-muc-tieu`, `b6-cpr`, `b6-cam-mau`, `b6x` và tự tải lại 1 lần ngay khi sang `b7-tom-tat`.
     - Đặt bẫy getter ném lỗi trên `navigator.mediaDevices`: toàn bộ tổ hợp `fake` (`1`, `dung-nhip`, `cham`, `nhac-tay`, kèm `state=chua-dat`) trên B4 đạt `mediaDevicesAccessCount === 0`, không sinh thẻ `<video>`, giữ đúng `camera-room-neutral.svg`.
   - `npm run test:instructor`: **7/7 đạt**.
2. **Kiểm chứng trên trình duyệt Chrome Headless thực tế (CDP `844×390`):**
   - Mở `index.html?frame=0#/b4-can-chinh?fake=dung-nhip` với getter bẫy `Navigator.prototype.mediaDevices`: `mediaTouches = 0`, `hasVideo = false`, `sceneSrc = "./assets/scene/camera-room-neutral.svg"`, `caches.keys()` tạo đúng `["first-aide-app-af4974875f81"]`, **0 lỗi console**.

---

## 3. Ảnh Chụp Trước / Sau (`844×390`)

| Trạng thái / Kịch bản | Node Figma | Ảnh trước (`web/app/docs/goi3/`) | Ảnh sau (`web/app/docs/hoan-thien/`) | Ghi chú đối chiếu |
|---|:---:|---|---|---|
| `b4-can-chinh?state=chua-dat` | `80:59` | `../goi3/b4-can-chinh-chua-dat.png` | `./b4-can-chinh-chua-dat.png` | Giữ nguyên bố cục chuẩn `844×390`, nền `camera-room-neutral.svg` + lớp tối `74%`. |
| `b4-can-chinh?state=dang-khoa` | `80:84` | `../goi3/b4-can-chinh-dang-khoa.png` | `./b4-can-chinh-dang-khoa.png` | Giữ nguyên trạng thái khoá vị trí `844×390`, 0 lỗi console. |
| `b4-can-chinh?state=cam-mau` | `80:109` | `../goi3/b4-can-chinh-cam-mau.png` | `./b4-can-chinh-cam-mau.png` | Giữ nguyên giao diện căn chỉnh Cầm máu `844×390`. |
| `b4-can-chinh?fake=dung-nhip` | `80:59 → 80:84` | *(Trước đây: gọi `getUserMedia` xin quyền webcam / báo `"Chưa có quyền camera"` khi từ chối)* | `./b4-can-chinh-fake.png` | Không chạm `navigator.mediaDevices`, không gọi `createVision`, hiển thị nền `camera-room-neutral.svg` + lớp tối `74%` và tự khoá sang B5. |
