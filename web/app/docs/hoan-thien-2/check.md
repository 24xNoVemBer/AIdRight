# Báo Cáo Kiểm Tra — Việc 14 Hoàn Thiện Đ1 (Mục 3 & Mục 4 · `ui/hoan-thien-2`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/hoan-thien-2` · Phạm vi giao: **chỉ Mục 3 (Minh hoạ A0/A0c) và Mục 4 ("Đã sửa" B6)** trong `docs/agent-tasks/14-hoan-thien-d1.md` (giữ nguyên 100% `web/app/sw.js`, `web/app/tools/precache.mjs`, `web/app/js/screens/goi3/b4-can-chinh.js` và `web/vision/*`).

---

## 1. Mục 3 — Ảnh Minh Hoạ Thật Ở A0 / A0c (`web/app/js/screens/goi1/*`, `web/app/css/screens/goi1.css`, `web/app/js/fixtures/goi1.js`)

### 1.1 Nội dung đã sửa
- **Bỏ hoàn toàn chữ mô tả chỗ đặt hình của bản low-fi trên màn hình:** Xoá phần tử `<figcaption class="onboard-stage__caption">` trên cả 4 khung có vùng minh hoạ của Gói 1 (`a0-chao-1`, `a0-chao-2`, `a0-chao-3`, `a0c-quyen-camera?state=xin-quyen`) và xoá quy tắc `.onboard-stage__caption` trong `web/app/css/screens/goi1.css`.
- **Chuyển nguyên văn câu mô tả từ Figma vào `aria-label`:** Hàm dùng chung `renderOnboardStageGraphic()` trong `web/app/js/screens/goi1/onboarding-shared.js` đưa nguyên văn chuỗi mô tả vào `aria-label` (và `alt` đối với `<img>` trong `Illustration`, `role="img" aria-label="..."` đối với `Pictogram`) cho trình đọc màn hình, không hiển thị chữ trên giao diện.
- **Thay bằng `Illustration` có sẵn ở `A0 Chào – 1/3` (`76:6`):** Dùng `createIllustration({ type: "đặt máy CPR", label: "Điện thoại trên chân máy, nhìn người đang tập" })` (`./assets/illustrations/h4-dat-may.svg`) từ `web/app/js/components/illustration.js`; đặt `.onboard-stage .illustration-frame` nền trong suốt, không viền/đệm lồng nhau để không tạo thẻ lồng thẻ (`nested-cards = 0`).

### 1.2 Bảng đối chiếu các màn bị ảnh hưởng & Ảnh trước / sau (`390×844`)

| # | Mã màn (`id`) | Trạng thái (`?state=`) | Node Figma | Thành phần hình hiển thị | Nhãn trợ năng (`aria-label`, ẩn trên màn) | Ảnh trước | Ảnh sau |
|---:|---|---|:---:|---|---|---|---|
| 1 | `a0-chao-1` | `mac-dinh` | `76:6` (`76:8`) | `Illustration` `type="đặt máy CPR"` (`h4-dat-may.svg`) | `"Điện thoại trên chân máy, nhìn người đang tập"` | `a0-chao-1-truoc.png` | `a0-chao-1-sau.png` & `../goi1/a0-chao-1-mac-dinh.png` |
| 2 | `a0-chao-2` | `mac-dinh` | `76:19` (`76:21`) | `Pictogram` `kind="giọng nói"` (`90:8`, `96×96`) *(chưa có Illustration riêng)* | `"Loa điện thoại đọc lời nhắc"` | `a0-chao-2-truoc.png` | `a0-chao-2-sau.png` & `../goi1/a0-chao-2-mac-dinh.png` |
| 3 | `a0-chao-3` | `mac-dinh` | `76:32` (`76:34`) | `Pictogram` `kind="riêng tư"` (`90:10`, `96×96`) *(chưa có Illustration riêng)* | `"Video ở lại trong điện thoại"` | `a0-chao-3-truoc.png` | `a0-chao-3-sau.png` & `../goi1/a0-chao-3-mac-dinh.png` |
| 4 | `a0c-quyen-camera` | `xin-quyen` | `76:71` (`76:73`) | `Pictogram` `kind="camera"` (`90:14`, `96×96`) *(chưa có Illustration riêng)* | `"Camera nhìn tư thế, không quay phim"` | `a0c-quyen-camera-xin-quyen-truoc.png` | `a0c-quyen-camera-xin-quyen-sau.png` & `../goi1/a0c-quyen-camera-xin-quyen.png` |

*(Các màn Gói 1 không có khung minh hoạ gồm `a0-an-toan`, `a0c-quyen-camera` `tu-choi-ios` / `tu-choi-android` và 3 trạng thái `home` giữ nguyên không đổi).*

### 1.3 Ghi nhận các khung chưa có hình phù hợp trong `js/components/illustration.js`
Hiện `web/app/js/components/illustration.js` có 5 nhóm hình chuẩn hoá token `tokens.css`: `ép tim` (`h1-ep-tim-len.svg`, `h1-ep-tim-xuong.svg`), `đặt tay` (`h2-dat-tay.svg`), `cầm máu` (`h3-cam-mau.svg`), `đặt máy CPR` (`h4-dat-may.svg`) và `đạo cụ` (`h5-*.svg`). Theo đúng yêu cầu Mục 3 (**không tự vẽ hình mới có người thật**), 3 khung dưới đây chưa có biến thể `Illustration/*` tương ứng nên giữ `Pictogram` chuẩn Gói 0 với `aria-label`:
1. **`a0-chao-2` (`76:19` — "Sửa ngay bằng giọng nói", hình H7):** Chưa có hình minh hoạ điện thoại trên chân máy phát sóng âm lời nhắc khi người tập đang ép tim → giữ `Pictogram` `kind="giọng nói"` (`90:8`).
2. **`a0-chao-3` (`76:32` — "Video không rời máy", hình H8):** Chưa có hình minh hoạ điện thoại kèm ổ khoá và biểu tượng đám mây gạch chéo → giữ `Pictogram` `kind="riêng tư"` (`90:10`).
3. **`a0c-quyen-camera` (`76:71`, `state=xin-quyen` — "Cho phép dùng camera", hình H9):** Chưa có hình minh hoạ màn hình điện thoại hiển thị khung xương tư thế không có nút quay phim → giữ `Pictogram` `kind="camera"` (`90:14`).

---

## 2. Mục 4 — "Đã Sửa" Giữ Đúng Khi Hiện Liên Tiếp Ở B6 (`web/app/js/components/session-hud.js`, `web/app/js/screens/goi4/session-view.js`)

### 2.1 Nội dung đã sửa
1. **`web/app/js/components/session-hud.js`:**
   - Khi nhận `requestedStatus === "danger"` (bao gồm cả trường hợp Cầm máu nhấc tay `mode === "bleed"` + `holdState === "lifted"` / `status === "lifted"`), bật cờ `hadDangerBeforeResolve = true`.
   - Khi nhận `requestedStatus === "resolved"`: nếu `hadDangerBeforeResolve === true` thì giữ nguyên `effectiveStatus = "resolved"` **và không xoá `hadDangerBeforeResolve`**, cho phép các lần `hud.update({ status: "resolved", ... })` liên tiếp trong suốt khoảng `1,5 giây` (khi đồng hồ giây nhảy hoặc `audioPlaying` bật/tắt) đều giữ đúng `data-status="resolved"`.
   - Khi nhận bất kỳ trạng thái nào khác (`"ok"`, `"warn"`, `"measuring"`, `"paused"`), đặt lại `hadDangerBeforeResolve = false`.
   - Bảo toàn nghiêm ngặt quy tắc `AGENTS.md`: nếu gọi `status: "resolved"` khi chưa qua `"danger"` (khởi tạo trực tiếp `"resolved"`, hoặc chuyển từ `"warn"` / `"ok"` / `"measuring"` / `"paused"` sang `"resolved"`), `effectiveStatus` luôn bị hạ về `"ok"` (không bao giờ có trạng thái `"đã sửa"` cho cảnh báo).
2. **`web/app/js/screens/goi4/session-view.js`:**
   - Xoá bỏ hoàn toàn cả hai đoạn mồi giả `status: "danger"` (`dangerCommand: "Đặt nạn nhân nằm xuống!"`) trong `createB6HudRenderer()` (khi khởi tạo và trong `applyState()`).

### 2.2 Đối chiếu ảnh chụp màn B6 bị ảnh hưởng (`844×390`)

| Mã màn (`id`) | Trạng thái (`?state=`) | Node Figma | Ảnh trước | Ảnh sau | Ghi chú đối chiếu |
|---|---|:---:|---|---|---|
| `b6-cpr` | `da-sua` | `80:319` | `b6-cpr-da-sua-truoc.png` | `b6-cpr-da-sua-sau.png` & `../goi4/b6-cpr-da-sua.png` | Giữ nguyên 100% bố cục không giật (`CLS = 0.0px`), huy hiệu `✓`, lời nhắc `"Tốt. Tiếp tục ép tim"`, câu phụ `"Lỗi vẫn được ghi vào kết quả"` và viền tiến độ 5 đoạn `6px`. |

---

## 3. Cách Kiểm Tra, Kết Quả Test & `impeccable detect`

### 3.1 Lệnh kiểm tra đã chạy
```bash
# 1. Cập nhật danh mục precache.json (không sửa precache.mjs / sw.js)
node web/app/tools/precache.mjs

# 2. Chạy toàn bộ 3 bộ kiểm thử tự động
cd web && npm test && npm run test:app && npm run test:instructor

# 3. Chụp lại các màn hình bị ảnh hưởng bằng Chrome Headless (CDP)
node web/app/tools/shoot.mjs --id=a0-chao-1
node web/app/tools/shoot.mjs --id=a0-chao-2
node web/app/tools/shoot.mjs --id=a0-chao-3
node web/app/tools/shoot.mjs --id=a0c-quyen-camera --state=xin-quyen
node web/app/tools/shoot.mjs --id=b6-cpr --state=da-sua
```

### 3.2 Kết quả kiểm thử tự động (`node --test`)
- `npm test` (`web/vision/test/*.test.mjs`): **14 / 14 đạt**.
- `npm run test:app` (`web/app/test/*.test.mjs`): **47 / 47 đạt** — trong đó đã cập nhật và bổ sung kiểm thử cho cả 2 mục:
  - `goi1-home-onboarding.test.mjs`: kiểm tra `a0-chao-1` dựng `Illustration` `type="đặt máy CPR"` (`h4-dat-may.svg`), cả 4 khung `a0-chao-1`, `a0-chao-2`, `a0-chao-3`, `a0c-quyen-camera` đều gắn đúng `aria-label` nguyên văn và không xuất hiện `<figcaption>` hay chuỗi mô tả trong `textContent`.
  - `session-b6.test.mjs` & `goi4-screens.test.mjs`: kiểm tra `createSessionHud` và `createB6HudRenderer` giữ `data-status="resolved"` qua nhiều lần cập nhật liên tiếp (đổi `timerValue`, đổi `audioPlaying`) sau một lần `danger` mà không cần mồi `danger`, tự đặt lại khi về `ok`/`warn`, và từ chối `resolved` ngay sau `warn` hoặc khi khởi tạo trực tiếp không qua `danger`.
- `npm run test:instructor` (`web/instructor/test/*.test.mjs`): **7 / 7 đạt**.

### 3.3 Kết quả `impeccable detect` (`v4.9.1`)
- **Quét tĩnh mã nguồn đã sửa** (`web/app/css/screens/goi1.css`, `web/app/js/screens/goi1`, `web/app/js/fixtures/goi1.js`, `web/app/js/components/session-hud.js`, `web/app/js/screens/goi4/session-view.js`):
  - Kết quả: `[]` (**`0` errors, `0` warnings, `0` advisories**).
- **Quét kết xuất trình duyệt thực tế (`--viewport 390x844` & `844x390`)** trên cả 5 tuyến bị ảnh hưởng (`#/a0-chao-1?state=mac-dinh`, `#/a0-chao-2?state=mac-dinh`, `#/a0-chao-3?state=mac-dinh`, `#/a0c-quyen-camera?state=xin-quyen`, `#/b6-cpr?state=da-sua`):
  - Kết quả: `[]` (**`0` errors, `0` warnings, `0` advisories**, `0` lỗi console).
