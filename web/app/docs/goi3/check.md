# Báo Cáo Kiểm Tra — Gói 3: Chuẩn Bị Phiên Tập & Căn Chỉnh B1–B5 (`ui/session-setup`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/session-setup` · Phạm vi: `docs/agent-tasks/08-goi-3-chuan-bi.md` & `docs/agent-tasks/quy-uoc-goi-man.md`.

---

## 1. Bảng đối chiếu 15 trạng thái màn hình (`id × state`) với Figma & Hi-Fi chốt

Toàn bộ ảnh chụp tự động bằng `node web/app/tools/shoot.mjs goi3` lưu tại `web/app/docs/goi3/`, đạt **0 lỗi console / 0 lỗi mạng**:

| # | Mã `id` | `state` | Node Figma | Hướng & Kích thước | Ảnh chụp | Điểm tối ưu / lệch có chủ đích so với Figma low-fi gốc |
|---:|---|---|---:|---|---|---|
| 1 | `b1-dao-cu` | `cpr` | `79:6` | Dọc `390×844` | `b1-dao-cu-cpr.png` | Thay ký tự glyph `‹`, `●` bằng icon SVG thật (`chevron-left`, `dot`); dùng bảng màu token hi-fi chốt (`#F8F7F4`, `#1751C5`, `#E7F0FE`, viền `#7E868F` đạt ≥ 3.44:1); giữ nguyên văn `"Búp bê tập CPR"` (cấm viết `"manikin"`). |
| 2 | `b1-dao-cu` | `cam-mau` | `79:29` | Dọc `390×844` | `b1-dao-cu-cam-mau.png` | Thay `‹`, `●` bằng SVG thật; viền hàng đang chọn dùng `1px solid var(--color-brand-cobalt)` trên nền `#E7F0FE` để tránh lỗi viền đậm góc bo; thẻ `"Làm dấu vết thương"` dùng `.clinical-panel` chuẩn Gói 0. |
| 3 | `b2-dat-may` | `cpr` | `79:50` | Dọc `390×844` | `b2-dat-may-cpr.png` | Dùng `Illustration/Đặt máy CPR` (`h4-dat-may.svg`) đã chuẩn hoá token Gói 0; thay dấu `•` văn bản bằng chấm tròn CSS Cobalt căn lề quang học. |
| 4 | `b2-dat-may` | `cam-mau` | `79:67` | Dọc `390×844` | `b2-dat-may-cam-mau.png` | Dùng `Pictogram` `kind="đặt máy"` của Gói 0 (không đưa ảnh bitmap ngoài bảng màu token vào `assets/`). |
| 5 | `b2-dat-may` | `loa-dang-tat` | `79:83` | Dọc `390×844` | `b2-dat-may-loa-dang-tat.png` | Thay `"▲ Không nghe thấy tiếng bíp?"` bằng `StatusChip status="warn"` dùng icon tam giác SVG chuẩn Gói 0 (tương phản 8.40:1). |
| 6 | `b2-dat-may` | `pin-yeu` | `79:98` | Dọc `390×844` | `b2-dat-may-pin-yeu.png` | Thay `"▲ Pin còn 24%"` bằng `StatusChip status="warn"` SVG; khi chạy thực tế đọc mức pin thật qua `navigator.getBattery()`. |
| 7 | `b3-xoay-ngang` | `xoay-ngang` | `79:113` | Dọc `390×844` | `b3-xoay-ngang-xoay-ngang.png` | Dùng `Pictogram` `kind="xoay"` theo đúng mục 5.2 của `ui-d1-plan.md` đặt trong khung minh hoạ Cobalt nhạt `#E7F0FE` viền `#5D82CE`. |
| 8 | `b3-xoay-ngang` | `tai-bo-nhan-dien` | `79:122` | Dọc `390×844` | `b3-xoay-ngang-tai-bo-nhan-dien.png` | Dùng `ProgressBar` chuẩn Gói 0 (`height: 8px`, viền `#7E868F` ≥ 3.44:1 thay vì `6px` viền mờ `#E1DED7` 1.27:1 của Figma gốc); gắn `.tnum` trên con số dung lượng `4,5` và `9`. |
| 9 | `b3-xoay-ngang` | `loi-mang` | `79:131` | Dọc `390×844` | `b3-xoay-ngang-loi-mang.png` | Thay `"▲ Mất kết nối mạng"` bằng `StatusChip status="warn"` SVG chuẩn Gói 0. |
| 10 | `b4-can-chinh` | `chua-dat` | `80:59` | Ngang `844×390` | `b4-can-chinh-chua-dat.png` | Nền chụp ảnh dùng `camera-room-neutral.svg` + lớp tối `74%` (`--color-session-scrim`), tuyệt đối không dùng ảnh người thật trong Figma. Bỏ viền hộp bao ngoài cột trái để không tạo thẻ lồng thẻ (`nested-cards`), giữ khung ngắm nét đứt nổi trực tiếp trên nền camera. |
| 11 | `b4-can-chinh` | `dang-khoa` | `80:84` | Ngang `844×390` | `b4-can-chinh-dang-khoa.png` | Dòng `"Giữ nguyên… Đã khoá vị trí"` dùng icon `check` SVG màu `--color-status-correct` đi cùng chữ trắng `--color-session-text` (`#FFFFFF`, tương phản ≥ 8.40:1 kể cả khi camera chĩa vào tường trắng, thay vì chữ xanh `#22C55E` chỉ đạt 3.77:1 trên tường sáng). |
| 12 | `b4-can-chinh` | `cam-mau` | `80:109` | Ngang `844×390` | `b4-can-chinh-cam-mau.png` | Giữ nguyên 3 ô `Setup/Condition` + câu nhắc `"Đưa khăn vào trong khung"` trên bản chụp đối chiếu; các ô điều kiện là nút bấm trợ năng cho phép người tập tự xác nhận (và trong luồng chạy thực có thêm nút `"Tôi đã làm được"`). |
| 13 | `b5-muc-tieu` | `muc-tieu-cap-1` | `80:134` | Ngang `844×390` | `b5-muc-tieu-muc-tieu-cap-1.png` | Dùng kiểu chữ `Session/Prompt` `54px` Bold của hi-fi chốt (Figma gốc 52px), gắn `.tnum` cho tỷ lệ `2/3`, nền phòng trung tính + lớp tối `74%`. |
| 14 | `b5-muc-tieu` | `tinh-huong-cap-3` | `80:148` | Ngang `844×390` | `b5-muc-tieu-tinh-huong-cap-3.png` | Giữ nguyên văn câu chuyện tình huống đuối nước; khi chạy thực tự đọc bằng `speechSynthesis` (`vi-VN`) trước khi đếm ngược. |
| 15 | `b5-muc-tieu` | `dem-nguoc` | `80:162` | Ngang `844×390` | `b5-muc-tieu-dem-nguoc.png` | Cỡ số đếm ngược `200px` Bold (`Session/Countdown` theo Figma `80:172` & Spec mục 5.4) kèm `.tnum` để số `3 – 2 – 1` đứng yên tâm màn từ 2 m. |

---

## 2. Cách tải trước bộ nhận diện ở B3 vào Cache Storage & Phục vụ ngoại tuyến qua `sw.js`

Không chỉnh sửa bất kỳ dòng nào trong `web/vision/pose.js`. Cơ chế hoạt động gồm hai nửa khớp nhau:

1. **Danh mục tệp & Tải luồng theo byte (`web/app/js/screens/goi3/vision-preloader.js`):**
   - Đối chiếu trực tiếp mã nguồn `web/vision/pose.js` (`TASKS_VERSION = "0.10.14"`) và `vision_bundle.mjs` (`FilesetResolver.forVisionTasks`):
     1. `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs`
     2. `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_wasm_internal.js` (hoặc `vision_wasm_nosimd_internal.js` nếu `WebAssembly.validate` báo máy không hỗ trợ SIMD)
     3. `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_wasm_internal.wasm` (hoặc bản `nosimd`)
     4. `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task` (~9 MB)
   - Cả `cdn.jsdelivr.net` và `storage.googleapis.com` đều trả header `Access-Control-Allow-Origin: *`. `preloadVisionAssets()` gọi `fetch(url, { mode: "cors", credentials: "omit" })`, đọc từng gói dữ liệu thực qua `response.body.getReader()` để cập nhật thanh tiến độ thật theo byte (`Đã tải X,X / Y MB`), sau đó đóng gói lại `Response` (loại bỏ `content-encoding` cũ vì luồng đã giải nén, giữ nguyên `content-type` cho WebAssembly và ES Module) rồi ghi vào `caches.open("first-aide-vision-v1")`.
   - Nếu tệp nào đã có trong `first-aide-vision-v1` từ lần thử trước thì bỏ qua không tải lại. Hoàn tất 4 tệp sẽ lưu cờ `settings.modelCached = true` vào `store`. Nếu mất mạng giữa chừng, màn B3 chuyển ngay sang trạng thái `loi-mang` (`79:131`) với nút `"Thử lại"`.
2. **Phục vụ lại khi mất mạng trong `web/app/sw.js`:**
   - Sự kiện `install` giữ nguyên: chỉ lưu sẵn vỏ ứng dụng từ `./precache.json` vào `first-aide-app-v1`, **không** tự tải model 9 MB lúc cài đặt lần đầu.
   - Sự kiện `activate`: giữ lại cả hai kho `first-aide-app-v1` và `first-aide-vision-v1` (chỉ xoá các kho phiên bản cũ).
   - Sự kiện `fetch`: nhận diện các URL thuộc `@mediapipe/tasks-vision` (`cdn.jsdelivr.net`), `/mediapipe-models/pose_landmarker/` (`storage.googleapis.com`) và đuôi `.task`/`.wasm`, ưu tiên trả ngay từ Cache Storage (`caches.match(request, { ignoreSearch: true })`). Đã kiểm chứng thực tế bằng Chrome CDP (`Network.emulateNetworkConditions({ offline: true })`): sau khi qua màn B3 một lần, ngắt mạng 100% vẫn nạp lại `vision_bundle.mjs` và `pose_landmarker_full.task` (`9.398.198` byte) với mã `200 OK`.

---

## 3. Truyền `vision` sang B6 & Kết quả thử nghiệm Camera thật trên máy tính

1. **Hợp đồng truyền `vision` qua `store` (`B4 → B5 → B6`):**
   - Vì `createVision({ onFrame })` trong `web/vision/pose.js` chỉ nhận `onFrame` một lần lúc khởi tạo, Gói 3 bọc đối tượng trả về bằng `wrapSharedVisionHandle()` (`web/app/js/screens/goi3/alignment-logic.js`) và lưu vào `store.setActiveVision(handle)`.
   - `handle` giữ nguyên đầy đủ phương thức gốc (`meter`, `process`, `restart`, `attach`, `stop`, `close`), đính kèm thẻ `video` (`facingMode: "user"`, đang phát luồng camera trước) + `stream`, và cung cấp `setOnFrame(fn)` / `subscribe(fn)` để màn `b6-cpr` nhận tiếp luồng khung hình 15 Hz ngay lập tức mà **không mở camera hay khởi tạo MediaPipe lần hai**.
   - Nếu người tập bấm tạm dừng/quay lại ở B4 hoặc B5 (không đi tiếp vào B6), `destroy()` tự gọi `handle.close()` để tắt đèn webcam và xoá `store.clearActiveVision()`.
2. **Trạng thái thử nghiệm camera thật trên máy tính này:**
   - **Đã thử nghiệm thành công trên camera thật của máy tính.**
   - Thiết bị phát hiện qua trình duyệt: `Integrated Camera (174f:246f)` (`facingMode: "user"`, `640×480` @ `30 fps`, luồng hiển thị B4 `640×360` lật gương `scaleX(-1)` phủ lớp tối `74%`).
   - Kết quả chạy thật `#/b4-can-chinh?module=cpr` (không bật `?fake=1`): trình duyệt mở camera trước thành công (`hasLiveVideoDom: true`), nạp MediaPipe Pose thật từ `web/vision/pose.js`, ghi `activeVision` vào `store` (`isFakeVision: false`), đo độ sáng khung hình qua `<canvas>` `32×18` và cập nhật lời nhắc căn chỉnh thời gian thực (`"Tôi không thấy bạn"` → `"Lùi máy ra một chút, tôi chưa thấy vai bạn"` → giữ đủ 2,0 giây liên tục thì khoá sang B5).

---

## 4. Chữ chưa có nguồn Figma trực tiếp

Mọi màn chụp theo `?state=` đều dùng **100% nguyên văn chữ trong Figma**. Trong luồng chạy tương tác thực tế có 4 câu biến thiên theo ngữ cảnh chưa có khung vẽ riêng trên Figma, đã chọn từ chuỗi gần nhất có thật trong Figma/Spec:

1. **B2 CPR khi người dùng đổi sang thuận tay trái (`dominantHand === "left"` từ A3.1 `77:355`):**
   - `"Máy đặt chéo 45° so với gối, bên trái bạn, cách khoảng 2 m"` và `"Theo tay thuận: Trái. Đổi trong Cài đặt phiên tập."` (đối xứng trực tiếp với `"bên phải bạn"` / `"Phải"` ở `79:56`, `79:61`).
2. **B4 CPR khi chọn đạo cụ là `"Búp bê tập CPR"` hoặc `"Thú bông"` ở B1:**
   - Thay danh từ đạo cụ tương ứng vào mẫu câu gốc của `80:59` / `80:84`: `"Đặt búp bê tập CPR vào khung này"`, `"Búp bê tập CPR nằm trong khung"`, `"Đã khoá vị trí búp bê tập CPR"` (và tương tự với `"thú bông"`).
3. **B4 CPR khi phòng quá tối (`computeRgbaLuminance < 42`):**
   - Câu nhắc sửa: `"Bật thêm đèn để camera nhìn rõ hơn"` (Figma `80:59` mới vẽ mẫu trường hợp thiếu vai `"Lùi máy ra một chút, tôi chưa thấy vai bạn"`).
4. **B4 Cầm máu trong luồng chạy thực (`?module=cam-mau` không kèm `?state=cam-mau`):**
   - Hiển thị nút tự xác nhận dùng lại nguyên văn chuỗi `"Tôi đã làm được"` từ màn `A1.2 Kỹ năng tự xác nhận` (`76:428`), và nhãn khi bật điều kiện khăn dùng `"Khăn sạch"` (`79:36`).

---

## 5. Đề xuất cho Gói 0

Không sửa bất kỳ tệp nào của Gói 0 (`tokens.css`, `components.css`, `js/components/*`). Có 2 đề xuất nhỏ cho vòng ghép nhánh:

1. **Bổ sung biến cỡ chữ đếm ngược `--font-size-session-countdown: 200px` vào `tokens.css` & `DESIGN.md`:**
   - Figma `B5 Đếm ngược` (`80:172`) và Spec mục 5.4 quy định kiểu chữ `Session/Countdown` cỡ `200px` cho số đếm ngược `3 – 2 – 1` nhìn từ 2 m. Hiện `tokens.css` mới dừng ở `--font-size-session-rate: 62px`, nên `goi3.css` đang khai báo `font-size: 200px` cục bộ (tạo 1 cảnh báo nhẹ dạng *advisory* `design-system-font-size` khi quét tĩnh `goi3.css`).
2. **Bổ sung icon `chevron-left` vào `web/app/js/components/icons.js`:**
   - Các màn dọc Khu A và Khu B (`A1`, `A1.1`, `A1.2`, `A3.*`, `B1`, `B2`, `C1`) đều có nút quay lại đầu màn. Hiện `icons.js` mới có `chevron-right` và `chevron-down`, nên Gói 3 đang dựng tạm `createChevronLeftIcon` trong `js/screens/goi3/shared.js`.

---

## 6. Kết quả `impeccable detect` & Kiểm thử tự động

### 6.1 `impeccable detect`
- **Quét trình duyệt thực tế qua CDP trên toàn bộ 15 trạng thái màn hình (`390×844` cho B1–B3, `844×390` cho B4–B5):**
  - `b1-dao-cu` (`cpr`, `cam-mau`): `exit=0`, **`0 findings`**
  - `b2-dat-may` (`cpr`, `cam-mau`, `loa-dang-tat`, `pin-yeu`): `exit=0`, **`0 findings`**
  - `b3-xoay-ngang` (`xoay-ngang`, `tai-bo-nhan-dien`, `loi-mang`): `exit=0`, **`0 findings`**
  - `b4-can-chinh` (`chua-dat`, `dang-khoa`, `cam-mau`): `exit=0`, **`0 findings`**
  - `b5-muc-tieu` (`muc-tieu-cap-1`, `tinh-huong-cap-3`, `dem-nguoc`): `exit=0`, **`0 findings`**
- **Quét tĩnh (`index.html`, `dev.html`, `css/screens/goi3.css`, `js/screens/goi3`, `js/fixtures/goi3.js`):**
  - `exit=0` (`0 errors`, `0 warnings`, `1 advisory` duy nhất `design-system-font-size` tại `font-size: 200px` của số đếm ngược B5 theo Figma `80:172` — đã nêu ở mục Đề xuất cho Gói 0).

### 6.2 Kiểm thử tự động (`node --test`)
- `cd web && npm test`: **14 / 14 đạt** (bộ kiểm thử thị giác máy tính `web/vision`).
- `cd web && npm run test:app`: **18 / 18 đạt** (14 bài kiểm thử Gói 0 + Gói 0b và 4 bài kiểm thử mới trong `web/app/test/goi3-setup.test.mjs`: render 15 trạng thái B1–B5 + trợ năng + cấm glyph/manikin/FAB 115, căn chỉnh liên tục đúng 2 giây + đo sáng + giọng đọc 6 giây, tải trước theo byte vào Cache Storage + `sw.js` phục vụ ngoại tuyến + nút `"Thử lại"`, và chạy thông chế độ giả `?fake=1` truyền `vision` qua `store` sang `b6-cpr` / `b6-cam-mau`).
