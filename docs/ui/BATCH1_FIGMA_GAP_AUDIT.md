# BÁO CÁO AUDIT CHÊNH LỆCH THIẾT KẾ FIGMA VÀ GIAO DIỆN WEB (BATCH 1: UI-01 ĐẾN UI-06)

> **Người thực hiện:** Senior UX/UI Auditor & Visual QA Engineer  
> **Dự án:** First AIde — *Your AI aide for first aid*  
> **Workspace:** `D:\project\First_AIde`  
> **Tài liệu bàn giao tham chiếu:** [FIRST_AIDE_FIGMA_HANDOFF.md](file:///d:/project/First_AIde/docs/ui/FIRST_AIDE_FIGMA_HANDOFF.md)  
> **Mã nguồn thẩm định:** Thư mục `web/` (Commit Batch 1 UI-01 đến UI-06)  
> **File thiết kế có thẩm quyền:** [Figma Design Copy (`5eE9zfBWFkIQY7IUfkXt9m`)](https://www.figma.com/design/5eE9zfBWFkIQY7IUfkXt9m/First-AIde-%E2%80%93-UI-V%C3%B2ng-1---khung-MVP--Copy-?node-id=0-1&p=f&t=79CKYwzf8czJubFx-0)  
> **Chế độ kiểm thử:** READ-ONLY — Chỉ đọc mã nguồn, đối chiếu bằng chứng ảnh Playwright, tài liệu kiến trúc; không sửa code, không thay đổi Git.

---

## 1. PHẠM VI AUDIT & BẰNG CHỨNG XÁC THỰC TỪ FIGMA

### 1.1. Phạm vi thẩm định (Scope)
Thẩm định trực quan và khả dụng trải nghiệm người dùng (Visual & UX Gap Audit) cho **6 màn hình đầu tiên (Batch 1: UI-01 đến UI-06)** đã được triển khai mã nguồn tại `web/src/` và kiểm thử tự động qua Playwright (`web/tests/batch.spec.ts`).

### 1.2. Bằng chứng Figma xác thực (Verified Figma Evidence)
- **Tài khoản kiểm tra:** `lqv15112007@gmail.com` (Session ID: `e214fdf5-4875-4406-a727-f14b3425f2d1`).
- **File Key xác thực:** `5eE9zfBWFkIQY7IUfkXt9m` (Page `0:1` "First AIde – Màn hình", XML payload 64.294 bytes).
- **Danh sách Node ID đối chiếu:**
  - `UI-01`: Node `1:2` (`F1 · 01 Chào và an toàn`, 390 × 844 px)
  - `UI-02`: Node `2:2` (`F1 · 02 Vai trò và quyền`, 390 × 844 px)
  - `UI-03`: Node `3:2` (`F2 · 03 Chọn tình huống`, 390 × 844 px)
  - `UI-04`: Node `4:2` (`F3 · 04 Hướng dẫn đặt máy`, 390 × 844 px)
  - `UI-05`: Node `5:2` (`F3 · 05 Căn chỉnh camera`, 844 × 390 px)
  - `UI-06`: Node `6:2` (`F4 · 06 Kịch bản và đếm ngược`, 844 × 390 px)

### 1.3. Bằng chứng kiểm thử thực tế từ Web (Web Implementation & Playwright Evidence)
Kiểm tra trực tiếp kết quả kết xuất của 56 file ảnh chụp màn hình trong `web/test-results/` trên 4 cấu hình viewport chuẩn:
1. **Portrait chuẩn (iPhone 14/15):** 390 × 844 px
2. **Compact di động nhỏ (iPhone SE / Android nhỏ):** 320 × 740 px
3. **Landscape chuẩn luyện tập (Ngang):** 844 × 390 px
4. **Desktop đối chiếu:** 1280 × 900 px

---

## 2. SO SÁNH TỪNG MÀN HÌNH (SCREEN-BY-SCREEN: UI-01 ĐẾN UI-06)

```
        FIGMA DESIGN                                WEB IMPLEMENTATION
┌───────────────────────────┐               ┌───────────────────────────┐
│ [♥] (Icon trắng nền ngọc) │               │ [Bản mẫu nội bộ: Giả lập] │ <-- Thêm banner header
│ First AIde (Chữ đen đồng  │               │ [♥] (Icon text monochrome)│
│     nhất, 34px)           │  VS GAPS:     │ First AIde ("AI" màu ngọc)│ <-- Phân tách màu wordmark
│ [1] Đặt điện thoại...     │ ─────────────>│ [1] Đặt điện thoại...     │ (Badge 40px thay vì 48px)
│ [2] Tập trên búp bê...    │               │ [2] Tập trên búp bê...    │
│ [3] Xem lỗi và tập lại... │               │ [3] Xem lỗi và tập lại... │
│ [!] Đây là công cụ...     │               │ [!] Đây là công cụ...     │ (Trùng lặp 3 disclaimer)
│ [Tôi đã hiểu, bắt đầu]    │               │ [Tôi đã hiểu, bắt đầu]    │ (Nền #0d8272 thay vì #0f9d8a)
└───────────────────────────┘               └───────────────────────────┘
```

### 2.1. UI-01: Chào và an toàn (Node Figma `1:2`)
* **Khung nhìn chuẩn:** 390 × 844 px (Portrait).
* **Kết quả quan sát thực tế trên Web:**
  - **Biểu tượng trái tim (Node `1:10`–`1:11`):** Web dùng ký tự Unicode `♥` thô (`screens.ts` dòng 71) bên trong khung 72 × 72 px bo góc 22 px (`screens.css` dòng 38). Trên Windows/Edge, ký tự này hiển thị màu trắng phẳng thay vì biểu tượng trái tim sơ cứu sinh động.
  - **Wordmark tiêu đề (Node `1:14`):** Figma dùng một chuỗi văn bản thuần nhất `"First AIde"` màu đen `#0F172A`. Bản web phân tách thành `First <span>AI</span>de` (`screens.ts` dòng 76) và tô màu xanh ngọc cho chữ "AI" (`screens.css` dòng 144).
  - **Thẻ 3 bước (Node `1:19`–`1:36`):** Figma dùng badge số tròn kích thước 48 × 48 px (`1:21`, `1:28`, `1:33`). Bản web hiển thị badge 40 × 40 px (`screens.css` dòng 82).
  - **Nút CTA chính (Node `1:41`):** Figma dùng màu thương hiệu `#0F9D8A`. Bản web chuyển sang `--color-brand-dark` (`#0D8272`) nhằm đảm bảo độ tương phản tiếp cận WCAG AA (tỷ lệ 4.5:1 trên nền trắng).
  - **Cảnh báo an toàn (Node `1:37`):** Khung cam `#FFF7ED` hiển thị đúng nội dung, nhưng web chèn thêm 2 dòng ghi chú bản mẫu ("Bản mẫu nội bộ <span>Dữ liệu giả lập</span>" ở header và "Bản mẫu chỉ hiển thị giao diện, chưa nhận diện từ camera" ở footer).
  - **Khả năng hiển thị trên màn hình nhỏ (320 × 740 px):** Ảnh `compact/UI-01.png` có chiều cao thực tế **765 px** (vượt quá 740 px), gây xuất hiện thanh cuộn dọc không đáng có trên iPhone SE.

### 2.2. UI-02: Vai trò và quyền (Node Figma `2:2`)
* **Khung nhìn chuẩn:** 390 × 844 px (Portrait).
* **Kết quả quan sát thực tế trên Web:**
  - **Thẻ vai trò "Tự luyện" (Node `2:13`):** Hiển thị đúng viền xanh 2 px, nhưng nội dung rút gọn thành "Luyện tập với búp bê" (Figma ghi đầy đủ: "Tập 5 phút ở nhà, xem điểm của riêng bạn." và có chip xanh "Miễn phí" tại node `2:18`).
  - **Thẻ "Học viên trong lớp" (Node `2:24`):** **Hoàn toàn bị lược bỏ** trong `screens.ts` (dòng 87–94).
  - **Thẻ quyền riêng tư (Node `2:32`):** Figma ghi "Camera và micro" và giải thích video xử lý trên máy. Bản web đổi text thành: "Bản mẫu chỉ dùng camera để xem trước. Không ghi hoặc tải hình ảnh lên...".
  - **Lặp cảnh báo an toàn:** Bản web tiếp tục append khung cam `SafetyCallout` ("Đây là công cụ luyện tập...") xuống chân trang UI-02, trong khi Figma node `2:2` **không hề có** khung cảnh báo này.

### 2.3. UI-03: Chọn tình huống (Node Figma `3:2`)
* **Khung nhìn chuẩn:** 390 × 844 px (Portrait).
* **Kết quả quan sát thực tế trên Web:**
  - **Thẻ bài tập Đuối nước (Node `3:16`):** Figma thiết kế thẻ màu xanh ngọc `#0F9D8A` rất nổi bật, chữ trắng, có chip trắng "Sẵn sàng", badge thời lượng "⏱ 4 phút · Búp bê trẻ em" và mô tả 30:2. Bản web (`screens.ts` dòng 97–100) render thành nút bấm thông thường `.scenario-card` màu xám nhạt viền mỏng, đánh mất hoàn toàn visual hierarchy của kịch bản trọng tâm.
  - **Thẻ bài tập Co giật (Node `3:33`):** Figma có thẻ trắng, chip vàng "Bản demo". Web render thành nút disabled xám với text: "Co giật · Chưa có trong Batch 1".
  - **Các kịch bản tương lai (Node `3:42`, `3:51`):** Hai thẻ "Hóc dị vật" (Sắp có) và "Chảy máu · Rắn cắn · Tai nạn" (Năm 2) **bị bỏ sót hoàn toàn**, khiến màn hình trở nên trống trải.
  - **Thanh Bottom Navigation (Node `3:60`):** Bị lược bỏ hoàn toàn.

### 2.4. UI-04: Hướng dẫn đặt máy (Node Figma `4:2`)
* **Khung nhìn chuẩn:** 390 × 844 px (Portrait).
* **Kết quả quan sát thực tế trên Web:**
  - **Sơ đồ kỹ thuật SVG (Node `4:16`):** Được nhúng inline SVG, thể hiện góc 45°, độ cao 0,8–1,2 m và khoảng cách 1,5–2,5 m. Tuy nhiên, mũi tên kích thước đo khoảng cách chưa thực sự rõ ràng trên màn hình di động nhỏ.
  - **Danh sách 3 bước chuẩn bị (Node `4:30`, `4:37`, `4:44`):** Figma dùng các chip số tròn màu xanh lá (`.chip.ok`). Bản web dùng thẻ danh sách `<ol class="position-steps">` với số thứ tự mặc định của trình duyệt, làm giảm độ nhấn trực quan.
  - **Tràn viền trên màn hình nhỏ (320 × 740 px):** Ảnh `compact/UI-04.png` có chiều cao lên tới **853 px** (vượt 113 px so với viewport 740 px), người dùng bắt buộc phải cuộn trang mới thấy nút "Đã đặt xong".

### 2.5. UI-05: Căn chỉnh camera (Node Figma `5:2`)
* **Khung nhìn chuẩn:** 844 × 390 px (Landscape — Ngang).
* **Kết quả quan sát thực tế trên Web:**
  - **Định hướng màn hình:** Khi xem ở chế độ dọc (Portrait 390 × 844 px), chiều cao trang phình to lên tới **1018 px** (vượt màn hình nghiêm trọng).
  - **Bố cục ngang (Landscape 844 × 390 px):** Sử dụng lưới 2 cột (`grid-template-columns: minmax(0, 1fr) 250px` tại `screens.css` dòng 327).
  - **Che khuất khung nhìn Camera:** Cột phải 250 px bị nhồi nhét khung cảnh báo cam `SafetyCallout`, nút bấm CTA "Tiếp tục với checklist giả lập", và hàng loạt dòng disclaimer mờ làm che mất gần 40% diện tích camera phía sau.
  - **Khung ngắm búp bê (Node `5:4`):** Khung chữ nhật nét đứt màu xanh `#22C55E` bị co kéo vào một ô của layout grid thay vì đặt chính xác ở trung tâm màn hình (tọa độ 250, 150 px kích thước 330 × 150 px như Figma).
  - **Checklist giả lập (Node `5:9`):** Thay vì hiển thị badge trạng thái tĩnh, web đưa vào các thẻ `<input type="checkbox">` thực tế để tester kiểm tra luồng. Đây là giải pháp hợp lý cho Batch 1 nhưng giao diện checkbox HTML mặc định nhìn thô ráp so với các pill badge của Figma.

### 2.6. UI-06: Kịch bản và đếm ngược (Node Figma `6:2`)
* **Khung nhìn chuẩn:** 844 × 390 px (Landscape — Ngang).
* **Kết quả quan sát thực tế trên Web:**
  - **Đồng hồ đếm ngược (Node `6:13`):** Figma vẽ vòng tròn đường kính 220 px, viền 10 px xanh ngọc, số 120 px. Bản web trên màn hình ngang thông thường bị ép nhỏ xuống **140 px**, số đếm giảm còn **100 px** (`screens.css` dòng 389–390) do cột phải chỉ rộng 250 px.
  - **Thẻ tình huống (Node `6:4`):** Hiển thị đúng nội dung nhưng thiếu badge "TÌNH HUỐNG" màu vàng hổ phách nổi bật của Figma.
  - **Điểm dừng Batch 1:** Sau khi đếm ngược 3 ➜ 2 ➜ 1 ➜ 0, camera dừng lại và hiển thị thông báo: *"Đếm ngược hoàn tất. Batch 1 dừng tại đây; chưa bắt đầu phiên tập. Camera đã dừng."* Đây là hành vi có chủ đích của Batch 1 (chưa nối sang UI-07).

---

## 3. THẨM ĐỊNH CHI TIẾT CÁC QUAN SÁT CỦA OWNER (ITEMS A ĐẾN G)

### A. Vấn đề nhận diện thương hiệu UI-01 (Branding Heart)
- **Quan sát của Owner:** Biểu tượng trái tim trên web hiện tại thiếu sắc thái đỏ (red appearance) so với mong đợi từ Figma.
- **Kết quả điều tra thực tế:**
  1. Trong file Figma `5eE9zfBWFkIQY7IUfkXt9m` (Node `1:10` và `1:11`): Phần tử chỉ là một `<text id="1:11">♥</text>` bên trong `<frame id="1:10">` nền xanh ngọc `#0F9D8A`. Figma **không có asset vector SVG logo riêng** và màu fill của text trong CSS mẫu (`screens.html` dòng 50) là `#fff` (trắng).
  2. Tuy nhiên, trên hệ điều hành macOS/iOS (môi trường của Designer), ký tự Unicode `♥` (U+2665) hoặc `❤️` thường được hệ thống tự động ánh xạ thành **Emoji trái tim màu đỏ**. Khi chạy trên Windows (Edge/Chrome), trình duyệt render font hệ thống dạng glyph văn bản phẳng màu trắng monochrome.
  3. **Khuyến nghị:** Cần xuất hoặc nhúng một asset vector SVG chuẩn (trái tim màu đỏ viền trắng hoặc chữ thập sơ cứu trắng trên nền trái tim đỏ) thay vì dùng text Unicode ngẫu nhiên.
  4. Về Wordmark "First AIde": Việc web tách màu chữ "AI" xanh ngọc là sáng tạo của lập trình viên, nhưng trên Figma node `1:14` là chữ đen đồng nhất 100%. Cần giữ tùy chọn này ở mục xin phê duyệt.

### B. Quyền và vai trò học viên UI-02 (Role & Permissions Scope)
- **Quan sát của Owner:** Figma có ô nhập mã lớp học viên; Figma nhắc đến "camera và micro" nhưng web chỉ xin quyền camera.
- **Thẩm định kỹ thuật:**
  1. Theo [ARCHITECTURE.md](file:///d:/project/First_AIde/ARCHITECTURE.md) mục 1 và [docs/PROJECT_SCOPE.md](file:///d:/project/First_AIde/docs/PROJECT_SCOPE.md) mục "Không thuộc Round 1": Lớp học, mã học viên và dashboard là tính năng của giai đoạn MVP. Việc Codex không triển khai logic nhập mã là **hoàn toàn chính xác theo phạm vi dự án**.
  2. Tuy nhiên, việc **xóa trắng hoàn toàn thẻ "Học viên trong lớp"** làm mất đi ngữ cảnh sản phẩm. Thẻ này nên được giữ lại ở trạng thái vô hiệu hóa (disabled) kèm chip *"Sắp có trong MVP"*.
  3. Về quyền Micro: Web phát âm thanh lời nhắc và tiếng bíp qua loa (output), hoàn toàn không thu âm giọng nói học viên (input). Trình duyệt web **chỉ cần quyền camera** để xử lý hình ảnh; tuyệt đối **không được xin quyền microphone** vì sẽ kích hoạt cảnh báo quyền riêng tư không cần thiết trên iOS/Android, gây nghi ngại cho người dùng.

### C. Danh mục kịch bản UI-03 (Scenarios Hierarchy)
- **Quan sát của Owner:** Cần so sánh thứ bậc các thẻ bài tập, chip trạng thái và hiển thị kịch bản co giật demo.
- **Thẩm định kỹ thuật:**
  1. Thẻ "Đuối nước" hiện tại trên web bị hạ cấp thành một nút bấm xám đơn điệu, mất hẳn nền xanh ngọc `#0F9D8A` và chip "Sẵn sàng".
  2. Thẻ "Co giật" bị đổi tên thành "Chưa có trong Batch 1". Cần đổi lại đúng Figma: Thẻ màu trắng, chip vàng "Bản demo", mô tả *"Bắt lỗi đưa thìa, đũa vào miệng. Cần người đóng vai."* và kích hoạt trạng thái disabled hoặc thông báo demo.
  3. Bổ sung 2 thẻ mờ ("Hóc dị vật" và "Chảy máu...") có chip "Sắp có" / "Năm 2" để giao diện không bị hẫng.

### D. Hướng dẫn đặt máy UI-04 (Setup Diagram & Hierarchy)
- **Quan sát của Owner:** Cần kiểm tra va chạm text, đường đo khoảng cách 1,5–2,5 m và thứ bậc các bước số.
- **Thẩm định kỹ thuật:**
  1. Sơ đồ SVG hiện tại bị chật chội trên màn hình 320 px. Cần bổ sung đường gióng kích thước (dimension line) hai đầu mũi tên rõ ràng cho khoảng cách 1,5–2,5 m và chiều cao 0,8–1,2 m.
  2. Ba bước số 1, 2, 3 nên được chuyển từ danh sách số `<ol>` mặc định thành 3 hàng thẻ có **chip tròn xanh ngọc** bo góc (`background: #E6F6F3; color: #0F9D8A`) như Figma node `4:30`–`4:44`.

### E. Màn hình căn chỉnh UI-05 (Calibration Overlay & Viewport)
- **Quan sát của Owner:** Cần xem xét việc khung xanh búp bê bị che khuất và các cảnh báo lặp lại làm cản trở camera.
- **Thẩm định kỹ thuật:**
  1. **Lỗi nghiêm trọng:** Hộp cảnh báo y tế màu cam `SafetyCallout` và các dòng text giải thích chiếm tới 40% diện tích màn hình ngang, đẩy khung ngắm búp bê lệch vị trí.
  2. Bắt buộc phải loại bỏ hộp `SafetyCallout` khỏi thân màn hình UI-05 và UI-06; thay vào đó chỉ dùng **thanh chân trang bán trong suốt cao 44 px** (`background: rgba(11, 18, 32, 0.75)`) với dòng chữ nhỏ gọn: *"Công cụ luyện tập · Gặp thật gọi 115 | Video không rời khỏi máy"* chuẩn theo Figma node `5:32`.
  3. Khung nét đứt xanh búp bê phải được neo tuyệt đối tại trung tâm luồng video.

### F. Kịch bản & đếm ngược UI-06 (Countdown Spatial Balance)
- **Quan sát của Owner:** Cân bằng không gian giữa kịch bản và vòng tròn đếm ngược; làm rõ điểm dừng Batch 1.
- **Thẩm định kỹ thuật:**
  1. Việc dừng lại ở số 0 và tắt camera là **hoàn toàn chính xác theo ranh giới của Batch 1**. Khi bước sang Batch 2, sự kiện `first-aide:countdown-complete` sẽ kích hoạt State Machine chuyển sang `UI-07`.
  2. Vòng tròn đếm ngược trên màn hình ngang cần được phục hồi kích thước 220 px (thay vì bị bóp méo còn 140 px).

### G. Các vấn đề UX toàn cục (Global UX Issues)
- **Quan sát của Owner:** Cảnh báo 115 bị trùng lặp quá nhiều; tràn viền trên màn hình nhỏ; kiểm tra tương phản và tiếp cận.
- **Thẩm định kỹ thuật:**
  1. **Chiến lược hiển thị cảnh báo (Disclosure Strategy):**
     - `UI-01` (Chào mừng): Giữ nguyên hộp cảnh báo cam lớn, nổi bật nhất (Node `1:37`).
     - `UI-02` đến `UI-04`: Chỉ cần dòng chân trang tinh gọn.
     - `UI-05` và `UI-06`: Dùng thanh footer mờ 44 px của Figma. Tuyệt đối không nhồi nhét hộp cam chiếm chỗ camera.
  2. **Tràn viền màn hình nhỏ (320 × 740 px):** Padding hiện tại `max(var(--space-4), env(...))` (24 px) là quá dày đối với màn hình 320 px. Cần giảm padding xuống 16 px trên màn hình hẹp để tránh cuộn trang.
  3. **Độ tương phản nút bấm:** Việc Codex dùng `#0D8272` thay vì `#0F9D8A` cho nút bấm nền trắng là một cải tiến tiếp cận (a11y) hợp lý, cần duy trì.

---

## 4. PHÂN LOẠI PHÁT HIỆN & ĐÁNH GIÁ MỨC ĐỘ ƯU TIÊN (P0 / P1 / P2)

### Quy ước phân loại (Classification):
1. **VERIFIED FIGMA MISMATCH:** Sai lệch trực tiếp so với bản thiết kế Figma chuẩn.
2. **FUNCTIONAL / A11Y DEFECT:** Lỗi chức năng, khả năng tiếp cận hoặc tràn layout thiết bị.
3. **OWNER-REQUESTED UX CHANGE:** Yêu cầu cải tiến nâng cao trải nghiệm từ Owner.
4. **EXISTING SCOPE DECISION:** Quyết định phạm vi có chủ đích cần phê duyệt xác nhận.
5. **OUT OF BATCH SCOPE:** Tính năng thuộc Batch 2 hoặc giai đoạn MVP.

---

| Mã Issue | Màn hình & Node Figma | Phân loại | Mức độ | Tóm tắt lỗi / Sai lệch |
|---|---|---|---|---|
| **ISSUE-01** | UI-05 (`5:2`), UI-06 (`6:2`) | FUNCTIONAL / A11Y | **P0** | Hộp cam `SafetyCallout` và các banner lặp che khuất camera và khung búp bê trên màn hình ngang. |
| **ISSUE-02** | UI-01, 04, 05, 06 | FUNCTIONAL / A11Y | **P1** | Tràn layout chiều dọc trên màn hình nhỏ (320 × 740 px), gây thanh cuộn trang không đáng có. |
| **ISSUE-03** | UI-03 (Node `3:16`) | VERIFIED FIGMA MISMATCH | **P1** | Thẻ "Đuối nước" mất nền xanh ngọc `#0F9D8A`, mất chip "Sẵn sàng" và badge thời lượng 4 phút. |
| **ISSUE-04** | UI-03 (Node `3:42`, `3:51`) | VERIFIED FIGMA MISMATCH | **P1** | Thiếu 2 thẻ kịch bản tương lai ("Hóc dị vật", "Chảy máu...") và thanh Bottom Tab Bar. |
| **ISSUE-05** | UI-02 (Node `2:24`) | EXISTING SCOPE DECISION | **P1** | Lược bỏ hoàn toàn thẻ "Học viên trong lớp" thay vì hiển thị dạng disabled kèm nhãn MVP. |
| **ISSUE-06** | UI-01 (Node `1:10`) | OWNER-REQUESTED UX CHANGE | **P1** | Biểu tượng tim Unicode `♥` hiển thị trắng đơn điệu trên Windows, thiếu nhận diện đỏ sơ cứu. |
| **ISSUE-07** | UI-04 (Node `4:30`–`4:44`) | VERIFIED FIGMA MISMATCH | **P2** | 3 bước chuẩn bị dùng số `<ol>` mặc định thay vì các chip số tròn màu xanh nền nhạt. |
| **ISSUE-08** | UI-04 (Node `4:16`) | OWNER-REQUESTED UX CHANGE | **P2** | Sơ đồ SVG thiếu đường gióng kích thước rõ nét cho khoảng cách 1,5–2,5 m. |
| **ISSUE-09** | UI-06 (Node `6:13`) | VERIFIED FIGMA MISMATCH | **P2** | Vòng tròn đếm ngược bị thu nhỏ xuống 140 px (thay vì 220 px chuẩn Figma). |
| **ISSUE-10** | UI-01 (Node `1:14`) | VERIFIED FIGMA MISMATCH | **P2** | Wordmark tự ý tách chữ "AI" màu xanh ngọc, không đồng nhất chữ đen như Figma. |
| **ISSUE-11** | UI-06 (Chân trang) | OUT OF BATCH SCOPE | **Info** | Đếm ngược dừng ở 0 và ngắt camera (Đúng thiết kế Batch 1, sẽ chuyển UI-07 ở Batch 2). |

---

## 5. KIỂM KÊ ASSET & TYPOGRAPHY TRÊN FIGMA

### 5.1. Bảng đối soát Typography thực tế

| Thành phần chữ | Font Family Figma | Cỡ chữ / Line-height Figma | Thực tế trên Web (`tokens.css`) | Đánh giá sai lệch |
|---|---|---|---|---|
| Tiêu đề Hero UI-01 | Be Vietnam Pro / 700 | 34 px / 42 px | `--font-size-h1-large`: 34px | Khớp 100% |
| Tiêu đề h1 các màn | Be Vietnam Pro / 700 | 28 px / 36 px | `--font-size-h1`: 28px | Khớp 100% |
| Tiêu đề thẻ h2 | Be Vietnam Pro / 700 | 20 px / 28 px | `--font-size-h2`: 20px | Khớp 100% |
| Số đếm ngược UI-06 | Be Vietnam Pro / 800 | 120 px / 120 px | 100px ở màn ngang (bị giảm) | **Sai lệch: Cần trả lại 120px** |
| Thân chữ nội dung | Be Vietnam Pro / 400 | 15 px / 22 px | `--font-size-body`: 15px | Khớp 100% |
| Badge / Chip | Be Vietnam Pro / 700 | 12 px / 16 px | `--font-size-chip`: 12px | Khớp 100% |

### 5.2. Tình trạng Vector Asset & Icon
- **Icon Trái tim UI-01:** Figma dùng text character `♥`. Đề xuất xuất asset SVG vector chuẩn: Trái tim màu đỏ `#EF4444` hoặc icon chữ thập y tế nền đỏ để đảm bảo tính nhất quán trên mọi hệ điều hành.
- **Sơ đồ bố trí UI-04:** Sơ đồ SVG inline hiện tại đã tương đối đầy đủ nhưng cần trau chuốt nét vẽ đường đo kích thước (dimension line).

---

## 6. ĐỀ XUẤT CẢI TIẾN UX CẦN OWNER DUYỆT (RECOMMENDED UX CHANGES)

### Đề xuất 1: Chiến lược tinh giản cảnh báo an toàn (Safety Disclosure Strategy)
* **Vấn đề:** Hiện tại cả 6 màn hình đều gánh khung cam `SafetyCallout`, gây mệt mỏi thị giác và che camera.
* **Giải pháp đề xuất:**
  - **Màn hình UI-01:** Giữ nguyên hộp cảnh báo cam lớn, viền đậm (Node `1:37`) vì đây là điểm chạm pháp lý đầu tiên.
  - **Màn hình UI-02, 03, 04:** Xóa hộp cam lớn, chỉ dùng 1 dòng chữ nhỏ mờ ở chân trang: *"Công cụ luyện tập · Cấp cứu thật gọi 115"*.
  - **Màn hình UI-05, UI-06 (Camera Landscape):** Xóa hoàn toàn hộp cam trong thân trang; chỉ hiển thị thanh footer bán trong suốt 44 px sát đáy theo đúng thiết kế gốc của Figma (Node `5:32`).

### Đề xuất 2: Trình bày tính năng "Học viên trong lớp" (UI-02)
* **Vấn đề:** Không lập trình tính năng lớp học trong Vòng 1, nhưng xóa mất thẻ sẽ làm sai lệch thiết kế.
* **Giải pháp đề xuất:** Render thẻ "Học viên trong lớp" với giao diện mờ (`opacity: 0.65`), input mã lớp ở trạng thái `disabled`, gắn thêm một chip nhỏ góc phải: `Sắp có trong MVP`. Khi người dùng bấm vào thì hiện toast nhẹ: *"Tính năng dành cho lớp học sẽ ra mắt trong giai đoạn MVP"*.

### Đề xuất 3: Biểu tượng thương hiệu trái tim đỏ (UI-01)
* **Giải pháp đề xuất:** Thay thế ký tự Unicode `♥` bằng file SVG `heart-logo.svg` với trái tim màu đỏ `#EF4444`, viền trắng nhẹ hoặc nằm trong khối bo tròn xanh ngọc, đảm bảo hiển thị đồng nhất trên cả Windows, Android và iOS.

---

## 7. CHI TIẾT BACKLOG TỐI THIỂU CHO CODEX (MINIMAL-FIX BACKLOG)

Dưới đây là đặc tả kỹ thuật chi tiết để Codex Sol 6.1 High tiến hành sửa lỗi mà không làm vỡ kiến trúc hiện tại:

### Task FIX-01: Giải phóng không gian camera trên UI-05 và UI-06 (Ưu tiên P0)
- **Tập tin liên quan:** `web/src/screens.ts` (dòng 174), `web/src/styles/screens.css` (dòng 325–365).
- **Hiện tượng:** Hộp cam `SafetyCallout` và các banner chiếm trọn cột phải 250 px, che camera và bóp méo vòng countdown.
- **Giải pháp tối thiểu:**
  1. Trong `screens.ts`, điều kiện hóa việc chèn `createSafetyCallout()`: Chỉ append ở `UI-01` (và màn hình dọc); ở `UI-05` và `UI-06` thay bằng thanh `<footer class="camera-footer">` chứa text footer của Figma.
  2. Trong `screens.css`, cấu trúc lại layout ngang của `.camera-screen`: Khung ngắm búp bê đặt ở giữa màn hình; checklist đặt góc trên trái; chân trang đặt cố định sát đáy.
- **Tiêu chí nghiệm thu:** Khung búp bê 330 × 150 px nằm thoáng đãng ở giữa camera; vòng countdown UI-06 đạt kích thước 220 px; không còn hộp cam che khuất.

### Task FIX-02: Khắc phục tràn viền trên màn hình nhỏ 320 × 740 px (Ưu tiên P1)
- **Tập tin liên quan:** `web/src/styles/screens.css` (dòng 1–13, dòng 61–70).
- **Hiện tượng:** Chiều cao UI-01 (765 px) và UI-04 (853 px) vượt quá chiều cao 740 px của iPhone SE.
- **Giải pháp tối thiểu:**
  1. Thêm media query `@media (max-width: 360px)`: Giảm `--space-4` từ 24 px xuống 16 px, giảm padding của thẻ 3 bước từ 18 px xuống 12 px, giảm icon thương hiệu xuống 60 × 60 px.
  2. Điều chỉnh SVG sơ đồ UI-04 có `max-height: 200px` trên màn hình thấp.
- **Tiêu chí nghiệm thu:** Toàn bộ nội dung UI-01 và UI-04 hiển thị trọn vẹn trong khung nhìn 320 × 740 px mà không xuất hiện thanh cuộn trang (`document.documentElement.scrollHeight <= innerHeight`).

### Task FIX-03: Phục hồi giao diện thẻ Đuối nước & Kịch bản tương lai UI-03 (Ưu tiên P1)
- **Tập tin liên quan:** `web/src/screens.ts` (dòng 95–104), `web/src/styles/screens.css` (dòng 161–166).
- **Hiện tượng:** Thẻ Đuối nước bị biến thành nút xám mờ; thiếu các thẻ kịch bản sắp tới.
- **Giải pháp tối thiểu:**
  1. Dựng thẻ Đuối nước đúng chuẩn Node `3:16`: Nền xanh `#0F9D8A`, chữ trắng, chip "Sẵn sàng", badge thời lượng "⏱ 4 phút".
  2. Bổ sung thẻ Co giật (chip vàng "Bản demo") và 2 thẻ mờ ("Hóc dị vật", "Chảy máu...") có chip xám "Sắp có" / "Năm 2".
- **Tiêu chí nghiệm thu:** Màn hình UI-03 có cấu trúc thẻ phong phú, phân cấp thị giác rõ ràng đúng như Figma.

### Task FIX-04: Phục hồi chip số tròn và đường gióng kích thước UI-04 (Ưu tiên P2)
- **Tập tin liên quan:** `web/src/screens.ts` (dòng 5–12, dòng 112–115), `web/src/styles/screens.css` (dòng 178–184).
- **Hiện tượng:** Danh sách 3 bước là số `<ol>` mặc định; sơ đồ thiếu mũi tên kích thước.
- **Giải pháp tối thiểu:**
  1. Thay thế `<ol>` bằng cấu trúc thẻ hàng có `<span class="step-chip">1</span>` màu nền `#E6F6F3` chữ `#0F9D8A`.
  2. Cập nhật `positionDiagram` SVG với mũi tên hai chiều `<marker>` cho đường gióng 1,5–2,5 m.
- **Tiêu chí nghiệm thu:** 3 bước chuẩn bị hiển thị nổi bật với badge xanh; sơ đồ có vạch đo kích thước kỹ thuật trực quan.

### Task FIX-05: Chuẩn hóa Asset Logo Trái Tim và Wordmark UI-01 (Ưu tiên P2)
- **Tập tin liên quan:** `web/src/screens.ts` (dòng 68–76), `web/src/styles/screens.css` (dòng 38–47).
- **Hiện tượng:** Trái tim trắng đơn điệu trên Windows; wordmark tự tách màu chữ "AI".
- **Giải pháp tối thiểu:**
  1. Thay thế ký tự Unicode text bằng icon SVG trái tim đỏ viền trắng sinh động.
  2. Đồng nhất màu sắc Wordmark "First AIde" màu chữ đen chuẩn theo quyết định của Owner.
- **Tiêu chí nghiệm thu:** Logo hiển thị đẹp mắt, sắc nét và đồng nhất màu đỏ sơ cứu trên mọi thiết bị.

---

## 8. MA TRẬN KIỂM THỬ HỒI QUY (REGRESSION TEST MATRIX)

Codex phải chạy kiểm thử hồi quy trên toàn bộ 4 cấu hình Viewport sau khi thực hiện sửa lỗi:

| Test Case ID | Màn hình | Viewport | Mục tiêu kiểm tra | Kết quả kỳ vọng |
|---|---|---|---|---|
| **REG-01** | UI-01 | 320 × 740 px (Compact) | Kiểm tra chống tràn viền | Không có thanh cuộn dọc (`scrollHeight <= 740px`). |
| **REG-02** | UI-01 | 390 × 844 px (Portrait) | Kiểm tra logo trái tim và wordmark | Trái tim hiển thị sắc thái đỏ; nút CTA có độ tương phản AA. |
| **REG-03** | UI-02 | 390 × 844 px (Portrait) | Kiểm tra thẻ lớp học & quyền | Thẻ lớp học hiển thị disabled với chip "Sắp có"; không xin quyền mic. |
| **REG-04** | UI-03 | 390 × 844 px (Portrait) | Kiểm tra thẻ bài tập và badges | Thẻ Đuối nước nền xanh ngọc nổi bật; hiển thị đủ 4 thẻ kịch bản. |
| **REG-05** | UI-04 | 320 × 740 px (Compact) | Kiểm tra sơ đồ và 3 bước | Không bị cuộn trang; 3 bước có chip số tròn xanh; sơ đồ có vạch đo. |
| **REG-06** | UI-05 | 844 × 390 px (Landscape) | Kiểm tra camera và khung búp bê | Không có hộp cam che khuất; khung búp bê 330×150 px đặt đúng giữa. |
| **REG-07** | UI-06 | 844 × 390 px (Landscape) | Kiểm tra kích thước đồng hồ countdown | Vòng tròn countdown đạt đường kính 220 px, số đếm 120 px. |
| **REG-08** | UI-06 ➜ UI-07 | 844 × 390 px (Landscape) | Kiểm tra điểm dừng Batch 1 | Hoàn thành đếm 3-2-1 phát sự kiện `first-aide:countdown-complete`. |

---

## 9. CÁC CÂU HỎI MỞ CẦN OWNER PHÊ DUYỆT (UNRESOLVED QUESTIONS)

Trước khi giao việc cho Codex thực hiện, cần Owner xác nhận **3 câu hỏi nghiệp vụ**:

1. **Phê duyệt Chiến lược Cảnh báo An toàn:**
   - *Lựa chọn A (Khuyến nghị):* Chỉ để hộp cam lớn ở UI-01; các màn hình sau dùng footer gọn nhẹ. Riêng UI-05/06 chỉ dùng footer mờ 44 px để giải phóng camera.
   - *Lựa chọn B:* Tiếp tục giữ hộp cam trên tất cả các màn hình (sẽ chấp nhận che bớt camera).
2. **Quyết định về màu Wordmark "First AIde":**
   - *Lựa chọn A:* Giữ chữ đen đồng nhất 100% như Figma node `1:14`.
   - *Lựa chọn B:* Giữ chữ "AI" màu xanh ngọc như bản web hiện tại để nhấn mạnh yếu tố công nghệ trí tuệ nhân tạo.
3. **Hiển thị thẻ "Học viên trong lớp" (UI-02):**
   - *Lựa chọn A (Khuyến nghị):* Hiển thị thẻ ở trạng thái mờ (disabled) với nhãn `Sắp có trong MVP` (đúng tinh thần Figma nhưng không phát sinh code thừa).
   - *Lựa chọn B:* Tiếp tục ẩn hoàn toàn thẻ này khỏi giao diện Vòng 1.

---

## 10. TỔNG KẾT & BƯỚC TRIỂN KHAI TIẾP THEO

Bản triển khai Batch 1 (UI-01 đến UI-06) hiện tại đã đạt được nền tảng kỹ thuật rất tốt:
- Đã có khung ứng dụng Vite + TypeScript strict mode, chạy mượt mà không lỗi console.
- Cơ chế quản lý camera `CameraController` và xử lý từ chối quyền hoạt động xuất sắc, có kiểm thử tự động Playwright bao phủ toàn diện.
- Logic đếm ngược và checklist mock kiểm thử hoạt động chính xác.

Những tồn tại hiện tại chủ yếu là **chênh lệch về độ trung thực thiết kế (Design Fidelity)** và **vấn đề chiếm dụng không gian của các thông báo an toàn lặp lại**.

Sau khi Owner duyệt báo cáo này và chốt 3 câu hỏi mở tại Mục 9, tài liệu này có thể được chuyển giao trực tiếp cho **Codex Sol 6.1 High** để thực thi danh mục 5 nhiệm vụ (`FIX-01` đến `FIX-05`) trong vòng 1 phiên làm việc duy nhất, chuẩn bị sẵn sàng mặt bằng giao diện hoàn hảo để bước vào **Batch 2 (UI-07 đến UI-11: Phiên tập CPR trực tiếp & Kết quả)**!

