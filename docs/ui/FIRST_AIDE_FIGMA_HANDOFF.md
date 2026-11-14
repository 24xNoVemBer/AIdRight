# FIRST AIDE — TÀI LIỆU BÀN GIAO THIẾT KẾ FIGMA CHO CODEX (FIGMA DESIGN HANDOFF)

> **Dự án:** First AIde — *Your AI aide for first aid*  
> **Tài liệu bàn giao:** Frontend Specification & UI/UX Design System Handoff  
> **Người lập:** Senior UX/UI Engineer & Figma Design Auditor  
> **Đối tượng sử dụng:** Codex Sol 6.1 High & Vinh (Application Developer)  
> **Mục tiêu:** Kế hoạch và đặc tả kỹ thuật chi tiết nhất để triển khai mã nguồn Frontend Vòng 1 từ bản thiết kế Figma chuẩn xác.  
> **Trạng thái:** CHÍNH THỨC — Đã xác thực thực tế qua Figma MCP trên file sao chép quyền sở hữu của Vinh (`5eE9zfBWFkIQY7IUfkXt9m`).

---

## 1. DOCUMENT METADATA & SOURCES

### 1.1. Thông tin chung
- **Ngày ban hành:** 12/11/2026
- **Giai đoạn áp dụng:** Vòng 1 (Sprint 10–25/11/2026; mốc hoàn thành P0: 15/11/2026)
- **Phạm vi triển khai:** 11 màn hình (`UI-01` đến `UI-11`) và bảng tra cứu Tokens (`00 Bảng màu và chữ`).
- **Phạm vi loại trừ:** Các màn hình có nhãn `MVP ·` (`UI-12 Trang chủ`, `UI-13 Bảng quản lý lớp web`), hệ thống xác thực tài khoản, chứng nhận số, kết nối backend máy chủ.

### 1.2. Nguồn tài liệu và liên kết chuẩn mực (Authoritative Sources)
1. **Bản sao thiết kế Figma có thẩm quyền (Authoritative Figma Copy):**  
   - URL: `https://www.figma.com/design/5eE9zfBWFkIQY7IUfkXt9m/First-AIde-%E2%80%93-UI-V%C3%B2ng-1---khung-MVP--Copy-?node-id=0-1&p=f&t=79CKYwzf8czJubFx-0`
   - File Key: `5eE9zfBWFkIQY7IUfkXt9m`
   - Root Canvas Node ID: `0:1`
2. **Tài liệu mã nguồn tham chiếu nội bộ:**
   - [screens.html](file:///d:/project/First_AIde/design/screens.html): Bản dựng mẫu 14 màn hình bằng HTML/CSS nguyên mẫu.
   - [docs/2026-11-10-ui-ux-design.md](file:///d:/project/First_AIde/docs/2026-11-10-ui-ux-design.md): Nguyên tắc thiết kế UX và sơ đồ luồng F1–F7.
   - [ARCHITECTURE.md](file:///d:/project/First_AIde/ARCHITECTURE.md): Kiến trúc decoupled giữa Camera, Signal Adapter, State Machine và UI/Audio.
   - [docs/contracts/AI_SIGNALS.md](file:///d:/project/First_AIde/docs/contracts/AI_SIGNALS.md): Hợp đồng gói tin tín hiệu thời gian thực giữa Han (CV) và Vinh (App).
   - [docs/modules/DROWNING_STATE_MACHINE.md](file:///d:/project/First_AIde/docs/modules/DROWNING_STATE_MACHINE.md): Đặc tả 5 bước đuối nước và máy trạng thái xử lý lỗi chết người.
   - [docs/TEST_PLAN.md](file:///d:/project/First_AIde/docs/TEST_PLAN.md): Bộ tiêu chí chất lượng và 4 cổng nghiệm thu (Quality Gates).
   - [tasks/VINH_BACKLOG.md](file:///d:/project/First_AIde/tasks/VINH_BACKLOG.md): Danh mục 24 nhiệm vụ chi tiết của Vinh.

---

## 2. FIGMA MCP VERIFICATION

### 2.1. Hồ sơ xác thực kết nối Figma MCP
- **Tài khoản chứng thực:** `lqv15112007@gmail.com` (Handle: `vinh`, User ID: `1702507931968322310`).
- **Workspace/Team:** `Vinh Lê's team` (Gói Starter, Role: Admin, Quyền: Edit trên bản sao).
- **Session ID đang hoạt động:** `e214fdf5-4875-4406-a727-f14b3425f2d1`.

### 2.2. Bằng chứng kiểm tra thực tế (API Verification Logs)
- **Lệnh `get_metadata` (Node `0:1`):** Trả về đầy đủ cây tài liệu XML kích thước **64.294 bytes**, xác nhận toàn bộ 14 top-level frames, cấu trúc thẻ con, kích thước pixel và nội dung chữ tiếng Việt nguyên gốc.
- **Lệnh `get_screenshot` (Node `1:2`):** Kết xuất thành công hình ảnh thực tế của màn hình `F1 · 01 Chào và an toàn` tại URL:  
  `https://www.figma.com/api/mcp/asset/6e4f0297-e41f-4b78-ad30-d073b002ed66.png` (Kích thước: 450 × 904 px, định dạng PNG).
- **Đánh giá thẩm quyền:** File `5eE9zfBWFkIQY7IUfkXt9m` là nguồn dữ liệu chuẩn xác, đầy đủ quyền truy cập và sẵn sàng cho việc trích xuất code tự động.

---

## 3. FIGMA PAGES AND FRAME INVENTORY

Tài liệu thiết kế bao gồm một Canvas duy nhất: **Page `0:1` ("First AIde – Màn hình")**. Toàn bộ 14 frames được kiểm kê chi tiết:

| Frame ID | Tên Frame trên Figma | Kích thước (W × H) | Tọa độ (X, Y) | Định hướng | Số node Text | Vai trò / Phân loại phạm vi |
|---|---|---|---|---|---|---|
| **`14:2`** | `00 Bảng màu và chữ` | 820 × 390 px | (0, -500) | Bảng hướng dẫn | 14 | **Design System Token Guide** |
| **`1:2`** | `F1 · 01 Chào và an toàn` | 390 × 844 px | (0, 0) | Dọc (Portrait) | 13 | **Vòng 1 (UI-01) — Onboarding** |
| **`2:2`** | `F1 · 02 Vai trò và quyền` | 390 × 844 px | (440, 0) | Dọc (Portrait) | 13 | **Vòng 1 (UI-02) — Permissions** |
| **`3:2`** | `F2 · 03 Chọn tình huống` | 390 × 844 px | (880, 0) | Dọc (Portrait) | 20 | **Vòng 1 (UI-03) — Scenario Select** |
| **`4:2`** | `F3 · 04 Hướng dẫn đặt máy` | 390 × 844 px | (1320, 0) | Dọc (Portrait) | 15 | **Vòng 1 (UI-04) — Tripod Setup** |
| **`5:2`** | `F3 · 05 Căn chỉnh camera` | 844 × 390 px | (0, 960) | Ngang (Landscape) | 11 | **Vòng 1 (UI-05) — Calibration** |
| **`6:2`** | `F4 · 06 Kịch bản và đếm ngược` | 844 × 390 px | (900, 960) | Ngang (Landscape) | 6 | **Vòng 1 (UI-06) — Countdown** |
| **`7:2`** | `F5 · 07 Phiên tập – đúng` | 844 × 390 px | (1800, 960) | Ngang (Landscape) | 17 | **Vòng 1 (UI-07) — Normal Training** |
| **`8:2`** | `F5 · 08 Phiên tập – cảnh báo` | 844 × 390 px | (0, 1410) | Ngang (Landscape) | 18 | **Vòng 1 (UI-08) — Warning State** |
| **`9:2`** | `F5 · 09 Phiên tập – lỗi chết người` | 844 × 390 px | (900, 1410) | Ngang (Landscape) | 7 | **Vòng 1 (UI-09) — Fatal Error State** |
| **`10:2`** | `F7 · 10 Co giật – lỗi vật vào miệng` | 844 × 390 px | (1800, 1410) | Ngang (Landscape) | 7 | **Vòng 1 (UI-10) — Seizure Demo** |
| **`11:2`** | `F6 · 11 Kết quả – chưa đạt` | 390 × 844 px | (0, 1960) | Dọc (Portrait) | 20 | **Vòng 1 (UI-11) — Results & Debrief** |
| **`12:2`** | `MVP · 12 Trang chủ` | 390 × 844 px | (440, 1960) | Dọc (Portrait) | 22 | *MVP ONLY — Không lập trình Vòng 1* |
| **`13:2`** | `MVP · 13 Bảng quản lý lớp (web)` | 1200 × 800 px | (880, 1960) | Desktop Ngang | 63 | *MVP ONLY — Không lập trình Vòng 1* |

---

## 4. UI-01 TO UI-11 SCREEN MAPPING

### UI-01: F1 · 01 Chào và an toàn (Node `1:2`)
- **Mục đích:** Giới thiệu phương pháp luyện tập 3 bước và hiển thị bắt buộc cảnh báo pháp lý/y tế.
- **Kích thước & Định hướng:** 390 × 844 px, Dọc (Portrait).
- **Màu nền:** `#F7FAF9` (Sáng).
- **Cấu trúc phần tử con:**
  - Status bar iOS (Node `1:3`): Thời gian `9:41`, pin `●●● 100%`.
  - Icon thương hiệu (Node `1:10`): 72 × 72 px, nền `#0F9D8A`, radius 22 px, icon tim trắng `♥` 34 px.
  - Tiêu đề `h1` (Node `1:13`): "First AIde" (font-size 34 px, line-height 42 px, weight 700).
  - Phụ đề (Node `1:16`): "Tập sơ cứu với búp bê. Camera nhìn bạn làm và nhắc ngay khi sai." (17 px / 26 px).
  - Thẻ tóm tắt 3 bước (Node `1:19`): Thẻ trắng, bo góc 20 px, 3 hàng icon số tròn `#E6F6F3` chữ `#0F9D8A`:
    1. "Đặt điện thoại trên chân máy" (Node `1:25`).
    2. "Tập trên búp bê, nghe lời nhắc" (Node `1:31`).
    3. "Xem lỗi và tập lại đúng chỗ sai" (Node `1:36`).
  - Hộp cảnh báo y tế bắt buộc (Node `1:37`): Nền cam nhạt `#FFF7ED`, viền `#FDBA74`, chữ cam sẫm `#9A3412`:  
    *"Đây là công cụ luyện tập. Không dùng trong lúc cấp cứu thật và không thay chứng chỉ sơ cứu. Gặp nạn nhân thật: gọi 115 ngay."*
  - Nút CTA chính (Node `1:41`): "Tôi đã hiểu, bắt đầu" (nền `#0F9D8A`, chữ trắng 17 px, cao 56 px, radius 16 px).
- **Chuyển trạng thái:** Bấm nút CTA ➜ Chuyển sang `UI-02`.

### UI-02: F1 · 02 Vai trò và quyền (Node `2:2`)
- **Mục đích:** Chọn chế độ tập và cam kết xử lý video on-device trước khi xin quyền camera.
- **Kích thước & Định hướng:** 390 × 844 px, Dọc (Portrait).
- **Cấu trúc phần tử con:**
  - Tiêu đề `h1` (Node `2:10`): "Bạn tập theo cách nào?" (font-size 28 px).
  - Thẻ chọn "Tự luyện" (Node `2:13`): Viền đôi 2 px màu `#0F9D8A`, chip xanh lá "Miễn phí" (`#DCFCE7`/`#15803D`), mô tả: "Tập 5 phút ở nhà, xem điểm của riêng bạn."
  - Thẻ chọn "Học viên trong lớp" (Node `2:24`): Thẻ viền `#E2E8F0`, input giả lập: "MÃ LỚP · _ _ _ _ _ _" (Node `2:30`).
  - Thẻ cam kết quyền riêng tư (Node `2:32`): Nền ngọc nhạt `#F0FDFA`, viền `#99F6E4`, icon camera tròn, thông điệp:  
    *"Video được xử lý ngay trên điện thoại và không tải lên. App chỉ lưu tư thế dạng điểm và điểm số."*
  - Nút CTA (Node `2:44`): "Cho phép camera và tiếp tục" (nền `#0F9D8A`, cao 56 px).
- **Chuyển trạng thái:** Bấm CTA ➜ Trình duyệt gọi `getUserMedia({ video: { facingMode: 'environment' } })`. Nếu cấp quyền thành công ➜ `UI-03`. Nếu từ chối ➜ Hiển thị màn hình fallback nhắc cấp lại quyền.

### UI-03: F2 · 03 Chọn tình huống (Node `3:2`)
- **Mục đích:** Danh mục bài tập sơ cứu khả dụng trong Vòng 1 và lộ trình.
- **Kích thước & Định hướng:** 390 × 844 px, Dọc (Portrait).
- **Cấu trúc phần tử con:**
  - Lời chào: "Xin chào 👋" (Node `3:10`), tiêu đề `h1`: "Hôm nay tập tình huống nào?" (Node `3:13`).
  - Thẻ bài tập chính "Đuối nước (trẻ em)" (Node `3:16`): Nền xanh ngọc đậm `#0F9D8A`, chữ trắng, chip trắng chữ xanh "Sẵn sàng", thời lượng "⏱ 4 phút · Búp bê trẻ em", mô tả quy trình: "Kiểm tra thở, 5 hơi thổi đầu, 30 ép : 2 thổi. Bắt lỗi: nhấc, dốc ngược, vác chạy."
  - Thẻ bài tập demo "Co giật" (Node `3:33`): Thẻ trắng, chip vàng "Bản demo", mô tả: "Bắt lỗi đưa thìa, đũa vào miệng. Cần người đóng vai."
  - Thẻ lộ trình (Node `3:42`, `3:51`): "Hóc dị vật" (chip "Sắp có"), "Chảy máu · Rắn cắn · Tai nạn" (chip "Năm 2"), `opacity: 0.6`.
  - Bottom Tab bar (Node `3:60`): 4 tab ("● Tập", "Lịch sử", "Chứng nhận", "Tôi").
- **Chuyển trạng thái:** Bấm vào thẻ Đuối nước ➜ `UI-04`. Bấm thẻ Co giật ➜ `UI-10`.

### UI-04: F3 · 04 Hướng dẫn đặt máy (Node `4:2`)
- **Mục đích:** Hướng dẫn trực quan góc đặt giá 3 chân trước khi chuyển sang giao diện tập luyện nằm ngang.
- **Kích thước & Định hướng:** 390 × 844 px, Dọc (Portrait).
- **Cấu trúc phần tử con:**
  - Breadcrumb: "Bước 1/2 · Chuẩn bị" (Node `4:10`), tiêu đề: "Đặt điện thoại đúng chỗ" (Node `4:13`).
  - Sơ đồ minh họa SVG (Node `4:16`): Trực quan hóa góc chéo 45° giữa camera và búp bê, khoảng cách 1,5–2,5 m, chiều cao 0,8–1,2 m.
  - 3 bước chuẩn bị (Node `4:30`, `4:37`, `4:44`):
    1. "Chân máy chéo 45° so với búp bê" (chip số 1 xanh).
    2. "Cao ngang thắt lưng, cách 2 bước chân" (chip số 2 xanh).
    3. "Xoay ngang điện thoại, bật âm lượng to" (chip số 3 xanh).
  - Nút CTA (Node `4:53`): "Đã đặt xong" (cao 56 px).
- **Chuyển trạng thái:** Bấm CTA ➜ Kích hoạt kiểm tra xoay ngang máy, chuyển sang `UI-05`.

### UI-05: F3 · 05 Căn chỉnh camera (Node `5:2`)
- **Mục đích:** Căn chỉnh hình ảnh thực tế từ camera vào khung nhận diện và xác thực 3 điều kiện môi trường.
- **Kích thước & Định hướng:** 844 × 390 px, Ngang (Landscape).
- **Màu nền:** `#0B1220` (Tối), luồng camera toàn màn hình (`position: absolute; inset: 0`).
- **Cấu trúc phần tử con:**
  - Khung ngắm búp bê (Node `5:4`): Khung chữ nhật nét đứt màu xanh lá `#22C55E`, kích thước 330 × 150 px, nền mờ `rgba(34,197,94,0.08)`. Dòng chỉ dẫn: "Đặt búp bê vào khung xanh" (Node `5:7`, màu xanh `#86EFAC`).
  - Bảng checklist trạng thái AI (Node `5:9`, góc trên trái):
    - Tiêu đề: "Căn chỉnh" (font-size 22 px, weight 800).
    - Hàng 1 (Node `5:14`): Chip `✓` xanh + chữ "Thấy người".
    - Hàng 2 (Node `5:20`): Chip `✓` xanh + chữ "Thấy búp bê".
    - Hàng 3 (Node `5:24`): Chip `!` vàng + chữ "Hơi tối · bật thêm đèn".
  - Chỉ dẫn góc phải (Node `5:30`): "Tự chuyển bước khi đủ 3 điều kiện" (màu xám `#94A3B8`).
  - Chân trang (Node `5:32`): "Công cụ luyện tập · Gặp thật gọi 115" và "Video không rời khỏi máy".
- **Chuyển trạng thái:** Khi AI Signal Adapter xác nhận đủ điều kiện liên tục trong 1.5 giây ➜ Tự động chuyển `UI-06`.

### UI-06: F4 · 06 Kịch bản và đếm ngược (Node `6:2`)
- **Mục đích:** Đọc to tình huống lâm sàng giả lập và đếm ngược 3-2-1 để người tập vào tư thế quỳ.
- **Kích thước & Định hướng:** 844 × 390 px, Ngang (Landscape).
- **Màu nền:** `#0B1220`, camera nền mờ `opacity: 0.6`.
- **Cấu trúc phần tử con:**
  - Thẻ tình huống (Node `6:4`, góc trái):
    - Chip vàng "TÌNH HUỐNG" (Node `6:5`).
    - Lời dẫn chữ lớn (Node `6:8`): "Bé 5 tuổi vừa được kéo lên từ hồ bơi. Bé không phản ứng." (30 px / 40 px, weight 800).
    - Trạng thái giọng đọc (Node `6:10`): "🔊 Đang đọc to tình huống…" (màu `#94A3B8`).
  - Vòng tròn đếm ngược (Node `6:13`, góc phải): Vòng tròn 220 × 220 px, viền 10 px màu `#0F9D8A`, số đếm **3** (font-size 120 px, weight 800).
  - Footer (Node `6:18`): "Bắt đầu sau đếm ngược".
- **Chuyển trạng thái:** Đồng hồ đếm 3 ➜ 2 ➜ 1 ➜ 0. Hết giờ ➜ Tự động chuyển `UI-07` và bắt đầu phiên tập.

### UI-07: F5 · 07 Phiên tập – đúng (Node `7:2`)
- **Mục đích:** Màn hình chính của phiên tập sơ cứu; rảnh tay, chữ cực lớn đọc rõ từ 2 m, kim đo nhịp trực quan.
- **Kích thước & Định hướng:** 844 × 390 px, Ngang (Landscape).
- **Màu nền:** `#0B1220` (Navy tối).
- **Cấu trúc phần tử con:**
  - Khung xương tư thế (Node `7:4`): Đồ họa SVG hiển thị khung nhận diện tư thế người tập và búp bê.
  - Top HUD thanh bước (Node `7:17`, cao 52 px):
    - `✓ Phản ứng` (Node `7:18`, chip hoàn thành `.step.done`).
    - `✓ Gọi 115` (Node `7:21`, chip hoàn thành `.step.done`).
    - `✓ Ngửa đầu` (Node `7:23`, chip hoàn thành `.step.done`).
    - `✓ 5 hơi thổi` (Node `7:25`, chip hoàn thành `.step.done`).
    - `Ép tim 30 : 2 · chu kỳ 2/5` (Node `7:27`, chip hiện tại `.step.now` nền `#0F9D8A`, chữ trắng).
  - Lời nhắc đọc từ 2 mét (Node `7:29`):
    - Chấm trạng thái: `● Tốt lắm` (Node `7:31`, màu xanh sáng `#86EFAC`, font-size 16 px, weight 700).
    - Chữ khổng lồ (Node `7:34`): **"Ép tiếp,<br>giữ nhịp này"** (font-size **44 px**, line-height 52 px, weight 800).
  - Đồng hồ nhịp ép tim CprGauge (Node `7:37`, kích thước 250 px, góc trên phải):
    - Tiêu đề: "Nhịp ép lần/phút" (Node `7:38`).
    - Giá trị BPM khổng lồ (Node `7:45`): **112** (font-size **52 px**, line-height 60 px, màu xanh `#22C55E`, weight 800).
    - Thanh đo kim chỉ (Node `7:47`): Vùng xanh chuẩn (100–120 bpm) nằm ở khoảng 40%–60%, kim chỉ trắng định vị tại `left: 52%`.
    - Thang số chia vạch (Node `7:50`): "80" — "100–120" — "140".
    - Bộ đếm nhịp (Node `7:58`): "Lần ép" — **18 / 30**.
  - Footer (Node `7:59`): "Công cụ luyện tập · Gặp thật gọi 115", bộ đếm thời gian trôi: "02:14".
- **Chuyển trạng thái:**
  - Nếu nhịp ép < 100 hoặc > 120 bpm ➜ Chuyển sang `UI-08`.
  - Nếu AI phát hiện nhấc búp bê (`doll_lifted >= 0.8`) ➜ Tạm dừng, chuyển sang `UI-09`.
  - Hoàn thành đủ số chu kỳ cấu hình ➜ Chuyển sang `UI-11`.

### UI-08: F5 · 08 Phiên tập – cảnh báo (Node `8:2`)
- **Mục đích:** Cảnh báo người dùng khi ép tim quá chậm hoặc quá nhanh mà không ngắt quãng phiên tập.
- **Kích thước & Định hướng:** 844 × 390 px, Ngang (Landscape).
- **Cấu trúc phần tử con:**
  - Viền cảnh báo vàng inset 10 px quanh viền màn hình: `box-shadow: inset 0 0 0 10px #F59E0B`.
  - HUD bước tập (Node `8:17`): Bước hiện tại đổi màu nền vàng hổ phách `#F59E0B`.
  - Lời nhắc cảnh báo (Node `8:29`):
    - Biểu tượng tam giác: `▲ Chậm quá` (Node `8:31`, màu vàng `#FCD34D`, 16 px).
    - Chữ cảnh báo lớn (Node `8:34`): **"Ép nhanh hơn!"** (màu vàng `#FCD34D`, 44 px).
    - Hướng dẫn hỗ trợ: "Theo nhịp tiếng bíp: 2 lần mỗi giây" (Node `8:36`, 18 px).
  - Đồng hồ nhịp ép CprGauge (Node `8:38`):
    - Giá trị BPM: **86** (màu vàng `#F59E0B`, 52 px).
    - Kim chỉ: Lệch sang trái tại `left: 15%`.
    - Bộ đếm: **9 / 30**.
  - Footer: Thời gian trôi "02:41".
- **Chuyển trạng thái:** Khi nhịp ép tăng lên dải 100–120 bpm ➜ Tự động quay về `UI-07`. Nếu xảy ra lỗi nhấc búp bê ➜ Chuyển ngay sang `UI-09`.

### UI-09: F5 · 09 Phiên tập – lỗi chết người (Node `9:2`)
- **Mục đích:** Takeover toàn màn hình màu đỏ rực, tạm dừng đồng hồ phiên tập và ngắt metronome khi người tập nhấc búp bê.
- **Kích thước & Định hướng:** 844 × 390 px, Ngang (Landscape).
- **Màu nền:** Toàn màn hình phủ đỏ `#DC2626`, chân trang đỏ sẫm `#7F1D1D`.
- **Cấu trúc phần tử con:**
  - Thanh trạng thái khẩn cấp (Node `9:4`): "⏸ PHIÊN TẠM DỪNG · LỖI NGUY HIỂM" (nền đen mờ 25%, chữ in hoa 13 px, letter-spacing 1 px).
  - Khối chữ báo động cực đại (Node `9:7`):
    - Từ khóa lệnh khẩn cấp (Node `9:8`): **"ĐẶT XUỐNG!"** (font-size **64 px**, line-height 70 px, font-weight 900).
    - Giải thích lỗi y khoa (Node `9:10`): "Đừng vác chạy, đừng dốc ngược." (28 px / 36 px, weight 700).
    - Hành động cần làm ngay (Node `9:12`): "Đặt bé nằm ngửa và thổi ngạt 5 hơi." (20 px / 28 px).
  - Biểu tượng chấm than tròn khổng lồ (Node `9:15`): Đường kính 180 px, nền trắng mờ 15%, dấu `!` kích thước 90 px, weight 900.
  - Footer thông tin phát hiện & điều kiện giải tỏa (Node `9:18`):
    - Trái: "Phát hiện: búp bê bị nhấc khỏi sàn > 0,5 giây"
    - Phải: "Tiếp tục khi búp bê nằm lại trên sàn"
- **Quy tắc máy trạng thái:**
  - Đồng hồ phiên tập DỪNG.
  - Tiếng bíp metronome NGẮT LẬP TỨC.
  - Ghi nhận lỗi vào lịch sử phiên: `fatalEverOccurred = true`.
  - CHỈ TIẾP TỤC khi búp bê được đặt trở lại sàn (`doll_lifted < 0.2`) ➜ Khôi phục về đúng bước đang làm dở tại `UI-07`.

### UI-10: F7 · 10 Co giật – lỗi vật vào miệng (Node `10:2`)
- **Mục đích:** Bản demo lỗi nguy hiểm duy nhất của kịch bản Co giật trong Vòng 1.
- **Kích thước & Định hướng:** 844 × 390 px, Ngang (Landscape).
- **Màu nền:** Toàn màn hình phủ đỏ `#DC2626`.
- **Cấu trúc phần tử con:**
  - Header: "CO GIẬT · BẢN DEMO" (Node `10:4`).
  - Lời nhắc khẩn cấp (Node `10:7`):
    - Lệnh dừng (Node `10:8`): **"BỎ THÌA RA!"** (font-size **56 px**, line-height 64 px, weight 900).
    - Giải thích y khoa (Node `10:10`): "Không nhét gì vào miệng người co giật." (26 px / 34 px).
    - Hành động đúng (Node `10:12`): "Dẹp vật cứng xung quanh và bấm giờ cơn giật." (20 px).
  - Hộp đồng hồ bấm giờ cơn giật (Node `10:14`, góc dưới phải): Nền đen mờ 25%, bo góc 16 px: "⏱ Cơn giật: 01:12 · quá 5 phút gọi 115".
  - Footer: "Phát hiện: vật (thìa) gần miệng người đóng vai" và "Công cụ luyện tập".
- **Chuyển trạng thái:** Khi vật được rút ra khỏi miệng ➜ Giải tỏa lỗi và quay về màn hình theo dõi co giật.

### UI-11: F6 · 11 Kết quả – chưa đạt (Node `11:2`)
- **Mục đích:** Báo cáo chi tiết sau buổi tập, giải thích lý do không đạt và biểu diễn dòng thời gian lỗi.
- **Kích thước & Định hướng:** 390 × 844 px, Dọc (Portrait).
- **Màu nền:** `#F7FAF9` (Sáng).
- **Cấu trúc phần tử con:**
  - Tiêu đề phụ: "Đuối nước · 10/11 · 4 phút 12 giây" (Node `11:10`).
  - Thẻ kết quả tổng quát (Node `11:13`): Nền đỏ nhạt `#FEF2F2`, viền `#FECACA`:
    - Chip đỏ `CHƯA ĐẠT` (Node `11:15`, nền `#FEE2E2`, chữ `#B91C1C`).
    - Tiêu đề (Node `11:18`): "Còn 1 lỗi nguy hiểm" (26 px).
    - Giải thích nguyên tắc (Node `11:21`): "Điểm kỹ thuật 82/100, nhưng chưa đạt vì có lỗi có thể gây hại."
  - **Thẻ Dòng thời gian lỗi (Error Timeline) (Node `11:23`):**
    - Tiêu đề: "Dòng thời gian" (16 px).
    - Thanh tiến trình tổng thể (Node `11:26`): Nền xanh lá nhạt `#DCFCE7`, cao 22 px, radius 11 px.
    - Điểm vạch lỗi đỏ (Node `11:27`): Tại vị trí 8%, chiều rộng 6%, màu đỏ `#EF4444`.
    - Điểm vạch lỗi vàng (Node `11:28`): Tại vị trí 55%, chiều rộng 10%, màu vàng `#F59E0B`.
    - Chú giải mốc thời gian (Node `11:29`): "● 0:21 Nhấc búp bê lên" (chữ đỏ) và "● 2:41 Ép chậm" (chữ vàng).
  - Thẻ điểm chi tiết 4 tiêu chí (Node `11:36`):
    - Kiểm tra phản ứng: "Đúng" (chip xanh `.ok`).
    - 5 hơi thổi đầu: "5/5" (chip xanh `.ok`).
    - Nhịp ép trung bình: **108 /phút** (in đậm).
    - Thời gian trong dải 100–120: **74%** (in đậm).
  - Thẻ lời khuyên khắc phục (Node `11:59`): Nền ngọc nhạt `#F0FDFA`, viền `#99F6E4`:  
    *"Lời khuyên: Khi thấy bé, giữ bé nằm yên trên sàn. Không nhấc lên trước khi thổi ngạt."*
  - Các nút hành động:
    - Nút chính (Node `11:63`): "Tập lại phần sai" (nền `#0F9D8A`, cao 56 px).
    - Nút phụ (Node `11:66`): "Về trang chủ" (Ghost button, viền 2 px `#0F9D8A`, nền trắng).
- **Chuyển trạng thái:** Bấm "Tập lại phần sai" ➜ Nhảy vào bước bị lỗi trong phiên tập. Bấm "Về trang chủ" ➜ Quay lại `UI-03`.

---

## 5. DESIGN SYSTEM & TOKENS

Trích xuất trực tiếp từ Frame **`14:2` (`00 Bảng màu và chữ`)** và toàn bộ cây thuộc tính của các màn hình:

### 5.1. Bảng màu (Color Palette Tokens)

```css
:root {
  /* Brand Tokens */
  --color-brand: #0F9D8A;            /* Xanh ngọc thương hiệu chính */
  --color-brand-light: #E6F6F3;      /* Nền biểu tượng số đếm (UI-01) */
  --color-brand-surface: #F0FDFA;    /* Nền thẻ thông tin bảo mật (UI-02, UI-11) */
  --color-brand-border: #99F6E4;     /* Viền thẻ xanh ngọc nhạt */
  --color-brand-dark: #0D8272;       /* Trạng thái nhấn / active của nút */

  /* Semantic - Đúng / Hoàn thành (Success) */
  --color-success: #22C55E;          /* Xanh lá chuẩn: dải nhịp 100-120, khung búp bê */
  --color-success-bg: #DCFCE7;       /* Nền chip hoàn thành .ok, nền thanh timeline */
  --color-success-text: #15803D;     /* Chữ xanh lá đậm cho chip */
  --color-success-glow: #86EFAC;     /* Chữ highlight trên nền tối: "● Tốt lắm" */

  /* Semantic - Cảnh báo (Warning) */
  --color-warning: #F59E0B;          /* Vàng hổ phách: cảnh báo nhịp ép, viền 10px */
  --color-warning-bg: #FEF3C7;       /* Nền chip cảnh báo .warn */
  --color-warning-text: #B45309;     /* Chữ vàng cam đậm */
  --color-warning-light: #FCD34D;    /* Chữ cảnh báo trên nền tối: "▲ Chậm quá" */

  /* Semantic - Lỗi chết người / Nguy hiểm (Fatal / Danger) */
  --color-danger: #EF4444;           /* Đỏ vạch timeline lỗi nguy hiểm */
  --color-danger-screen: #DC2626;    /* Nền đỏ toàn màn hình tạm dừng (UI-09, UI-10) */
  --color-danger-dark: #7F1D1D;      /* Nền sẫm thanh tiêu đề lỗi chết người */
  --color-danger-bg: #FEE2E2;        /* Nền chip lỗi nguy hiểm .bad */
  --color-danger-text: #B91C1C;      /* Chữ đỏ đậm */
  --color-danger-subtle: #FEF2F2;    /* Nền card CHƯA ĐẠT (UI-11) */
  --color-danger-border: #FECACA;    /* Viền card CHƯA ĐẠT */

  /* Nền và Bề mặt (Canvas & Surfaces) */
  --color-canvas-menu: #F7FAF9;      /* Nền các màn hình dọc (UI-01..04, UI-11) */
  --color-canvas-training: #0B1220;  /* Nền các màn hình ngang tập luyện (UI-05..08) */
  --color-surface-white: #FFFFFF;    /* Nền thẻ trắng */
  --color-border-card: #E2E8F0;      /* Viền thẻ xám chuẩn */
  --color-border-subtle: #F1F5F9;    /* Viền ngăn cách nhẹ */
  --color-border-dark: rgba(255, 255, 255, 0.1); /* Viền đồng hồ trên nền tối */

  /* Chữ viết (Typography Colors) */
  --color-text-main: #0F172A;        /* Chữ đen slate tiêu đề chính */
  --color-text-muted: #64748B;       /* Chữ xám phụ đề, nhãn hướng dẫn */
  --color-text-light: #FFFFFF;       /* Chữ trắng trên nền tối */
  --color-text-light-muted: #94A3B8; /* Chữ xám phụ trên nền tối */
  --color-text-light-sub: #CBD5E1;   /* Chữ phụ trợ trên nền tối */

  /* Hộp cảnh báo y tế (Safety Callout) */
  --color-safety-bg: #FFF7ED;
  --color-safety-border: #FDBA74;
  --color-safety-text: #9A3412;
}
```

### 5.2. Thang Typography chuẩn

- **Font chữ gốc:** `'Be Vietnam Pro'`, font dự phòng: `'Inter', system-ui, -apple-system, sans-serif`.

```css
/* Typography Scale */
--font-family-base: 'Be Vietnam Pro', Inter, system-ui, -apple-system, sans-serif;

/* 1. Mức cực lớn (Quan sát từ 2 mét) */
--font-size-hero-fatal: 64px;     /* "ĐẶT XUỐNG!" - Line-height: 70px, Weight: 900 */
--font-size-hero-seizure: 56px;   /* "BỎ THÌA RA!" - Line-height: 64px, Weight: 900 */
--font-size-countdown: 120px;     /* Số đếm 3-2-1 - Line-height: 120px, Weight: 800 */
--font-size-prompt-2m: 44px;      /* "Ép tiếp, giữ nhịp này" - Line-height: 52px, Weight: 800 */
--font-size-tachometer: 52px;     /* Số BPM "112", "86" - Line-height: 60px, Weight: 800 */

/* 2. Tiêu đề chuẩn */
--font-size-h1-large: 34px;       /* "First AIde" - Line-height: 42px, Weight: 700 */
--font-size-h1: 28px;             /* "Bạn tập theo cách nào?" - Line-height: 36px, Weight: 700 */
--font-size-h2: 20px;             /* Tiêu đề thẻ - Line-height: 28px, Weight: 700 */
--font-size-subhead: 28px;        /* Lời giải thích lỗi - Line-height: 36px, Weight: 700 */

/* 3. Văn bản nội dung */
--font-size-body-large: 17px;     /* Nút CTA, giới thiệu - Line-height: 26px, Weight: 600-700 */
--font-size-body: 15px;           /* Nội dung thường - Line-height: 22px, Weight: 400 */
--font-size-body-sm: 14px;        /* Mô tả phụ - Line-height: 20px, Weight: 400 */

/* 4. Nhãn và Vi mô */
--font-size-caption: 12px;        /* Vạch chia, tab bar - Line-height: 16px, Weight: 600-700 */
--font-size-chip: 12px;           /* Badge trạng thái - Line-height: 16px, Weight: 700 */
--font-size-micro: 11px;          /* Số chia độ gauge 80, 140 - Line-height: 14px */
```

### 5.3. Spacing, Bo góc & Đổ bóng (Radii & Elevation)
- **Bo góc màn hình di động:** `border-radius: 28px`.
- **Bo góc thẻ (Card):** `border-radius: 20px`.
- **Bo góc nút bấm lớn (Button):** `border-radius: 16px` (Chiều cao chuẩn: 56 px).
- **Bo góc viên thuốc (Chip / Pill):** `border-radius: 999px`.
- **Bo góc khung biểu tượng (Icon box):** `14px` (nhỏ) và `22px` (lớn 72 × 72 px).
- **Đổ bóng (Elevation):** `box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15)`.

---

## 6. REUSABLE COMPONENTS

Hệ thống component được phân rã thành 3 cấp độ:

```
src/components/
├── common/                   # Atom components dùng chung
│   ├── Button.ts             # Primary (#0F9D8A), Ghost, Danger (56px)
│   ├── Chip.ts               # Badge trạng thái (.ok, .warn, .bad, .soon)
│   ├── SafetyCallout.ts      # Khung cảnh báo y tế bắt buộc + gọi 115
│   ├── IconBox.ts            # Hộp icon bo tròn
│   └── OrientationGuard.ts   # Lớp phủ nhắc xoay ngang màn hình
├── training/                 # Molecule/Organism cho phiên tập
│   ├── StepProgressHUD.ts    # Thanh 5 viên thuốc bước tập (.done, .now, .pending)
│   ├── LargePromptBanner.ts  # Khung lời nhắc đọc từ 2 m (status dot + 44px text)
│   ├── CprTachometer.ts      # Đồng hồ nhịp ép (Số BPM 52px, thanh đo, kim chỉ, 18/30)
│   ├── CountdownTimer.ts     # Vòng tròn đếm ngược 3-2-1 (220px, viền 10px)
│   ├── CameraOverlay.ts      # Khung ngắm nét đứt búp bê + camera stream
│   ├── FatalErrorTakeover.ts # Màn hình đỏ phủ kín dừng phiên khi có lỗi chết người
│   └── WarningBorder.ts      # Viền vàng inset 10px cảnh báo nhịp ép lệch
└── results/                  # Component màn hình kết quả
    ├── ErrorTimelineBar.ts   # Thanh thời gian trực quan đánh dấu vị trí vạch lỗi
    ├── MetricRow.ts          # Dòng thống kê từng chỉ số (check, breath, bpm, in-range)
    └── AdviceCard.ts         # Khung gợi ý khắc phục sau bài tập
```

---

## 7. UX FLOW & SCREEN STATES

### 7.1. Sơ đồ Luồng trạng thái tổng thể (State Machine UX Flow)

```mermaid
stateDiagram-v2
  [*] --> UI01_Welcome
  UI01_Welcome --> UI02_Permissions: Bấm "Tôi đã hiểu, bắt đầu"
  UI02_Permissions --> UI03_ScenarioSelect: Camera được cấp quyền
  UI02_Permissions --> PermissionDenied: Người dùng chặn Camera
  PermissionDenied --> UI02_Permissions: Bấm "Thử lại" sau khi mở cài đặt

  UI03_ScenarioSelect --> UI04_DeviceSetup: Chọn "Đuối nước"
  UI03_ScenarioSelect --> UI10_SeizureDemo: Chọn "Co giật (Demo)"

  UI04_DeviceSetup --> UI05_Calibration: Bấm "Đã đặt xong" & Xoay ngang máy
  
  UI05_Calibration --> UI06_Countdown: Đủ 3 điều kiện (Người + Búp bê + Sáng) >= 1.5s
  UI06_Countdown --> UI07_Training_Normal: Đếm ngược về 0

  state TrainingSession {
    UI07_Training_Normal --> UI08_Training_Warning: Nhịp ép <100 hoặc >120 bpm
    UI08_Training_Warning --> UI07_Training_Normal: Nhịp ép trở về 100-120 bpm
    
    UI07_Training_Normal --> UI09_Training_Fatal: Nhấc búp bê (doll_lifted >= 0.8 trong >=0.5s)
    UI08_Training_Warning --> UI09_Training_Fatal: Nhấc búp bê
    
    UI09_Training_Fatal --> UI07_Training_Normal: Đặt búp bê xuống sàn (Khôi phục đúng bước dở)

    UI07_Training_Normal --> TrackingLost: Mất người/búp bê > 2s
    TrackingLost --> UI07_Training_Normal: Nhận diện lại được
  }

  UI07_Training_Normal --> UI11_Results: Hoàn thành đủ 30:2 chu kỳ cấu hình
  UI11_Results --> UI04_DeviceSetup: Bấm "Tập lại phần sai"
  UI11_Results --> UI03_ScenarioSelect: Bấm "Về trang chủ"
```

### 7.2. Bảng ma trận các trạng thái giao diện (UI State Matrix)

| Tên trạng thái | Mã UI | Định hướng | Kênh thị giác chính | Kênh âm thanh | Tác động phiên tập |
|---|---|---|---|---|---|
| **Welcome** | `UI-01` | Dọc | Sáng `#F7FAF9`, nút xanh ngọc | Im lặng | Chưa tính giờ |
| **Permissions** | `UI-02` | Dọc | Thẻ chọn và cam kết bảo mật | Im lặng | Yêu cầu `getUserMedia` |
| **Permission Denied** | Fallback | Dọc | Cảnh báo cam, icon ổ khóa, nút hướng dẫn | Im lặng | Chặn tiến trình đến khi cấp quyền |
| **Scenario Select** | `UI-03` | Dọc | Thẻ nổi bật Đuối nước, thẻ Co giật | Im lặng | Nạp config tương ứng |
| **Device Setup** | `UI-04` | Dọc | Sơ đồ SVG 45°, 1.5–2.5 m | Im lặng | Nhắc xoay ngang máy |
| **Calibration** | `UI-05` | Ngang | Camera nền, khung xanh nét đứt, checklist 3 dấu | Giọng nhắc căn chỉnh | Tự động chuyển khi đủ 3 dấu kiểm |
| **Countdown** | `UI-06` | Ngang | Camera mờ 60%, vòng tròn số 120px 3-2-1 | Đọc to kịch bản + tiếng bíp đếm | Khởi tạo phiên tập khi về 0 |
| **Training (Đúng)** | `UI-07` | Ngang | Chữ xanh `#86EFAC`, prompt 44px, BPM 112 xanh lá | Metronome 110 bpm đều đặn | Đồng hồ chạy, tích lũy số lần ép |
| **Training (Cảnh báo)** | `UI-08` | Ngang | Viền vàng 10px, prompt 44px vàng, BPM 86 vàng | Nhắc giọng "Ép nhanh hơn" (cooldown 10s) | Không dừng giờ, ghi lỗi kỹ thuật |
| **Training (Lỗi chết người)** | `UI-09` | Ngang | Toàn màn hình phủ đỏ `#DC2626`, chữ 64px "ĐẶT XUỐNG!" | Ngắt metronome ngay, còi báo động | Dừng giờ, ghi nhận `fatalEverOccurred` |
| **Tracking Lost** | Fallback | Ngang | Lớp phủ xám mờ: "Không thấy búp bê · hãy căn chỉnh lại" | Nhắc giọng căn chỉnh | Tạm dừng đo nhịp ép, giữ nguyên bước |
| **Seizure Demo Fatal** | `UI-10` | Ngang | Toàn màn hình phủ đỏ, chữ 56px "BỎ THÌA RA!" | Giọng báo động khẩn cấp | Đếm giờ cơn giật |
| **Results (Chưa đạt)** | `UI-11` | Dọc | Thẻ đỏ nhạt, chip Chưa đạt, vạch đỏ trên timeline | Giọng tổng kết đánh giá | Xuất bản ghi JSON cục bộ |
| **Results (Đạt)** | `UI-11b` | Dọc | Thẻ xanh ngọc, chip Đạt, timeline toàn vạch xanh | Âm thanh chúc mừng | Xuất bản ghi JSON cục bộ |

---

## 8. RESPONSIVE & ACCESSIBILITY REQUIREMENTS

### 8.1. Khả năng quan sát từ khoảng cách 2 mét (2-Meter Legibility)
- **Tình huống thực tế:** Người tập quỳ trên sàn, cách điện thoại 1,5–2,5 m. Không thể đọc chữ thông thường.
- **Giải pháp UX bắt buộc:**
  - Nhận biết trạng thái qua **thị giác ngoại vi (Peripheral Color Zoning)**: Xanh navy tối (bình thường), viền vàng inset 10 px (lệch nhịp), đỏ phủ kín toàn màn hình (lỗi chết người).
  - Lời nhắc hành động tối thiểu **44 px** đến **64 px** với độ đậm cực đại (800–900).
  - Số đo nhịp ép tim **52 px** kèm kim đo trực quan.
  - Âm thanh là kênh dẫn dắt chính; màn hình là kênh kiểm chứng phụ.

### 8.2. Xoay màn hình & Ràng buộc thiết bị di động (Orientation & Safe Area)
- **Nguyên tắc:** Dọc ở Onboarding & Kết quả; Ngang khi Căn chỉnh & Tập luyện.
- **Rào cản iOS Safari:** Script không thể tự động khóa xoay màn hình bằng `screen.orientation.lock()`.
- **Giải pháp:** Sử dụng component `OrientationGuard` theo dõi `@media (orientation: portrait)` khi đang ở các bước luyện tập. Nếu người dùng cầm dọc, hiển thị overlay yêu cầu xoay ngang điện thoại.
- **Safe Area Insets:** Áp dụng padding động `env(safe-area-inset-left)` và `env(safe-area-inset-right)` để các nút trên Top HUD không bị che khuất bởi Dynamic Island hoặc tai thỏ trên iPhone.

### 8.3. Tiêu chuẩn tiếp cận (Accessibility - WCAG 2.1)
- Tương phản màu sắc:
  - Chữ trắng trên nền đỏ `#DC2626`: Tỷ lệ **4.8:1** (Đạt chuẩn AA).
  - Chữ xanh sáng `#86EFAC` trên nền navy `#0B1220`: Tỷ lệ **11.2:1** (Đạt chuẩn AAA).
  - Chữ vàng `#FCD34D` trên nền navy `#0B1220`: Tỷ lệ **12.5:1** (Đạt chuẩn AAA).
- ARIA Semantics:
  - `<div role="alert" aria-live="assertive">` dành cho cảnh báo lỗi chết người (UI-09, UI-10).
  - `<div role="status" aria-live="polite">` dành cho thông báo chuyển bước tập và chỉ số BPM.

---

## 9. FIGMA VS REPOSITORY DISCREPANCIES

Bảng đối chiếu toàn diện các điểm khác biệt giữa bản thiết kế Figma chuẩn và tài liệu hiện có trong repo:

| Hạng mục đối chiếu | Node ID trên Figma | File & Dòng trong Repo | Bản chất mâu thuẫn / Khoảng cách kỹ thuật | Hướng giải quyết thống nhất cho Codex |
|---|---|---|---|---|
| **Điều kiện ánh sáng trong Căn chỉnh** | Node `5:24`–`5:27` (Checklist `!` "Hơi tối · bật thêm đèn") | `docs/contracts/AI_SIGNALS.md` (dòng 10–23) | Figma yêu cầu 3 điều kiện: Người + Búp bê + Đủ sáng. Nhưng hợp đồng tín hiệu của Han **hoàn toàn không có trường ánh sáng** (`lighting_ok` hoặc `lux`). | *Giải pháp:* Viết hàm tính toán độ sáng trung bình qua Canvas API (`getImageData`) từ frame video thực tế trên trình duyệt; nếu chưa có camera thì dùng cờ Mock. |
| **Nhận diện bước 1 (Kiểm tra phản ứng)** | Node `7:18`–`7:19` (HUD bước `✓ Phản ứng`) | `docs/contracts/AI_SIGNALS.md` (dòng 36, Gap C-01) | Quy trình y khoa yêu cầu phát hiện `hands_on_shoulders >= 0.7`, nhưng mô hình của Han **chưa hỗ trợ nhận diện vai**. | *Giải pháp:* Cung cấp cơ chế xác nhận bằng nút chạm lớn hoặc phím tắt giả lập có dán nhãn `MOCK_INPUT`, không tự bịa tín hiệu AI. |
| **Đếm 5 hơi thổi đầu tiên** | Node `7:25`–`7:26` (HUD `✓ 5 hơi thổi`) & `11:45` ("5 hơi thổi đầu 5/5") | `docs/contracts/AI_SIGNALS.md` (dòng 37, Gap C-02) | Tín hiệu `mouth_to_mouth` của Han là độ tin cậy liên tục (0.00–1.00), không thể dùng để đếm chính xác 5 lần rời rạc nếu không có thuật toán phát hiện sườn xung. | *Giải pháp:* Yêu cầu State Machine sử dụng bộ lọc phát hiện sườn lên (rising edge) hoặc nhận sự kiện `breath_event` định danh riêng; hỗ trợ phím mock đếm hơi thổi cho bản demo 15/11. |
| **Thẩm quyền reset nhịp ép tim** | Node `7:27` (`Ép tim 30 : 2 · chu kỳ 2/5`) & `7:58` (`18 / 30`) | `docs/contracts/AI_SIGNALS.md` (dòng 29, 38, Gap C-03) | Chưa thống nhất ai là người reset bộ đếm ép tim khi chuyển giữa 30 ép và 2 thổi. | *Giải pháp:* Thống nhất State Machine làm chủ thẩm quyền: chỉ nhận nhịp ép đơn lẻ từ Han/Mock và tự động quản lý số đếm chu kỳ `count % 30`. |
| **Biến thể Kết quả ĐẠT** | Node `11:2` (`F6 · 11 Kết quả – chưa đạt`) | `docs/modules/DROWNING_STATE_MACHINE.md` (dòng 44, 73) | Figma chỉ vẽ màn hình kết quả `CHƯA ĐẠT` do có lỗi chết người; thiếu màn hình khi người tập làm đúng hoàn toàn (`ĐẠT`). | *Giải pháp:* Codex cần lập trình thêm biến thể `passed = true` dựa trên cùng cấu trúc thẻ: đổi huy hiệu xanh lá `ĐẠT`, điểm kỹ thuật > 80, thanh timeline toàn vạch xanh. |
| **Quy ước đặt tên màn hình** | Node `1:2` đến `11:2` (Tiền tố `F1 ·`, `F2 ·`...) | `design/screens.html` (dòng 47, 65, 88...) | `screens.html` chỉ ghi số thứ tự `01 Chào...` trong khi Figma gắn liền với luồng `F1–F7` trong `docs/2026-11-10-ui-ux-design.md`. | *Giải pháp:* Giữ mapping chuẩn kép: Mã UI kỹ thuật (`UI-01` đến `UI-11`) ánh xạ trực tiếp sang Node Figma tương ứng. |

---

## 10. PROPOSED FRONTEND ARCHITECTURE

Theo định hướng tối giản tại [ARCHITECTURE.md](file:///d:/project/First_AIde/ARCHITECTURE.md) mục 7:

### 10.1. Tech Stack Khuyến nghị
- **Build tool:** `Vite` 5.x (Native ES Modules, HMR siêu tốc, hỗ trợ plugin HTTPS cho camera di động).
- **Ngôn ngữ:** `TypeScript` 5.x (Chế độ `strict: true` để kiểm soát chặt chẽ kiểu dữ liệu hợp đồng tín hiệu và state machine).
- **Giao diện & Thành phần:** **Component hướng sự kiện tối giản (Lightweight Reactive Components / Vanilla DOM Modules)**. Không cài thêm React, Tailwind, Vue hay Redux để đảm bảo:
  - Tải trang tức thì trên mạng di động 4G.
  - Tối đa hóa hiệu năng rendering (giữ vững 60 FPS khi vừa render video camera vừa vẽ canvas khung xương).
  - Không có rủi ro xung đột dependency lạ.
- **Định dạng Styles:** CSS thuần sử dụng biến token chuẩn (`tokens.css`, `base.css`, `components/*.css`).
- **Âm thanh:** Web Audio API (`AudioContext`) cho bộ đếm Metronome 110 bpm với độ trễ thấp, kết hợp Web Speech API hoặc thẻ `<audio>` cho lời nhắc tiếng Việt.

### 10.2. Cấu trúc thư mục mã nguồn dự kiến (`src/`)

```
First_AIde/
├── index.html                 # Container ứng dụng SPA
├── vite.config.ts             # Cấu hình Vite dev server HTTPS
├── tsconfig.json              # TypeScript strict configuration
├── package.json               # Dependencies tối thiểu: vite, typescript
├── public/
│   ├── audio/                 # Âm thanh bíp metronome, chuông báo động
│   └── icons/                 # SVG icons
├── src/
│   ├── main.ts                # Bootstrap ứng dụng, khởi tạo UI Router
│   ├── styles/
│   │   ├── tokens.css         # Toàn bộ biến Design Tokens từ Figma 14:2
│   │   ├── reset.css          # Chuẩn hóa CSS trên iOS Safari / Android Chrome
│   │   └── screens.css        # Layout dọc/ngang và tiện ích
│   ├── types/
│   │   ├── signals.ts         # Kiểu dữ liệu AI Signal Packet (theo AI_SIGNALS.md)
│   │   ├── state.ts           # Kiểu dữ liệu State Machine & UI ViewModel
│   │   └── config.ts          # Kiểu dữ liệu cấu hình module bài tập
│   ├── core/
│   │   ├── state-machine.ts   # Pure State Machine (logic thuần túy, độc lập DOM)
│   │   ├── rule-evaluator.ts  # Đánh giá điều kiện thời gian (for_s, debounce)
│   │   ├── signal-adapter.ts  # Chuẩn hóa dữ liệu từ Han hoặc Mock
│   │   └── audio-manager.ts   # Quản lý Metronome 110 bpm và ưu tiên phát âm thanh
│   ├── mock/
│   │   ├── mock-provider.ts   # Bàn phím / Nút ảo tạo tín hiệu kiểm thử
│   │   └── drowning-scenario.json # Dữ liệu kịch bản mẫu
│   ├── components/            # Reusable UI Components (Button, HUD, Gauge, etc.)
│   └── screens/               # 11 Controllers render UI tương ứng
│       ├── Screen01Welcome.ts
│       ├── Screen02Permissions.ts
│       ├── Screen03ScenarioSelect.ts
│       ├── Screen04DeviceSetup.ts
│       ├── Screen05Calibration.ts
│       ├── Screen06Countdown.ts
│       ├── Screen07Training.ts
│       ├── Screen08Warning.ts
│       ├── Screen09FatalError.ts
│       ├── Screen10SeizureDemo.ts
│       └── Screen11Results.ts
```

---

## 11. UI–STATE MACHINE INTEGRATION CONTRACT

Nguyên tắc bất biến: **Giao diện người dùng là Passive View** — chỉ nhận `TrainingUIViewModel` bất biến từ State Machine để render và gửi lại các sự kiện cử chỉ người dùng (`UICallbackEvents`). UI không tự ý tính toán điểm số hoặc chuyển bước.

### 11.1. TypeScript Interface: `TrainingUIViewModel`

```typescript
export type TrainingScreenId =
  | 'welcome'        // UI-01
  | 'permissions'    // UI-02
  | 'select'         // UI-03
  | 'setup'          // UI-04
  | 'calibration'    // UI-05
  | 'countdown'      // UI-06
  | 'training'       // UI-07, UI-08, UI-09
  | 'results';       // UI-11

export type DrowningStepId = 'check' | 'call' | 'airway' | 'breaths' | 'cycle';

export interface StepStatus {
  id: DrowningStepId;
  label: string;
  status: 'pending' | 'active' | 'completed';
}

export interface TrainingUIViewModel {
  currentScreen: TrainingScreenId;
  dataSourceMode: 'MOCK_INPUT' | 'LIVE_CAMERA_AI';

  // Dữ liệu màn hình Căn chỉnh (UI-05)
  calibration?: {
    personDetected: boolean;
    dollDetected: boolean;
    lightingAdequate: boolean;
    allConditionsMet: boolean;
  };

  // Dữ liệu đếm ngược (UI-06)
  countdownValue?: number; // 3, 2, 1

  // Dữ liệu phiên tập trực tiếp (UI-07, 08, 09)
  session?: {
    mode: 'normal' | 'warning' | 'fatal_paused' | 'tracking_lost';
    currentStepId: DrowningStepId;
    steps: StepStatus[];
    
    // Lời nhắc hiển thị 2 m
    promptText: string;
    promptSubtext?: string;
    promptSeverity: 'good' | 'warning' | 'fatal';

    // Nhịp tim và bộ đếm ép
    cprRateBpm: number | null;
    isBpmInRange: boolean; // 100 <= rate <= 120
    compressionCount: number; // e.g. 18
    targetCompressions: number; // e.g. 30
    currentCycle: number; // e.g. 2
    totalCycles: number; // e.g. 5
    elapsedFormatted: string; // "02:14"

    // Chi tiết khi có lỗi chết người (UI-09)
    fatalOverlay?: {
      title: string;          // "ĐẶT XUỐNG!"
      warningText: string;    // "Đừng vác chạy, đừng dốc ngược."
      instruction: string;    // "Đặt bé nằm ngửa và thổi ngạt 5 hơi."
      clearanceHint: string;  // "Tiếp tục khi búp bê nằm lại trên sàn"
      reason: string;         // "Phát hiện: búp bê bị nhấc khỏi sàn > 0,5 giây"
    };
  };

  // Dữ liệu tổng kết kết quả (UI-11)
  results?: {
    passed: boolean; // Bắt buộc false nếu fatalEverOccurred = true
    fatalEverOccurred: boolean;
    technicalScore: number; // 0 - 100
    summaryTitle: string;
    summaryDescription: string;
    advice: string;
    totalDurationFormatted: string;

    timeline: Array<{
      timeSeconds: number;
      timeFormatted: string; // "0:21"
      label: string;
      severity: 'fatal' | 'warning';
      positionPercent: number; // 0 - 100%
    }>;

    metrics: {
      reactionCheck: 'correct' | 'incorrect' | 'skipped';
      initialBreaths: string; // "5/5"
      averageBpm: number;
      timeInBpmRangePercent: number; // e.g. 74
    };
  };
}
```

### 11.2. TypeScript Interface: `UICallbackEvents`

```typescript
export interface UICallbackEvents {
  // Điều hướng và cấp quyền
  onStartClicked: () => void;
  onRequestCameraPermissions: () => void;
  onScenarioSelected: (scenarioId: 'drowning_child' | 'seizure_demo') => void;
  onDeviceSetupCompleted: () => void;

  // Tương tác rảnh tay / thủ công
  onManualConfirmCall115: () => void; // Cho bước gọi 115 khi chưa có voice recognition
  
  // Điều hướng kết quả
  onRetryFailedSteps: () => void;
  onReturnToHome: () => void;

  // Bàn phím / Nút ảo cho chế độ phát triển (Dev Mock Panel)
  onDevTriggerSignal: (signalKey: string, value: number, durationSeconds?: number) => void;
  onDevAdvanceStep: () => void;
}
```

---

## 12. PHASED IMPLEMENTATION PLAN

Lộ trình thực hiện cho Codex chia làm 5 pha tuần tự:

```mermaid
gantt
    title Kế hoạch Triển khai Frontend của Codex (12/11 - 16/11)
    dateFormat  YYYY-MM-DD
    section Pha 1: Foundation
    Khung Vite + TS + Tokens           :2026-11-12, 1d
    section Pha 2: Components
    Dựng Thư viện Components + Mock     :2026-11-12, 2d
    section Pha 3: Screens
    Dựng hoàn thiện UI-01 đến UI-11    :2026-11-13, 2d
    section Pha 4: Core & Audio
    Ghép State Machine & Web Audio     :2026-11-14, 2d
    section Pha 5: CV & Testing
    Ghép Camera HTTPS & Kiểm thử 2m    :2026-11-15, 2d
```

- **Pha 1: Khởi tạo dự án & Tokens CSS (12/11):** Tạo `package.json`, `tsconfig.json`, `vite.config.ts` (hỗ trợ HTTPS), chuyển đổi Frame `14:2` thành `tokens.css`.
- **Pha 2: Xây dựng Thư viện Component & Dev Mock Panel (12–13/11):** Xây dựng các component nguyên tử (`Button`, `Chip`, `StepProgressHUD`, `CprTachometer`, `FatalErrorTakeover`, `OrientationGuard`). Tích hợp bảng điều khiển phím tắt giả lập tín hiệu.
- **Pha 3: Lắp ghép hoàn chỉnh 11 Màn hình UI-01 đến UI-11 (13–14/11 - Task V-10):** Dựng 11 view controllers, liên kết với Mock ViewModel.
- **Pha 4: Tích hợp Pure State Machine & Web Audio Engine (14–15/11 - Task V-06, V-07):** Kết nối State Machine vào UI. Tích hợp Metronome 110 bpm và âm thanh lời nhắc tiếng Việt (tự ngắt khi có lỗi chết người).
- **Pha 5: Tích hợp Signal Adapter của Han & Thử nghiệm trên thiết bị thật (15–16/11 - Task V-09, V-11):** Mở camera sau trên điện thoại qua HTTPS, kết nối nhận gói tin tín hiệu từ Han, kiểm thử góc nhìn 2 mét.

---

## 13. TEST & ACCEPTANCE CRITERIA

Căn cứ vào 4 cổng kiểm soát chất lượng tại [docs/TEST_PLAN.md](file:///d:/project/First_AIde/docs/TEST_PLAN.md):

### 13.1. Unit Test Máy trạng thái (Gate 1 — Headless Logic)
- **ST-01 (Nominal flow):** Nhận tuần tự 5 tín hiệu hoàn thành ➜ Chuyển đúng thứ tự bước: `check` ➜ `call` ➜ `airway` ➜ `breaths` ➜ `cycle`.
- **ST-03 (Lọc nhiễu ngắn):** Tín hiệu `doll_lifted = 0.92` trong 0.2 s (< 0.5 s) ➜ Không kích hoạt lỗi chết người.
- **ST-04 (Kích hoạt lỗi chết người):** Tín hiệu `doll_lifted = 0.92` duy trì ≥ 0.5 s ➜ Chuyển sang `fatal_paused`, toàn màn hình phủ đỏ `UI-09`, metronome tắt ngay lập tức, ghi 1 lỗi vào lịch sử.
- **ST-05 (Khôi phục sau sửa sai):** Hạ búp bê xuống sàn (`doll_lifted < 0.2`) ➜ Khôi phục đúng bước đang dở, giữ nguyên số đếm ép tim trước đó.
- **ST-06 (Quy tắc Chưa đạt):** Có ít nhất 1 lần xảy ra lỗi chết người ➜ Kết quả `UI-11` bắt buộc là `CHƯA ĐẠT` dù điểm kỹ thuật > 80.
- **ST-07 (Cooldown cảnh báo):** Ép chậm liên tục ➜ Chỉ nhắc âm thanh sau mỗi 10 giây, không spam tiếng mỗi frame.

### 13.2. Kiểm thử Giao diện & Thiết bị di động (Gate 2 — Visual & Mobile)
- **Độ chuẩn xác giao diện (Pixel Fidelity):** Từng màn hình hiển thị khớp 100% với cấu trúc và mã màu từ các Node Figma tương ứng (`1:2` đến `11:2`).
- **Khả năng đọc từ 2 mét:** Trên màn hình điện thoại đặt cách 2 m trong điều kiện phòng, người quan sát đọc rõ chữ số nhịp tim và phân biệt rõ 3 trạng thái: Xanh (bình thường), Viền vàng (lệch nhịp), Đỏ rực (lỗi nguy hiểm).
- **Trải nghiệm xoay màn hình:** Khởi động ở chế độ dọc (UI-01..04) ➜ Chuyển sang ngang khi vào Căn chỉnh (UI-05..10) ➜ Quay lại dọc khi xem Kết quả (UI-11). Hiển thị hướng dẫn nếu người dùng chưa xoay máy.
- **Mở khóa âm thanh:** Không bị trình duyệt di động chặn autoplay nhờ thao tác chạm ở UI-01/02.
- **Phục hồi khi từ chối quyền:** Khi người dùng bấm "Chặn" camera ➜ Hiển thị thông báo thân thiện hướng dẫn mở lại quyền, không bị sập ứng dụng.

---

## 14. OPEN DECISIONS / APPROVAL REQUIRED

Bảng theo dõi các quyết định cần Vinh và Nhóm phê duyệt trước khi khóa mã nguồn:

| Mã | Nội dung quyết định | Các phương án xem xét | Khuyến nghị kỹ thuật | Trạng thái |
|---|---|---|---|---|
| **D01** | Runtime chạy AI của Han | A. Chạy trực tiếp trên Web (MediaPipe/ONNX)<br>B. Chạy qua WebSocket bridge từ Python | **Phương án B (Mock + WebSocket bridge)** cho bản demo 15/11 để Frontend không bị phụ thuộc vào tiến độ port model của Han. | **OPEN** |
| **D02** | Nhận diện bước 1 (Kiểm tra phản ứng) | A. Đợi Han làm model phát hiện vai<br>B. Nút bấm thủ công / Phím mock dán nhãn | **Phương án B:** Nút bấm xác nhận trên màn hình kèm nhãn `MOCK_INPUT` minh bạch. | **OPEN** |
| **D03** | Cơ chế đếm 5 hơi thổi đầu tiên | A. Lấy confidence liên tục `mouth_to_mouth`<br>B. Bắt sự kiện dạng xung (pulse edge) | **Phương án B:** Bắt buộc phải có edge detection hoặc sự kiện rời rạc để tránh đếm trùng/sai. | **OPEN** |
| **D04** | Thẩm quyền reset bộ đếm ép tim | A. Model của Han tự reset<br>B. State Machine tự quản lý | **Phương án B:** State Machine làm chủ số đếm chu kỳ 30 ép : 2 thổi. | **OPEN** |
| **D05** | Số chu kỳ 30:2 để kết thúc bài tập | A. 1 chu kỳ (demo 1 phút)<br>B. 2 chu kỳ (~2 phút)<br>C. 5 chu kỳ chuẩn (~4 phút) | Đưa vào cấu hình JSON: `cycles: 2` cho bài thử nghiệm nhanh, `cycles: 5` cho bài chuẩn. | **OPEN** |
| **D08** | Công nghệ Frontend | A. TypeScript + Vite + CSS Modules<br>B. React + Tailwind CSS | **Phương án A:** Giữ ứng dụng siêu nhẹ, thời gian tải tức thì trên điện thoại và đạt 60 FPS khi xử lý video. | **OPEN** |
| **D09** | Thiết bị điện thoại nghiệm thu | Chọn 1 Android và 1 iOS | Samsung Galaxy (Chrome) và iPhone (Safari). | **OPEN** |

---

## 15. HANDOFF CHECKLIST FOR CODEX

Khi Codex Sol 6.1 High nhận tài liệu này để lập kế hoạch và triển khai, cần tuân thủ nghiêm ngặt danh sách kiểm tra sau:

- [ ] **1. Không sửa file ngoài phạm vi:** Tuyệt đối không chỉnh sửa thư mục `kill_test_1/`, các script Python của Han hoặc các file nhãn CSV.
- [ ] **2. Không tự ý viết lại quy trình y tế:** Giữ nguyên các thông báo bắt buộc: *Công cụ luyện tập, không dùng khi cấp cứu thật, luôn gọi 115*.
- [ ] **3. Tuân thủ ranh giới Vòng 1:** Không triển khai các tính năng thuộc `MVP ·` (`UI-12 Trang chủ`, `UI-13 Bảng quản lý lớp`).
- [ ] **4. Triển khai Design Tokens chuẩn:** Sử dụng chính xác các mã màu từ Frame `14:2` (`#0F9D8A`, `#22C55E`, `#F59E0B`, `#EF4444`, `#0B1220`, `#F7FAF9`).
- [ ] **5. Đảm bảo nguyên tắc 2 mét:** Font size lời nhắc phải đạt từ 44 px đến 64 px, chữ số BPM 52 px; mã hóa màu sắc toàn màn hình.
- [ ] **6. Tách rời State Machine:** Không để mã giao diện can thiệp trực tiếp vào frame camera hoặc tự ý thay đổi dữ liệu chấm điểm; giao diện chỉ đọc `TrainingUIViewModel` và phát `UICallbackEvents`.
- [ ] **7. Hỗ trợ chế độ giả lập (Mock First):** Toàn bộ 11 màn hình phải chạy được hoàn chỉnh bằng bàn phím/nút ảo trước khi ghép với camera thật.
- [ ] **8. Chạy kiểm thử thực tế:** Chạy đầy đủ typecheck (`tsc`), build (`vite build`) và kiểm thử logic state machine theo `docs/TEST_PLAN.md` trước khi báo cáo hoàn thành.

