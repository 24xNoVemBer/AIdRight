# Kế hoạch Thực hiện UI Đợt 1 (Đ1) — First AIde

> **Tài liệu tham chiếu chính:** `AGENTS.md`, `docs/specs/2026-11-14-ui-ux-mvp-design.md`, `web/vision/README.md`, xuất dữ liệu Figma `0R6q7yDNWMyeBdWrxbrrhP` (`71:2`, `71:3`, `71:6`) tại `E:/Project/First_AIde/design/hifi-ref/figma/` và hệ design tokens hi-fi chốt tại `D:/MovedFromC/orca-workspaces/First_AIde/ui-hifi-final/design/hifi/final/`.

---

## 1. Đánh giá & Đề xuất Nền tảng (Platform Decision)

### 1.1 So sánh giữa Expo/React Native (nhúng WebView) và PWA (Web App di động)

| Tiêu chí đánh giá | (a) Expo / React Native (WebView nhúng `web/vision`) | (b) PWA (Progressive Web App di động thuần) |
| :--- | :--- | :--- |
| **1. Camera + MediaPipe Pose trên Android/iOS** | **Rủi ro cao:** WKWebView trên iOS bị giới hạn hiệu năng WebGL/WASM và quyền camera. Độ trễ cầu nối `postMessage` (15 khung/giây) dễ gây nghẽn luồng UI. | **Rất tốt:** Chạy trực tiếp qua `getUserMedia` + WebGL/WASM MediaPipe trong trình duyệt (Chrome/Safari). Đã kiểm chứng chạy ổn định trên Safari iOS (13/11). |
| **2. Khóa màn ngang khi tập (Landscape)** | **Tốt:** Dùng `expo-screen-orientation` khóa cứng chiều xoay native trên cả hai hệ điều hành. | **Khá:** Android hỗ trợ `screen.orientation.lock('landscape')`. iOS Safari cần nhắc người dùng tắt Portrait Orientation Lock khi vào bước B3. |
| **3. Gọi số khẩn cấp `tel:115`** | **Tốt:** Gọi qua API `Linking.openURL('tel:115')` sau khi người dùng bấm xác nhận. | **Tốt:** Thẻ `<a href="tel:115">` mở trực tiếp trình gọi điện thoại trên cả iOS và Android khi bấm xác nhận. |
| **4. Hoạt động ngoại tuyến (Offline 100%)** | **Tốt:** Code bundle lưu trên máy; cần cơ chế đóng gói model `pose_landmarker_full.task` (9 MB) vào app bundle. | **Tốt:** Dùng Service Worker (Cache Storage) lưu trữ toàn bộ code, assets, font chữ và file model 9 MB sau lần tải đầu tiên ở màn B3. |
| **5. Thời gian hoàn thành (đến 25/11)** | **Không khả thi:** Tốn nhiều ngày thiết lập môi trường Expo, build native client, debug WebView bridge, cấp quyền camera trên hai nền tảng. | **Rất khả thi:** Tái sử dụng trực tiếp 100% mã nguồn `web/vision`, bộ tokens và CSS component đã chốt, kiểm thử ngay trên điện thoại qua `web/serve.py`. |

### 1.2 Đề xuất chọn: Progressive Web App (PWA)

* **Lý do đề xuất:**
  1. **Khả thi về tiến độ (25/11/2026):** PWA cho phép ghép trực tiếp module thị giác `web/vision` (đã có `signal.js`, `rate.js`, `pose.js`) với giao diện web HTML/CSS/JS mà không gặp độ trễ hay lỗi phân mảnh WebView trên iOS.
  2. **Tối ưu trải nghiệm phiên tập:** Giữ tốc độ xử lý khung hình 15 Hz mượt mà, không tốn chi phí truyền tuần tự hóa JSON qua cầu nối native-web.
  3. **Tương thích hoàn toàn mục tiêu Đ1:** Đáp ứng gọi `tel:115`, lưu lịch sử qua IndexedDB/localStorage nội bộ, hoạt động offline 100% nhờ Service Worker.
* **Rủi ro & Biện pháp khắc phục:**
  - *Rủi ro xoay màn hình trên iOS:* Safari iOS chặn `ScreenOrientation.lock()`.
  - *Biện pháp:* Tại bước B3 (Xoay ngang), hiển thị thông báo đồ họa rõ ràng nhắc người dùng xoay ngang điện thoại và mở khoá xoay màn hình; hệ thống CSS dùng `@media (orientation: landscape)` để thích ứng layout tự nhiên.

---

## 2. Cấu trúc thư mục ứng dụng (Mô tả kiến trúc)

Ứng dụng web PWA được tổ chức theo module chức năng, tách biệt rõ giữa giao diện, máy trạng thái logic và luồng thị giác:

```text
First_AIde/
├── web/
│   ├── vision/                     # Module thị giác máy tính hiện có (CHỈ ĐỌC, KHÔNG SỬA)
│   │   ├── pose.js
│   │   ├── rate.js
│   │   ├── signal.js
│   │   └── README.md
│   ├── app/                        # Ứng dụng MVP Đ1
│   │   ├── index.html              # Shell chính cho ứng dụng học viên (A, B, C)
│   │   ├── instructor.html         # Portal cho web giảng viên (D)
│   │   ├── sw.js                   # Service Worker phục vụ chạy ngoại tuyến 100%
│   │   ├── manifest.json           # Khai báo PWA (standalone, icons, theme-color)
│   │   ├── assets/
│   │   │   ├── fonts/              # Font Be Vietnam Pro (.woff2 nội bộ)
│   │   │   ├── icons/              # Bộ SVG icon 2px than chì/cobalt/đỏ
│   │   │   ├── pictograms/         # Pictogram kỹ thuật 48x48 (CPR, cầm máu...)
│   │   │   └── audio/              # File âm thanh bíp nhịp 110 bpm, lời nhắc mẫu
│   │   ├── css/
│   │   │   ├── tokens.css          # Design tokens (màu, typography, spacing, radius)
│   │   │   ├── components.css      # Toàn bộ UI component theo Design system
│   │   │   └── layout.css          # Khung app dọc 390x844 và HUD ngang 844x390
│   │   └── js/
│   │       ├── core/
│   │       │   ├── state-machine.js # Quản lý luồng chuyển màn hình (A, B, C, D)
│   │       │   ├── session-logic.js # Quy tắc phiên tập CPR và Cầm máu
│   │       │   ├── audio-manager.js # Phát tiếng bíp nhịp và lời nhắc giọng nói
│   │       │   └── storage.js       # Lưu trữ lịch sử phiên nội bộ (IndexedDB)
│   │       ├── components/          # Render và xử lý sự kiện component giao diện
│   │       │   ├── button.js
│   │       │   ├── ready-panel.js
│   │       │   ├── status-band.js
│   │       │   ├── rate-ring.js
│   │       │   ├── progress-bar.js
│   │       │   └── fab-115.js
│   │       └── screens/             # Điều khiển hiển thị từng màn hình cụ thể
│   │           ├── home.js          # Trang chủ (người mới, đang học)
│   │           ├── onboarding.js    # A0 Chào, an toàn, quyền camera
│   │           ├── module-detail.js # A1, A1.1, A1.2, A1.3
│   │           ├── session.js       # B1 -> B7 (căn chỉnh, đếm ngược, HUD B6, kết quả)
│   │           ├── station.js       # C1 -> C6 (chế độ trạm)
│   │           └── instructor.js    # D0 -> D8 (web giảng viên)
```

---

## 3. Bảng Ánh xạ Design Tokens (Figma ↔ tokens.css Hi-Fi Chốt)

Bảng ánh xạ biến Figma từ trang `Design system` (`71:2`) sang biến CSS đã được chốt chuẩn tại `design/hifi/final/assets/tokens.css`:

### 3.1 Màu sắc (Colors)

| Biến Figma | Token CSS trong `tokens.css` | Giá trị chốt (Hi-Fi) | Ghi chú & Điểm tối ưu/lệch so với Figma gốc |
| :--- | :--- | :--- | :--- |
| `color/bg/app` | `--color-bg-app` | `#F8F7F4` | **Khớp 100%:** Bề mặt giấy ấm tiêu chuẩn cho chế độ cầm tay. |
| `color/bg/card` | `--color-bg-card` | `#FFFFFF` | **Khớp 100%:** Nền thẻ tương tác và bảng kết quả lâm sàng. |
| *(bổ sung hi-fi)* | `--color-bg-subtle` | `#ECEAE4` | Khay chìm "Sắp có" và bề mặt phụ tương phản nhẹ. |
| *(bổ sung hi-fi)* | `--color-bg-scrim` | `rgba(15, 23, 32, 0.60)` | Lớp che phủ nền khi mở hộp xác nhận Gọi 115. |
| `color/text/primary` | `--color-text-primary` | `#0F1720` | **Tối ưu hi-fi:** Figma gốc là `#1F2933`. Hi-fi dùng `#0F1720` để nâng tương phản lên **16.84:1** trên `#F8F7F4`. |
| `color/text/secondary` | `--color-text-secondary` | `#3E4C59` | **Tối ưu hi-fi:** Figma gốc là `#5B636D`. Hi-fi dùng `#3E4C59` đạt **8.23:1** (vượt chuẩn 4.5:1). |
| *(bổ sung hi-fi)* | `--color-text-muted` | `#4A5562` | Màu chữ phụ trợ đạt **7.08:1**. |
| `color/on-brand` | `--color-on-brand` | `#FFFFFF` | **Khớp 100%:** Chữ trắng trên nền thương hiệu Cobalt. |
| `color/brand/cobalt` | `--color-brand-cobalt` | `#1751C5` | **Tối ưu hi-fi:** Figma gốc là `#1F5FD1`. Hi-fi chỉnh sang `#1751C5` để chữ trắng `#FFFFFF` đạt **6.95:1** (Figma cũ chỉ đạt 4.6:1, sát ngưỡng). |
| `color/brand/cobalt-soft` | `--color-brand-cobalt-subtle` | `#E7F0FE` | **Tối ưu hi-fi:** Figma gốc `#E3ECFB`. Dùng cho thẻ mở khoá cấp mới và nền Pictogram. |
| `color/brand/cobalt-ink` | `--color-brand-cobalt-ink` | `#0F3A8D` | **Tối ưu hi-fi:** Figma gốc `#16449A`. Đạt **9.10:1** trên nền `#E7F0FE`. |
| *(bổ sung hi-fi)* | `--color-brand-cobalt-hover` | `#12409E` | Trạng thái hover của nút bấm chính. |
| *(bổ sung hi-fi)* | `--color-brand-cobalt-deep` | `#0E3582` | Rãnh rỗng của thanh tiến độ ProgressBar trên nền Cobalt. |
| `color/border` | `--color-border-divider` | `#E2DFD7` | Đường kẻ chia phân cách nhẹ bên trong thẻ. |
| *(bổ sung hi-fi)* | `--color-border-default` | `#7E868F` | **Tối ưu hi-fi:** Figma gốc dùng `#E1DED7` (tương phản chỉ 1.27:1). Hi-fi chốt `#7E868F` để viền thẻ đạt **3.44:1** (đạt chuẩn phi văn bản ≥ 3:1). |
| *(bổ sung hi-fi)* | `--color-border-strong` | `#64748B` | Viền nút bấm phụ và nét bóng thoại FAB 115 (đạt **4.76:1** trên `#FFFFFF`). |
| `color/session/bg` | `--color-session-bg` | `#0B1015` | **Tối ưu hi-fi:** Figma gốc `#12171D`. Hi-fi chốt `#0B1015` đen sâu hơn để tăng tương phản từ cự ly 2 m. |
| *(bổ sung hi-fi)* | `--color-session-scrim` | `rgba(11, 16, 21, 0.74)` | Lớp phủ tối 74% trên luồng camera thật theo đúng `AGENTS.md`. |
| `color/session/text` | `--color-session-text` | `#FFFFFF` | **Khớp 100%:** Lời nhắc và thông số chữ trắng trong phiên tập. |
| `color/session/text-secondary` | `--color-session-text-secondary` | `#E2E8F0` | **Tối ưu hi-fi:** Figma gốc `#AEB6C2`. Nâng tương phản để đọc rõ từ 2 m. |
| *(bổ sung hi-fi)* | `--color-session-seg-done` | `#FFFFFF` | Đoạn viền tiến độ đã hoàn thành (đáy B6). |
| *(bổ sung hi-fi)* | `--color-session-seg-active` | `#A3B1C2` | Đoạn viền tiến độ đang thực hiện. |
| *(bổ sung hi-fi)* | `--color-session-seg-todo` | `rgba(255, 255, 255, 0.36)` | Đoạn viền tiến độ chưa làm. |
| *(bổ sung hi-fi)* | `--color-session-danger-bg` | `rgba(185, 28, 28, 0.94)` | Lớp phủ đỏ toàn màn dừng phiên khi gặp lỗi nguy hiểm. |
| `color/status/ok` | `--color-status-correct` | `#22C55E` | **Khớp 100%:** Chấm thao tác đúng nhịp (B6) và bước đạt chuẩn (B7). |
| `color/status/ok-ink` | `--color-status-correct-ink` | `#14532D` | **Tối ưu hi-fi:** Chữ trên chip trạng thái đúng (đạt **8.30:1**). |
| `color/status/warn` | `--color-status-warning` | `#F59E0B` | **Khớp 100%:** Dải cảnh báo đáy B6 (`TAY RỜI NGỰC`, `CHẬM`). |
| `color/status/danger` | `--color-status-danger` | `#EF4444` | **Khớp 100%:** Biểu tượng ống nghe & chữ thập đỏ trong FAB 115. |
| *(bổ sung hi-fi)* | `--color-status-danger-solid` | `#C81E1E` | **Bổ sung bắt buộc:** Nền nút gọi thật `<a href="tel:115">` trong hộp thoại xác nhận (đạt **5.74:1**). |

### 3.2 Kiểu chữ (Typography — Duy nhất họ chữ Be Vietnam Pro)

| Kiểu chữ Figma | Token CSS | Cỡ chữ / Độ đậm | Ghi chú & Điểm chốt |
| :--- | :--- | :--- | :--- |
| `Session/Rate` | `--font-size-session-rate` | `62px` / Bold (700) | Figma gốc để 48px; hi-fi chốt `62px` căn giữa vòng nhịp 164px để đọc rõ từ 2 m. |
| `Session/Prompt` | `--font-size-session-prompt` | `54px` / Bold (700) | Lời nhắc hành động duy nhất trên B6 (`Tốt, giữ nhịp`, `Giữ tay trên ngực`). |
| `Session/StatusBand` | `--font-size-session-band` | `48px` / Bold (700) | Tên lỗi in hoa trên dải cảnh báo hổ phách đáy B6 (`TAY RỜI NGỰC`). |
| `Session/Bar` | `--font-size-session-bar` | `20px` / SemiBold (600) | Thanh trên B6 (`CPR · Cấp 2 · Ép tim`, `Đã tập 1:24`). |
| `App/Title` (Figma 24px) | `--font-size-app-display` | `28px` / Bold (700) | Lời chào Trang chủ (`Chào bạn`) và kết luận B7 (`Đạt`). |
| `App/Title` | `--font-size-app-title` | `20px` / Bold (700) | Tiêu đề thẻ chính (`CPR · Cấp 1`) và hộp xác nhận (`Gọi 115 ngay bây giờ?`). |
| `App/Heading` | `--font-size-app-heading` | `16px` / Bold (700) | Tiêu đề danh mục `Module` và bảng kết quả B7. |
| `App/Label` | `--font-size-app-label` | `15px` / SemiBold (600) | Chữ trên nút bấm 48px và tên module trong danh sách. |
| `App/Body` | `--font-size-app-body` | `14px` / Regular (400) | Dòng giải thích trong thẻ chính và nội dung các bước. |
| `App/Caption` | `--font-size-app-caption` | `13px` / Medium (500) | Nhãn 3 tab dưới và dòng chip trạng thái. |

> **Quy tắc chữ số Tabular:** Áp dụng lớp `.tnum` (`font-variant-numeric: tabular-nums lining-nums`) riêng cho các con số đếm động, nhịp tim và đồng hồ để tránh giật giao diện (CLS = 0.0px). Không áp dụng lên số thứ tự của bài tập trong văn xuôi.

### 3.3 Khoảng cách & Bo góc (Spacing & Radius)

* **Khoảng cách (`space/*`):** `--space-4` (4px), `--space-6` (6px), `--space-8` (8px), `--space-10` (10px), `--space-12` (12px), `--space-14` (14px), `--space-16` (16px), `--space-20` (20px), `--space-24` (24px), `--space-28` (28px), `--space-32` (32px), `--space-34` (34px), `--space-40` (40px), `--space-88` (88px).
  *(Khoảng đệm đáy `88px` là bắt buộc trên Trang chủ để nút nổi FAB 115 không che khuất dòng danh sách cuối cùng).*
* **Bo góc (`radius/*`):** `--radius-6` (6px), `--radius-8` (8px), `--radius-12` (12px - nút bấm), `--radius-16` (16px - thẻ card), `--radius-full` (9999px - FAB 115, vòng nhịp, chip).

---

## 4. Danh mục Component từ Trang "Design system" (Node 71:2)

Trích xuất đầy đủ 30 nhóm component từ Figma node `71:2`, kèm danh sách biến thể:

| STT | Component | Node ID | Các biến thể (Variants) | Mục đích sử dụng |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `Button` | `74:19` | `kind=primary\|secondary\|text\|danger`, `size=md\|lg` *(hi-fi thêm `btn--inverse`)* | Nút bấm thao tác trên toàn app. |
| 2 | `ProgressBar` | `74:29` | `pct=0\|25\|50\|75\|100` | Thanh tiến độ module và thẻ chính. |
| 3 | `Card/Hero` | `74:50` | `type=new\|continue\|review` | Thẻ bài tập chính ở đầu Trang chủ. |
| 4 | `Card/Module` | `74:65` | `state=new\|progress\|done\|soon` | Danh sách module (CPR, Cầm máu, Sắp có). |
| 5 | `LevelPath/Step` | `74:120` | `level=1\|2\|3`, `state=done\|current\|locked` | Lộ trình 3 cấp trong màn chi tiết module. |
| 6 | `StatusChip` | `74:133` | `status=ok\|warn\|danger\|unscored\|unseen\|interrupted` | Nhãn trạng thái chấm điểm từng bước. |
| 7 | `ListRow/History` | `74:134` | *(Dòng lịch sử kèm chip và mũi tên)* | Hiển thị các buổi tập trong tab Tiến độ. |
| 8 | `TabBar` | `74:171` | `active=tap\|tiendo\|canhan` | Thanh điều hướng 3 tab cố định ở đáy (cao 64px). |
| 9 | `BadgeĐợt` | `74:176` | `dot=1\|2` | Nhãn phân loại đợt phát triển Đ1/Đ2. |
| 10 | `Input` | `74:177` | *(Field nhập văn bản)* | Ô nhập tên lớp, mã học viên, PIN trạm. |
| 11 | `Select` | `74:181` | *(Field chọn thả xuống)* | Ô chọn loại lớp, module, đạo cụ. |
| 12 | `Dialog` | `74:186` | *(Modal dialog tiêu đề, nội dung, 2 nút)* | Hộp thoại xác nhận gọi 115, xoá dữ liệu. |
| 13 | `Session/TopBar` | `75:6` | *(Thanh trên ngang 844x56)* | Header phiên tập: Tên bài, thời gian, nút tạm dừng. |
| 14 | `Session/RateRing` | `75:32` | `state=measuring\|ok\|slow\|fast` | Vòng nhịp ép tim trung tâm (đo nhịp bpm). |
| 15 | `Session/HoldTimer` | `75:43` | `state=ok\|lifted` | Vòng đếm thời gian giữ ép cho Cầm máu. |
| 16 | `Session/Counter` | `75:53` | `type=compress\|breath\|cycle` | Bộ đếm (chỉ dùng cho kết quả B7, cấm trên HUD B6). |
| 17 | `Session/DangerOverlay`| `75:54` | *(Màn phủ đỏ toàn màn hình)* | Dừng phiên lập tức khi gặp lỗi nguy hiểm. |
| 18 | `Setup/Condition` | `75:65` | `met=true\|false` | Điều kiện căn chỉnh camera tại bước B4. |
| 19 | `Station/NameTile` | `75:78` | `state=default\|done\|busy\|consent-missing` | Ô tên học viên trong lưới trạm C3. |
| 20 | `Web/StationCard` | `75:97` | `state=online\|offline\|pending` | Thẻ trạng thái từng trạm trên web D4. |
| 21 | `Web/StudentCell` | `75:106`| `state=notyet\|active\|pass\|fail` | Ô trạng thái học viên trên web D4. |
| 22 | `Pictogram` | `90:20` | `kind=đặt máy\|giọng nói\|riêng tư\|tay\|camera\|trống\|xoay` | Bộ 7 biểu tượng kỹ thuật nét đơn 2px. |
| 23 | `QR` | `90:21` | *(Khung hiển thị mã QR)* | Mã QR kết nối trạm (C1) và hiển thị trên web (D4). |
| 24 | `Session/StatusBand` | `90:237`| `state=measuring\|ok\|warn\|danger\|paused` | Dải cảnh báo hổ phách đặt sát đáy B6. |
| 25 | `Logo` | `90:238` | *(First AIde)* | Logo thương hiệu. |
| 26 | `FAB/Gọi 115` | `177:774`| *(Nút tròn nổi 64x64)* | Nút khẩn cấp gọi 115 (chỉ có ở Trang chủ). |
| 27 | `Session/StatusIcon` | `189:18`| `state=ok\|warn\|paused` | Biểu tượng ✓ (xanh) hoặc \|\| (trắng) cạnh lời nhắc. |
| 28 | `Session/ProgressSeg` | `189:22`| `state=done\|current\|todo` | Đoạn viền tiến độ đơn lẻ. |
| 29 | `Session/Progress` | `189:23`| *(Viền ngang 844x6, chia 5 đoạn)* | Viền tiến độ toàn chiều ngang mép dưới B6. |
| 30 | `Illustration/*` | `110:53`| `Ép tim`, `Đặt tay`, `Cầm máu`, `Đặt máy CPR`, `Đạo cụ` | Hình minh hoạ tư thế và chuẩn bị đạo cụ. |

---

## 5. Danh sách Màn hình Đợt 1 (Đ1) Cần Xây Dựng

*(Toàn bộ các màn nhãn **Đ2** gồm `A0b Xếp cấp`, `Trang chủ · đến hạn ôn`, `A2 Tổng quan`, `A4 Vào lớp`, `D1 Tổng quan`, `D7 Ôn lại`, `D9 Tổ chức` đã được loại bỏ hoàn toàn theo đúng quy tắc `AGENTS.md`).*

### 5.1 Khu A · Ứng dụng Học viên (Màn hình dọc 390×844)

| Mã màn | Tên màn hình trên Figma | Node ID | Trạng thái / Mô tả | Component sử dụng |
| :--- | :--- | :---: | :--- | :--- |
| **A0** | `A0 Chào – 1/3` | `76:6` | Chào màn 1: Camera xem bạn tập | `Button`, `Pictogram` |
| **A0** | `A0 Chào – 2/3` | `76:19` | Chào màn 2: Sửa ngay bằng giọng nói | `Button`, `Pictogram` |
| **A0** | `A0 Chào – 3/3` | `76:32` | Chào màn 3: Video không rời máy | `Button`, `Pictogram` |
| **A0** | `A0 An toàn` | `76:45` | Cảnh báo an toàn, bấm "Tôi hiểu" mới qua | `Button`, `Card` |
| **A0c** | `A0c Quyền camera` | `76:71` | Giải thích quyền camera trước khi xin | `Button`, `Pictogram` |
| **A0c** | `A0c · bị từ chối – iOS` | `76:84` | Hướng dẫn bật lại quyền trong Cài đặt iPhone | `Button` |
| **A0c** | `A0c · bị từ chối – Android` | `76:99` | Hướng dẫn bật lại quyền trong Cài đặt Android | `Button` |
| **Home** | `Trang chủ · người mới` | `76:114` | Người mới mở app: Thẻ "Bắt đầu với CPR cấp 1" | `Card/Hero (new)`, `Card/Module`, `FAB/Gọi 115`, `TabBar` |
| **Home** | `Trang chủ · đang học` | `76:146` | Đang học dở: Thẻ tiếp tục kèm dòng kết quả buổi trước | `Card/Hero (continue)`, `Card/Module`, `FAB/Gọi 115`, `ProgressBar`, `TabBar` |
| **A1** | `A1 CPR` | `76:233` | Chi tiết module CPR (lộ trình 3 cấp) | `Button`, `LevelPath/Step` |
| **A1** | `A1 Cầm máu` | `76:277` | Chi tiết module Cầm máu bằng ép trực tiếp | `Button`, `LevelPath/Step` |
| **A1.1** | `A1.1 CPR – đuối nước` | `76:314` | Danh sách kỹ năng cấp 1 biến thể đuối nước | `Button`, `ListRow` |
| **A1.1** | `A1.1 Cầm máu` | `76:357` | Danh sách kỹ năng cấp 1 Cầm máu | `Button`, `ListRow` |
| **A1.2** | `A1.2 Kỹ năng camera chấm` | `76:390` | Thẻ kỹ năng ép đúng nhịp / giữ ép | `Button`, `Card`, `Illustration` |
| **A1.2** | `A1.2 Kỹ năng tự xác nhận` | `76:413` | Thẻ kỹ năng xem mẫu và bấm "Tôi đã làm được" | `Button`, `Card` |
| **A1.2** | `A1.2 CPR · Đặt tay đúng chỗ` | `111:818` | Hướng dẫn kỹ thuật đặt tay giữa ngực | `Button`, `Illustration/Đặt tay` |
| **A1.2** | `A1.2 Cầm máu · Đặt khăn đúng chỗ` | `111:905`| Kỹ thuật đặt khăn lên vết thương | `Button`, `Illustration/Cầm máu` |
| **A1.2** | `A1.2 CPR · Kiểm tra phản ứng` | `149:741`| Kỹ năng tự xác nhận kiểm tra phản ứng | `Button`, `Card` |
| **A1.2** | `A1.2 CPR · Gọi 115` | `149:763`| Kỹ năng tự xác nhận gọi cấp cứu 115 | `Button`, `Card` |
| **A1.2** | `A1.2 CPR · Thổi 2 hơi` | `149:785`| Kỹ năng tự xác nhận thổi ngạt 2 hơi | `Button`, `Card` |
| **A1.2** | `A1.2 Cầm máu · Đặt thêm khăn`| `149:807`| Kỹ năng tự xác nhận đặt thêm khăn khi thấm | `Button`, `Card` |
| **A1.2** | `A1.2 CPR đuối nước · 5 hơi thổi đầu` | `151:753`| Kỹ năng 5 hơi thổi đầu cho đuối nước | `Button`, `Card` |
| **A1.3** | `A1.3 Cấp 2` | `76:433` | Xem quy trình có nhắc trước khi tập | `Button` |
| **A1.3** | `A1.3 Cấp 3` | `76:451` | Chọn tình huống cấp 3 (không lời nhắc) | `Button` |
| **A2** | `A2 Tiến độ` | `77:150` | Lịch sử các phiên tập theo ngày | `ListRow/History`, `StatusChip`, `TabBar` |
| **A2** | `A2 · trống` | `77:207` | Trạng thái chưa có buổi tập nào | `Button`, `TabBar` |
| **A3** | `A3 Cá nhân` | `77:295` | Menu tài khoản và cài đặt | `TabBar` |
| **A3.1** | `A3.1 Cài đặt phiên tập` | `77:335` | Tuỳ chọn âm lượng, tiếng bíp, khung xương | `Switch`, `Select` |
| **A3.2** | `A3.2 Quyền riêng tư` | `77:378` | Chính sách video trên máy, nút xoá dữ liệu | `Button` |
| **A3.2** | `A3.2 · xác nhận xoá` | `91:707` | Hộp thoại xác nhận xoá toàn bộ lịch sử | `Dialog`, `Button` |
| **A3.3** | `A3.3 Trợ giúp & an toàn` | `77:396` | FAQ, cố vấn y tế, phiên bản app | `Button` |
| **A3.3** | `A3.3 · hộp gọi 115 (overlay)` | `177:778`| Hộp thoại xác nhận "Gọi 115 ngay bây giờ?" | `Dialog`, `Button (danger)` |
| **A3.4** | `A3.4 Mở chế độ trạm` | `77:471` | Hướng dẫn mở trạm bằng cách quét QR | `Button` |

### 5.2 Khu B · Chuẩn bị & Phiên tập Dùng chung (B1–B5 dọc, B6 HUD ngang 844×390, B7 dọc/ngang)

| Mã màn | Tên màn hình trên Figma | Node ID | Trạng thái / Mô tả | Component sử dụng |
| :--- | :--- | :---: | :--- | :--- |
| **B1** | `B1 Chọn đạo cụ – CPR` | `79:6` | Chọn: Búp bê CPR / Gối / Thú bông | `Button`, `Illustration/Đạo cụ` |
| **B1** | `B1 Chọn đạo cụ – Cầm máu` | `79:29` | Chọn: Khăn / Áo | `Button`, `Illustration/Đạo cụ` |
| **B2** | `B2 Đặt máy – CPR` | `79:50` | Hướng dẫn đặt máy chéo 45 độ, cao ngang hông | `Button`, `Illustration/Đặt máy CPR` |
| **B2** | `B2 Đặt máy – Cầm máu` | `79:67` | Hướng dẫn đặt máy nhìn thấy hai tay | `Button` |
| **B2** | `B2 · loa đang tắt` | `79:83` | Cảnh báo máy đang để im lặng hoặc loa quá nhỏ | `Button`, `Dialog` |
| **B2** | `B2 · pin yếu` | `79:98` | Nhắc nhở cắm sạc khi pin dưới 30% | `Button` |
| **B3** | `B3 Xoay ngang` | `79:113` | Màn hình nhắc xoay ngang điện thoại | `Pictogram (xoay)` |
| **B3** | `B3 Tải bộ nhận diện` | `79:122` | Tải model 9 MB để chạy ngoại tuyến | `ProgressBar` |
| **B3** | `B3 · lỗi mạng` | `79:131` | Thông báo lỗi tải model kèm nút "Thử lại" | `Button` |
| **B4** | `B4 Căn chỉnh · chưa đạt` | `80:59` | Màn ngang: Kiểm tra thấy vai, đủ sáng (CPR) | `Setup/Condition`, `Button` |
| **B4** | `B4 Căn chỉnh · đang khoá` | `80:84` | Đủ điều kiện liên tục 2 giây, đếm ngược khoá | `Setup/Condition` |
| **B4** | `B4 Căn chỉnh – Cầm máu` | `80:109` | Căn chỉnh thấy hai tay và khăn gấp | `Setup/Condition` |
| **B5** | `B5 Mục tiêu cấp 1` | `80:134` | Thẻ mục tiêu bài tập cấp 1 | `Card` |
| **B5** | `B5 Tình huống cấp 3` | `80:148` | Đọc câu chuyện tình huống cấp 3 bằng giọng nói | `Card` |
| **B5** | `B5 Đếm ngược` | `80:162` | Đếm ngược 3 – 2 – 1 trước khi bắt đầu | `Typography Countdown` |
| **B6** | `B6 CPR · đang đo` | `80:187` | HUD: 5 lần ép đầu, vòng nhịp hiện "… Đang đo…" | `Session/TopBar`, `Session/RateRing`, `Session/Progress` |
| **B6** | `B6 CPR · đúng nhịp` | `80:212` | HUD: 100–120 bpm, biểu tượng ✓, lời nhắc trắng | `Session/TopBar`, `Session/RateRing`, `Session/StatusIcon`, `Session/Progress` |
| **B6** | `B6 CPR · chậm` | `80:237` | HUD: Dải hổ phách đáy "CHẬM", lời nhắc "Ép nhanh hơn" | `Session/TopBar`, `Session/RateRing`, `Session/StatusBand`, `Session/Progress` |
| **B6** | `B6 CPR · tay rời ngực` | `80:262` | HUD: Dải đáy "TAY RỜI NGỰC", nhắc "Giữ tay trên ngực" | `Session/TopBar`, `Session/RateRing`, `Session/StatusBand`, `Session/Progress` |
| **B6** | `B6 CPR · bước tự xác nhận`| `80:276` | Chờ 10 giây tự chuyển bước tiếp theo | `Session/TopBar`, `Session/Progress` |
| **B6** | `B6 CPR · thổi hơi` | `80:296` | Bước thổi ngạt 2 hơi trong chu kỳ | `Session/TopBar`, `Session/Progress` |
| **B6** | `B6 · lỗi nguy hiểm` | `80:311` | Bị nhấc nạn nhân: Lớp phủ đỏ toàn màn, dừng phiên | `Session/DangerOverlay`, `Session/TopBar` |
| **B6** | `B6 · đã sửa` | `80:319` | Trạng thái "Đã đặt nạn nhân nằm xuống" sau lỗi nguy hiểm | `Session/TopBar`, `Session/Progress` |
| **B6** | `B6 · mất khung` | `80:333` | Bước ra khỏi camera > 2s: Tạm dừng phiên | `Session/TopBar`, `Session/StatusIcon (||)` |
| **B6** | `B6 · đã dừng` | `80:347` | Mất khung > 30s: Hiện nút "Tập tiếp" hoặc "Thoát" | `Session/TopBar`, `Button` |
| **B6** | `B6 Cầm máu · đang giữ` | `80:370` | Vòng đếm thời gian giữ ép liên tục | `Session/TopBar`, `Session/HoldTimer`, `Session/Progress` |
| **B6** | `B6 Cầm máu · nhấc tay` | `80:384` | Cảnh báo nhấc tay ra khỏi khăn trước khi hết giờ | `Session/TopBar`, `Session/HoldTimer`, `Session/StatusBand` |
| **B6x** | `B6x · gián đoạn` | `80:392` | Cuộc gọi đến hoặc thoát ứng dụng ra ngoài | `Dialog`, `Button` |
| **B6x** | `B6x · máy nóng` | `80:411` | Cảnh báo nhiệt độ máy tăng cao, tụt khung hình | `Dialog`, `Button` |
| **B7** | `B7 Tóm tắt · đạt (ngang)` | `92:992` | Tóm tắt nhanh kết quả Đạt ngay trên màn ngang | `Button`, `StatusChip` |
| **B7** | `B7 Tóm tắt · chưa đạt (ngang)` | `92:1012`| Tóm tắt nhanh Chưa đạt ngay trên màn ngang | `Button`, `StatusChip` |
| **B7** | `B7 Kết quả · đạt` | `79:143` | Màn chi tiết dọc: Đạt, từng bước, chỉ số nhịp | `Button`, `StatusChip` |
| **B7** | `B7 Kết quả · chưa đạt` | `79:199` | Màn chi tiết dọc: Chưa đạt, lỗi nguy hiểm đặt đầu | `Button`, `StatusChip` |
| **B7** | `B7 Kết quả – Cầm máu` | `79:274` | Kết quả chi tiết module Cầm máu | `Button`, `StatusChip` |
| **B7** | `B7 · gián đoạn` | `79:311` | Kết quả phiên bị gián đoạn (không tính chưa đạt) | `Button`, `StatusChip` |

### 5.3 Khu C · Chế độ Trạm tại Lớp học (Màn ngang 844×390 trên chân máy)

| Mã màn | Tên màn hình trên Figma | Node ID | Trạng thái / Mô tả | Component sử dụng |
| :--- | :--- | :---: | :--- | :--- |
| **C1** | `C1 Quét QR` (dọc) | `82:6` | Giảng viên quét QR từ web lớp học | `Button`, `QR` |
| **C1** | `C1 Chọn trạm + PIN` (dọc) | `82:16` | Chọn số thứ tự trạm và đặt mã PIN thoát | `Button`, `Input` |
| **C1** | `C1 · QR hết hạn` (dọc) | `82:47` | Thông báo mã QR hết hạn | `Button` |
| **C2** | `C2 Thiết lập trạm` (dọc) | `82:60` | Đặt máy và căn chỉnh một lần cho cả buổi | `Button` |
| **C3** | `C3 Ai tập lượt này?` | `92:682` | Lưới chọn tên học viên trước lượt tập | `Station/NameTile`, `Button` |
| **C3** | `C3 · lớp thí điểm` | `92:725` | Hiện thêm ký hiệu đã có phiếu đồng ý nghiên cứu | `Station/NameTile` |
| **C3** | `C3 · học viên dưới 18` | `92:755` | Lưới chỉ hiện mã số HS-01, HS-02 (bảo mật tên) | `Station/NameTile` |
| **C3** | `C3 · chưa có học viên` | `92:795` | Báo "Giảng viên chưa thêm học viên" | `Button` |
| **C3** | `C3 · tên chưa có` | `92:808` | Cho phép gõ tên tạm để tập trước, ghép sau | `Input`, `Button` |
| **C3** | `C3 · xác nhận tên` | `92:820` | Xác nhận đúng người trước khi bước vào tập | `Button` |
| **C4** | `C4 Lượt tập · đang ép` | `86:587` | Màn phiên tập của trạm (kế thừa B6) | `Session/TopBar`, `Session/RateRing`, `Session/Progress` |
| **C4** | `C4 · huỷ lượt` | `92:872` | Không thấy người > 30s: Tự huỷ lượt về C3 | `Button` |
| **C4** | `C4 Kiểm tra · bản dừng` | `82:328` | Bài kiểm tra: Dừng phiên khi gặp lỗi nguy hiểm | `Session/DangerOverlay` |
| **C4** | `C4 Kiểm tra · bản chỉ ghi` | `82:336` | Bài kiểm tra: Chỉ ghi nhận lỗi, cho chạy tiếp | `Session/TopBar` |
| **C5** | `C5 Kết quả ngắn` | `92:880` | Kết quả 3 dòng ngắn gọn cho lượt tập thường | `Button` |
| **C5** | `C5 · không phải tôi` | `92:900` | Nút bấm sửa lại nếu học viên chọn nhầm tên | `Button` |
| **C5t** | `C5t Đã ghi lại` | `92:926` | Lượt kiểm tra: Chỉ hiện "Đã ghi lại. Cảm ơn bạn" | `Button` |
| **C6** | `C6 Thoát trạm` | `92:941` | Yêu cầu nhập mã PIN của giảng viên để thoát | `Input`, `Button` |
| **C6** | `C6 · còn kết quả chưa gửi` | `92:955` | Cảnh báo còn kết quả offline chưa đồng bộ lên web | `Button` |

### 5.4 Khu D · Web Giảng viên (Desktop 1440×900)

| Mã màn | Tên màn hình trên Figma | Node ID | Trạng thái / Mô tả | Component sử dụng |
| :--- | :--- | :---: | :--- | :--- |
| **D0** | `D0 Đăng nhập` | `83:6` | Đăng nhập tài khoản giảng viên | `Input`, `Button`, `Logo` |
| **D0** | `D0 · quên mật khẩu` | `83:25` | Yêu cầu cấp lại mật khẩu qua email | `Input`, `Button`, `Logo` |
| **D2** | `D2 Danh sách lớp` | `83:40` | Bảng quản lý danh sách các lớp học | `Button`, `Logo` |
| **D2** | `D2 · trống` | `83:136` | Trạng thái giảng viên chưa tạo lớp nào | `Button`, `Logo` |
| **D2.1** | `D2.1 Chi tiết lớp – can thiệp`| `83:163`| Lịch buổi học lớp can thiệp (Kiểm tra -> Tập) | `Button`, `Logo`, `StatusChip` |
| **D2.1** | `D2.1 Chi tiết lớp – đối chứng`| `83:271`| Lịch lớp đối chứng (Chỉ làm 3 buổi kiểm tra) | `Button`, `Logo` |
| **D3** | `D3 Tạo lớp` | `83:356` | Form tạo lớp thường cho người lớn | `Input`, `Select`, `Button`, `Logo` |
| **D3** | `D3 · có học viên dưới 18` | `83:450` | Tạo lớp học sinh: Nhập mã số HS, không lưu tên | `Input`, `Select`, `Button`, `Logo` |
| **D4** | `D4 Buổi học · đang chạy` | `83:573` | Giám sát trạm realtime, QR mở trạm, danh sách học viên | `Web/StationCard`, `Web/StudentCell`, `QR`, `Logo` |
| **D4** | `D4 · ghép tên tạm` | `83:685` | Modal gán kết quả của "tên tạm" vào đúng học viên | `Select`, `Button`, `Logo` |
| **D5** | `D5 Học viên` | `83:811` | Xem tiến độ và kết quả chi tiết từng học viên | `StatusChip`, `Logo` |
| **D6** | `D6 Xuất` | `83:902` | Xuất bảng ghi Thông tư 19 và file nghiên cứu | `Button`, `Logo` |
| **D8** | `D8 Phiếu đồng ý` | `83:949` | Quản lý phiếu đồng ý nghiên cứu (người lớn) | `StatusChip`, `Button`, `Logo` |
| **D8** | `D8 · lớp dưới 18` | `94:442` | Quản lý phiếu đồng ý 2 cột: Nhà trường & Phụ huynh | `StatusChip`, `Button`, `Logo` |
| **D8** | `D8 · xác nhận rút đồng ý` | `94:339` | Hộp thoại xác nhận xoá sạch dữ liệu nghiên cứu | `Dialog`, `Button`, `Logo` |

---

## 6. Phân chia Gói Việc Song song (Parallel Work Packages)

Để có thể phân chia cho nhiều kỹ sư hoặc agent làm việc độc lập, dự án được chia thành **8 gói việc** có ràng buộc phụ thuộc rõ ràng. Mỗi gói làm việc trên một nhánh git riêng `ui/<tên>`:

```mermaid
flowchart TD
    pkg0["Gói 0: ui/core-tokens-components<br>(Foundation: Tokens, UI Components & CSS)"]
    
    pkg1["Gói 1: ui/home-onboarding<br>(A0 Chào, Quyền camera, Trang chủ & FAB 115)"]
    pkg2["Gói 2: ui/module-skills<br>(A1 Module, Kỹ năng A1.1, A1.2, Cấp 2-3)"]
    pkg3["Gói 3: ui/session-setup<br>(B1 Đạo cụ, B2 Đặt máy, B3 Xoay/Tải, B4 Căn chỉnh, B5)"]
    pkg4["Gói 4: ui/session-hud-b6<br>(HUD B6 Ngang, Bắt lỗi, Lỗi nguy hiểm & Kết nối Vision)"]
    pkg5["Gói 5: ui/results-tabs<br>(B7 Kết quả, A2 Tiến độ, A3 Cá nhân & Cài đặt)"]
    pkg6["Gói 6: ui/station-mode<br>(C1-C6 Chế độ trạm dùng chung ở lớp)"]
    pkg7["Gói 7: ui/web-instructor<br>(D0-D8 Portal Web Giảng viên Desktop)"]
    
    pkg0 --> pkg1
    pkg0 --> pkg2
    pkg0 --> pkg3
    pkg0 --> pkg5
    pkg0 --> pkg7
    pkg3 --> pkg4
    pkg4 --> pkg6
```

### Chi tiết các gói việc:

1. **Gói 0: Foundation — Tokens, UI Components & Core Shell (`ui/core-tokens-components`)**
   - *Phụ thuộc:* Không (BẮT BUỘC HOÀN THÀNH ĐẦU TIÊN).
   - *Nội dung:* Tích hợp file `tokens.css` và `components.css` hi-fi đã chốt. Xây dựng toàn bộ các thành phần UI dùng chung: `Button`, `Card/Hero`, `Card/Module`, `FAB/Gọi 115`, `StatusChip`, `Session/RateRing`, `Session/StatusBand`, `Session/Progress`, `TabBar`, `Dialog`. Đóng gói font `Be Vietnam Pro` nội bộ.
2. **Gói 1: Luồng Mở đầu & Trang chủ (`ui/home-onboarding`)**
   - *Phụ thuộc:* Gói 0.
   - *Nội dung:* Các màn A0 (Chào 3 trang, Thông báo an toàn), A0c (Xin quyền camera, hướng dẫn bật lại cho iOS/Android), Trang chủ (2 trạng thái Đ1: Người mới & Đang học), nút tròn nổi `FAB/Gọi 115` và overlay xác nhận `A3.3`.
3. **Gói 2: Luồng Chi tiết Module & Kỹ năng (`ui/module-skills`)**
   - *Phụ thuộc:* Gói 0.
   - *Nội dung:* Các màn A1 (CPR & Cầm máu), A1.1 (Danh sách kỹ năng), các thẻ kỹ năng A1.2 (camera chấm và tự xác nhận, màn 5 hơi thổi đầu), A1.3 (Cấp 2 quy trình có nhắc, Cấp 3 chọn tình huống).
4. **Gói 3: Chuẩn bị Phiên tập & Căn chỉnh (`ui/session-setup`)**
   - *Phụ thuộc:* Gói 0.
   - *Nội dung:* B1 (Chọn đạo cụ CPR/Cầm máu), B2 (Đặt máy & thử loa, cảnh báo tắt âm, pin yếu), B3 (Xoay ngang & tải bộ nhận diện offline), B4 (Căn chỉnh camera CPR và Cầm máu), B5 (Mục tiêu/Tình huống & Đếm ngược 3-2-1).
5. **Gói 4: Màn Phiên tập Ngang HUD B6 & Tích hợp Thị giác (`ui/session-hud-b6`)**
   - *Phụ thuộc:* Gói 0, Gói 3.
   - *Nội dung:* Màn ngang HUD B6 (Đang đo, Đúng nhịp, Cảnh báo chậm, Tay rời ngực, Lỗi nguy hiểm phủ đỏ toàn màn dừng phiên, Đã sửa, Tạm dừng/Mất khung, Cầm máu đang giữ/nhấc tay, B6x gián đoạn/máy nóng). Đọc hợp đồng JSON từ `web/vision` (`onSignal`), kết nối âm thanh nhịp 110 bpm và lời nhắc. Tuân thủ cấm hiện số lần ép/thổi.
6. **Gói 5: Màn Kết quả B7 & Quản lý Lịch sử, Cài đặt (`ui/results-tabs`)**
   - *Phụ thuộc:* Gói 0.
   - *Nội dung:* Màn B7 Kết quả (bản tóm tắt ngang, bản chi tiết dọc Đạt / Chưa đạt cho CPR & Cầm máu); A2 Tiến độ (Lịch sử phiên tập theo ngày, trạng thái trống); A3 Cá nhân (A3.1 Cài đặt phiên, A3.2 Quyền riêng tư & xác nhận xoá dữ liệu, A3.3 Trợ giúp & an toàn).
7. **Gói 6: Chế độ Trạm tại Lớp học (`ui/station-mode`)**
   - *Phụ thuộc:* Gói 0, Gói 4.
   - *Nội dung:* Toàn bộ luồng màn ngang C1–C6: C1 (Quét QR & PIN), C2 (Thiết lập trạm), C3 (Lưới tên học viên, lớp thí điểm, lớp dưới 18 mã HS, nhập tên tạm), C4 (Lượt tập trạm & hai bản kiểm tra dừng/chỉ ghi), C5 (Kết quả ngắn), C5t (Màn "Đã ghi lại" không lộ điểm), C6 (Thoát trạm bằng PIN, cảnh báo offline).
8. **Gói 7: Cổng Web Giảng viên Desktop (`ui/web-instructor`)**
   - *Phụ thuộc:* Gói 0.
   - *Nội dung:* Giao diện web desktop 1440×900: D0 (Đăng nhập/Quên mật khẩu), D2 (Danh sách lớp), D2.1 (Chi tiết lớp can thiệp & đối chứng), D3 (Tạo lớp thường & dưới 18 tuổi), D4 (Bảng điều khiển realtime buổi học, ghép tên tạm), D5 (Danh sách học viên), D6 (Xuất Excel TT19 & nghiên cứu), D8 (Quản lý phiếu đồng ý).

---

## 7. Các Câu hỏi Còn Mở & Điểm Cần Làm rõ

1. **Cơ chế xử lý Lỗi nguy hiểm trong Bài kiểm tra tại Trạm (C4):**
   - *Vấn đề:* Figma hiện đang có cả 2 bản: `C4 Kiểm tra · bản dừng` (`82:328`) và `C4 Kiểm tra · bản chỉ ghi` (`82:336`). Nếu dừng lại sửa thì bài kiểm tra biến thành buổi học; nếu chỉ ghi nhận thì người tập có thể tiếp tục thao tác sai nguy hiểm.
   - *Đề xuất:* Đội kỹ thuật cần quyết định của Cố vấn Y tế trước khi hoàn thiện Gói 6 để đặt cờ cấu hình mặc định cho đợt thí điểm tháng 3/2027.
2. **Cơ chế tự chuyển bước cho kỹ năng tự xác nhận trong phiên Cấp 2 và Cấp 3:**
   - *Vấn đề:* Các bước như "Kiểm tra phản ứng", "Gọi 115", "Ngửa đầu nâng cằm" hiện tại dựa trên quy tắc "đọc lời nhắc và tự chuyển sau 10 giây".
   - *Câu hỏi cho Han (Thị giác máy tính):* Đợt 1 này `web/vision` có thể phát hiện chuyển động thô (motion cue) để xác nhận học viên đã cúi xuống hay bấm điện thoại không, hay cố định thời gian chờ 10 giây?
3. **Cơ chế xoay màn hình ngang trên iOS Safari:**
   - *Vấn đề:* iOS Safari không cho phép gọi API khóa hướng màn hình (`ScreenOrientation.lock()`).
   - *Giải pháp đề xuất:* Giữ đúng màn hình hướng dẫn vật lý ở bước B3 (Xoay ngang). Nếu phát hiện người dùng vẫn để Portrait Orientation Lock, app sẽ hiện một thanh thông báo nhỏ nhắc tắt khoá xoay trong Control Center của iOS.
4. **Bộ đếm số lần ép và hơi thổi (Session/Counter):**
   - *Vấn đề:* Figma có component `Session/Counter` (hiện số lần ép `18/30`, số hơi `1/2`), nhưng `AGENTS.md` mục Quy tắc thiết kế bắt buộc ghi rõ: *"Không hiện số lần ép, không hiện số hơi thổi"* trên HUD B6.
   - *Chốt giải pháp:* Tuân thủ nghiêm ngặt `AGENTS.md`: HUD B6 chỉ hiển thị vòng nhịp + MỘT lời nhắc và viền tiến độ 5 đoạn. Bộ đếm `Session/Counter` chỉ xuất hiện ở màn B7 Kết quả.
5. **Nút tròn nổi Gọi 115 (FAB 115):**
   - *Vấn đề:* Spec cập nhật ngày 17/11 quy định nút nổi 115 chỉ nằm duy nhất ở Trang chủ (3 trạng thái), không nằm ở bất kỳ màn hình nào khác.
   - *Chốt giải pháp:* Tuân thủ đúng spec: Chỉ gắn FAB 115 trên Trang chủ; khi bấm mở modal xác nhận `A3.3 · hộp gọi 115 (overlay)` (`177:778`). Không đặt thẻ 115 trong nội dung cuộn hay trong phiên tập.
