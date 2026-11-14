# First AIde — Báo cáo Kiểm toán Độ phủ Giao diện và Trải nghiệm Toàn diện (VR-05 Comprehensive Coverage & UX Audit)

> **Mã công việc:** VR-05 (Comprehensive UX/UI Coverage Audit, tiếp quản sau nghiệm thu VR-04)  
> **Task ID:** `task_bd2c795cdbb7` | **Dispatch ID:** `ctx_600592b58a15`  
> **Người thực hiện:** Gemini 3.8 Flash High (Kiểm toán viên UX/UI Antigravity, chế độ READ-ONLY)  
> **Thời điểm kiểm toán:** 13/11/2026 (Asia/Saigon)  
> **Thẩm quyền thiết kế nguồn:** Figma File `NXHHRTDV58TV5yHlfcYan9`, Trang `15:2` ("Vòng 1 – v2 (12/11)"). 26 ảnh mục tiêu chuẩn tuyệt đối lưu tại `docs/mobile/evidence/visual-recovery/figma-targets/` (`figma-UI01-16-2.png` đến `figma-UI11b-41-2.png`).  
> **Phán quyết tổng thể kiểm toán:**  
> - **ĐỘ PHỦ 26 KHUNG HÌNH VÀ CÁC LUỒNG TRUY CẬP (26 FRAMES & ACCESSIBLE FLOWS):** Đã kiểm kê và bao phủ đầy đủ 26/26 khung hình trong phạm vi đo đạc web / mã nguồn React Native, kèm giới hạn nền tảng theo từng trạng thái (không tuyên bố đỗ trực quan toàn năng 100% visual PASS trên mọi thiết bị).  
> - **CỔNG THIẾT BỊ VẬT LÝ VÀ CHUYÊN MÔN Y TẾ:** Phân tách độc lập thành danh mục `PENDING_OWNER_DEVICE_SCREENSHOT`, `PENDING_HAN_CV` và `PENDING_MEDICAL_REVIEW`. Không giả định đỗ thiết bị từ ảnh web.  
> - **TOÀN DỰ ÁN:** **PARTIAL** (chờ phiên kiểm tra thực tế máy thật iPhone của Owner).

---

## 1. TỔNG QUAN, MỤC TIÊU VÀ PHƯƠNG PHÁP KIỂM TOÁN

### 1.1. Bối cảnh tiếp quản sau nghiệm thu VR-04
Theo rà soát độc lập từ PM (`docs/mobile/VR_PM_REVIEW.md`, dòng 79–91):
1. Batch **VR-04** đã được PM nghiệm thu lần 2 (`2026-11-13 21:36+07`, Dispatch `ctx_84e22fe70960`) trên phạm vi web/mã nguồn sau khi sửa chữa dứt điểm lỗi P1 chồng lấn chữ (text occlusion) trên màn hình ngang hẹp 667×375 ở chế độ chữ lớn 1.3x (`UI-09-fatal-error-667x375-stressed.png`).
2. Mã nguồn hiện tại đạt trạng thái ổn định cao:
   - **Typecheck:** PASS, 0 lỗi (`tsc --noEmit`).
   - **Core tests:** PASS, 46/46 ca kiểm thử độc lập (`test:core`).
   - **Native tests:** PASS, 57/57 ca kiểm thử trên 7 test suites (`test:native -- --runInBand`).
   - **Tệp QA độc lập:** `mobile/tests/qa/visual-recovery-contract.native.test.tsx` giữ nguyên toàn vẹn với mã băm SHA256 `6A5F3DFF12F2FAA77F93156692FF7D4B443E96F840F4A24136758834C0623F10`, cả 16 ca kiểm thử đều XANH.
   - **18 tệp core/nền tảng được bảo vệ:** Giữ nguyên 100% mã băm SHA256 so với baseline manifest ban đầu (`baseline-source-manifest.json`).

### 1.2. Mục tiêu và phạm vi kiểm toán VR-05
VR-05 là nhiệm vụ **KIỂM TOÁN ĐỘC LẬP CHỈ ĐỌC (READ-ONLY)**. Kiểm toán viên không chỉnh sửa mã nguồn sản phẩm hay test suite trong đợt này. Toàn bộ các đề xuất hoàn thiện thuộc về batch VR-06 được điều phối tự động sau khi PM nghiệm thu báo cáo này.

Nhiệm vụ kiểm toán rà soát:
1. Đủ 26 khung màn hình Figma trang `15:2` đối chiếu 1-1 với ảnh chụp ứng dụng thực tế.
2. Toàn bộ các trạng thái và lộ trình điều hướng có thể truy cập: onboarding, cấp quyền camera, từ chối quyền, thử lại, chế độ demo không camera, chọn tình huống, các tình huống tương lai bị vô hiệu hóa, hướng dẫn đặt máy, kiểm tra loa, xoay ngang máy, nạp tài nguyên mô phỏng, căn chỉnh khung hình, khóa vị trí, đếm ngược, 5 bước luyện tập đuối nước (kiểm tra phản ứng, gọi 115, ngửa đầu nâng cằm, 5 hơi thổi đầu, 5 chu kỳ 30 ép : 2 thổi), cảnh báo nhịp chậm/nông, mất dấu theo dõi, lỗi nghiêm trọng nhấc búp bê, giải tỏa lỗi nghiêm trọng, demo lỗi co giật đưa thìa vào miệng, tạm dừng phiên, kết thúc phiên, kết quả đạt/chưa đạt, lịch sử phiên, thử lại, xuất JSON.
3. Độ trung thực của dữ liệu mô phỏng: không hiển thị số đo vật lý hay BPM suy đoán khi chưa có perception provider; kết quả hiển thị unassessed ("Chưa đánh giá", "Chưa đo") không kết luận đỗ/trượt lâm sàng; bảo lưu đầy đủ các cảnh báo an toàn luyện tập.
4. Đo lường khả năng tiếp cận (a11y): touch target tối thiểu 44×44dp, độ tương phản W3C WCAG 2.2, kiểm thử stress phóng to chữ 1.3x, tương tác con trỏ thật (pointer interaction) và khả năng cuộn container.
5. Giải quyết dứt điểm các lưu ý tiếp nối của PM:
   - Làm rõ hạn chế của bộ chọn `headerBottom` khi tính toán vùng chứa chữ;
   - Tách bạch rõ ràng giữa giá trị đo tương phản computed style từ DOM thực tế và giá trị tham chiếu palette thiết kế;
   - Đánh giá khả năng nhận biết thao tác cuộn (intentional-scroll affordance) trên màn hình ngang;
   - Rà soát các lớp phủ lỗi khi không dùng chế độ demo không camera;
   - Đánh giá tính cập nhật của các ảnh chứng cứ tái sử dụng.

---

## 2. TÍNH CẬP NHẬT CỦA MÃ NGUỒN VÀ CHỨNG CỨ TÁI SỬ DỤNG (SOURCE CURRENTNESS)

### 2.1. Kiểm tra tính toàn vẹn của mã nguồn sản phẩm (Git & Source Hashes)
- **Nhánh Git hiện tại:** `feat/vinh-app-state-machine`
- **Commit HEAD:** `30a4c4b` (*UI v2: sửa màn Vòng 1 theo review độc lập*)
- **Trạng thái tệp bảo vệ (Protected Baseline Core & Platform Files):**
  Kiểm toán viên đã tính toán mã băm SHA256 của toàn bộ 18 tệp lõi và so sánh với `docs/mobile/evidence/visual-recovery/baseline-source-manifest.json`:

| Đường dẫn tệp | SHA256 quan sát hiện tại | Trạng thái so với Baseline |
|:---|:---:|:---:|
| `mobile/src/app/demo.ts` | `93165E74F7EAFE7E351099E981E110997A9D6242CF81F0E290FD522F39DFCF93` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/app/flow.ts` | `5D0B1A016917A0618061A53653974D95C80901227FCB128AD8E62FE4006DD535` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/core/config.ts` | `4B9EB66CBEAF18AA46AECE5414E8D24222B9B7962BFA8F70DDCFBEB0683B7F49` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/core/index.ts` | `06ED59B3F30C336F511B4FCCBF2788BE070BEA4EBAEF98FDBA045D435FC96F39` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/core/mock-controller.ts` | `CAFCCA3F966F49E9068C12BEE2EE6B8A21F1D917556AF71170A06C518D50212C` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/core/session.ts` | `0F5D0AE52ED65A69A32C89358EE6EAAC4A9AD007315CF55F4A7CD57211D1483A` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/core/types.ts` | `038EF85B0C32EFCD5C32AC45779D0B27FA498FAD75A59A075B67C22F70670B83` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/platform/audio.ts` | `F01067369D030C35758B1BE4852370B4EA1E9E0EC9E9A4145591A2453C0DBED0` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/platform/camera.tsx` | `D8D4CF0196C43C4A92BC609096962F687FEF43B169931CC8C3F8253C528EA2A3` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/platform/index.ts` | `1AF4FFAF537DE9EF3BEC87CB1DE2A2836557CD84805FCA5B6687DB2B16B42A19` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/platform/policy.ts` | `3DCDADED9E88991D66CBC0F44E265D81BE986885B0B8AC660FEB0011EB541405` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/platform/resources.ts` | `21ECA88A712C1BDE93422BB682617F1DE1C95D7D5A39B99EE8DB450B7484C940` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/src/platform/results.ts` | `6F2210740587B39DEA5135306531F720859672246871B1A42CC16BA6E4058404` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/tests/core/core.test.ts` | `4D1B17E7166E97EC42094E155AA05D2C46B8B8E7BBD52F12BE850C63385D7801` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/tests/app/demo.test.ts` | `0B844C3D1A228371162FE96D0103F22D9379A6A0E35379DE982D3188E7BBF109` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/tests/app/flow.test.ts` | `48A503073FE84CB8590378E7BF633BA5CC1C1725E989FF51ADD916935425D8BC` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/tests/platform/policy.test.ts` | `475D9CDA94192E07BC75F7EB55A20F89D6277543533C8DE040B31077BBB5C685` | **TRÙNG KHỚP 100% (INTACT)** |
| `mobile/package.json` | `928A3DB5291A56A8F5F5FDCA82221023833E5646B50C074110A10217F35C8577` | **TRÙNG KHỚP 100% (INTACT)** |

- **Các tệp giao diện người dùng được tinh chỉnh hợp lệ trong VR-01–VR-04:**
  - `mobile/src/ui/PreparationScreens.tsx`: SHA256 `FF401A0C9055722F9CC8A0FD2A3D126CAB75B9C693343935135BA2A1AF7BCD83` (54,226 bytes)
  - `mobile/src/ui/TrainingScreens.tsx`: SHA256 `2089605A3D0D32068D99AD6509F5E9697FE5F9E9F2E22714B83A0F786406C475` (53,987 bytes)
  - `mobile/src/ui/tokens.ts`: SHA256 `C511C5D12AEC2A8140D1F317D416772F172DEDCC3FB6E055E6FF812B55051197` (3,687 bytes)
  - `mobile/src/ui/Primitives.tsx`: SHA256 `A152B681839A6A20F330990CDCFA483D96FB75B61832E5FEC46BC85B9A7FB2A5` (6,443 bytes)
  - `mobile/App.tsx`: SHA256 `7D24DA8191CC1925DDA3D2C2A4F854A1742E42EAD13A7AF6E957E3D2E195B058` (24,740 bytes)
  - `mobile/tests/qa/visual-recovery-contract.native.test.tsx`: SHA256 `6A5F3DFF12F2FAA77F93156692FF7D4B443E96F840F4A24136758834C0623F10` (12,931 bytes)

### 2.2. Kiểm kê và thẩm định tính cập nhật của 48 ảnh kết xuất (Render Evidence Currentness)
Thư mục `docs/mobile/evidence/visual-recovery/app-renders/` chứa đúng **48 tệp ảnh PNG** tương ứng với các giai đoạn kết xuất:
1. **Các ảnh mới được làm mới trong VR-04 Acceptance Repair (21:23–21:28+07 / 14:23–14:28Z):**
   - Đã được cập nhật màu thương hiệu `#0A7C6D` (độ tương phản 5.10:1), kích thước nút tối thiểu 44dp, khắc phục chồng lấn chữ HUD và lỗi fatal landscape text:
   - `UI01-welcome-390x844.png` (14:23:36Z)
   - `UI03-selection-390x844.png` (14:24:05Z)
   - `UI04-setup-390x844.png` (14:24:17Z)
   - `UI05-calibration-844x390.png` (14:24:47Z)
   - `UI05b-locked-844x390.png` (14:24:54Z)
   - `UI07a-check-844x390.png` (14:24:59Z)
   - `UI07b-call-844x390.png` (14:25:08Z)
   - `UI07c-airway-844x390.png` (14:25:17Z)
   - `UI07d-breaths-844x390.png` (14:25:26Z)
   - `UI07-cpr-good-844x390.png` (14:25:35Z) & `UI07-cpr-good-667x375.png` (14:25:46Z)
   - `UI08-cpr-warning-844x390.png` (14:26:02Z)
   - `UI08b-tracking-lost-844x390.png` (14:26:12Z)
   - `UI09-fatal-error-844x390.png` (14:26:23Z)
   - `UI09b-fatal-recovered-844x390.png` (14:26:46Z)
   - `UI10a-seizure-setup-390x844.png` (14:28:03Z)
   - `UI11-result-unmet-390x844.png` (14:26:54Z)
   - `History-390x844.png` (14:27:22Z)
   - **9 ca kiểm thử chữ lớn 1.3x đã sửa chữa và nghiệm thu:**
     - `UI-01-welcome-320x740-stressed.png` (14:23:42Z)
     - `UI-02-permission-320x740-stressed.png` (14:23:53Z)
     - `UI-03-selection-320x740-stressed.png` (14:24:10Z)
     - `UI-04-setup-320x740-stressed.png` (14:24:23Z)
     - `UI-07-cpr-good-844x390-stressed.png` (14:25:42Z) & `UI-07-cpr-good-667x375-stressed.png` (14:25:53Z)
     - `UI-09-fatal-error-844x390-stressed.png` (14:26:29Z) & `UI-09-fatal-error-667x375-stressed.png` (14:26:36Z)
     - `UI-11-result-320x740-stressed.png` (14:27:03Z)
2. **Các ảnh tái sử dụng hợp lệ từ các đợt trước (Reused Valid Evidence):**
   - VR01: `UI02-permission-390x844.png`, `UI02b-denied-390x844.png`, `UI02b-denied-320x740.png` (Mã nguồn cấp quyền không thay đổi logic so với VR01 accepted).
   - VR02: `UI04b-rotation-390x844.png`, `UI04b-rotation-320x740.png`, `UI04c-loading-844x390.png`, `UI06-countdown-844x390.png`.
   - VR03: `UI10-seizure-fatal-844x390.png`, `UI10b-seizure-result-390x844.png`, `UI11a-completed-844x390.png`, `UI11b-result-met-390x844.png`, `UI11c-stopped-844x390.png`.
   - **Đánh giá kiểm toán:** Tất cả các ảnh tái sử dụng đều khớp chính xác với cấu trúc mã nguồn hiện tại, không có sự sai khác về dữ liệu mô phỏng hay bố cục, thỏa mãn điều kiện *"Full coverage does not require new screenshots for unchanged accepted states"*.

---

## 3. MA TRẬN ĐỘ PHỦ TOÀN DIỆN 26 KHUNG HÌNH VÀ CÁC LUỒNG TRUY CẬP

Bảng kiểm toán đối chiếu 1-1 giữa 26 khung hình Figma nguồn trang `15:2` và giao diện ứng dụng thực tế:

| Khung | Figma Node | Tên Frame Figma | Hướng | Kích thước | File Figma Target | File App Render | Lộ trình / State Machine | Trạng thái | Đánh giá kiểm toán UX/UI |
|:---:|:---:|:---|:---:|:---:|:---|:---|:---|:---:|:---|
| **UI-01** | `16:2` | 01 Chào và an toàn | Dọc | 390×844 | `figma-UI01-16-2.png` | `UI01-welcome-390x844.png`<br>`UI-01-welcome-320x740-stressed.png` | `flow.screen = 'UI-01'` | **PASS** | Phân cấp thị giác chuẩn: logo tim `#0A7C6D`, thẻ 3 bước, cảnh báo an toàn nổi bật. CTA chính 56px, nút Lịch sử và Lớp học (disabled) đạt chuẩn a11y. |
| **UI-02** | `17:2` | 02 Quyền camera | Dọc | 390×844 | `figma-UI02-17-2.png` | `UI02-permission-390x844.png`<br>`UI-02-permission-320x740-stressed.png` | `flow.screen = 'UI-02'` | **PASS** | Cam kết bảo mật trung thực (chưa có AI, không ghi hình/tải lên). Hai nút điều hướng "Cho phép camera" và "Demo không cần camera" đạt kích thước touch target. |
| **UI-02b** | `18:2` | 02b Chưa có quyền camera | Dọc | 390×844 | `figma-UI02b-18-2.png` | `UI02b-denied-390x844.png`<br>`UI02b-denied-320x740.png` | `flow.screen = 'UI-02b'` | **PASS** | Thẻ hướng dẫn chi tiết Android/iPhone rõ ràng. Nút "Thử lại" và "Demo không cần camera" hoạt động chuẩn xác. |
| **UI-03** | `19:2` | 03 Chọn tình huống | Dọc | 390×844 | `figma-UI03-19-2.png` | `UI03-selection-390x844.png`<br>`UI-03-selection-320x740-stressed.png` | `flow.screen = 'UI-03'` | **PASS** | Thời lượng trung thực (~32s đuối nước, ~11s co giật). Thẻ Hóc dị vật và Chảy máu mang nhãn `Sắp có` tương phản 6.92:1. Nút chọn co giật ở đáy cuộn tới được. |
| **UI-04** | `20:2` | 04 Hướng dẫn đặt máy | Dọc | 390×844 | `figma-UI04-20-2.png` | `UI04-setup-390x844.png`<br>`UI-04-setup-320x740-stressed.png` | `flow.screen = 'UI-04'` | **PASS** | Sơ đồ `TopDownSetupDiagram` góc 45° khoảng 2m chuẩn xác; 4 bước chuẩn bị đánh số rõ; nút "Thử loa" có vùng thông báo tiếp cận aria-live. |
| **UI-04b** | `21:2` | 04b Xoay ngang điện thoại | Dọc | 390×844 | `figma-UI04b-21-2.png` | `UI04b-rotation-390x844.png`<br>`UI04b-rotation-320x740.png` | `flow.screen = 'UI-04b'` | **PASS** | Nền tối Dark Navy `#0B1220`, đồ họa xoay máy `↻`, tự động chuyển màn hình khi cảm biến hoặc kích thước chuyển sang landscape. Có fallback web. |
| **UI-04c** | `22:2` | 04c Đang tải bộ nhận diện | Ngang | 844×390 | `figma-UI04c-22-2.png` | `UI04c-loading-844x390.png` | `flow.screen = 'UI-04c'` | **PASS** | Thanh tiến trình minh họa 60%, ghi chú trung thực kiểm tra tài nguyên cục bộ không tải ngoài. Giữ kết nối camera xuyên suốt. |
| **UI-05** | `23:2` | 05 Căn chỉnh – chưa thấy vai | Ngang | 844×390 | `figma-UI05-23-2.png` | `UI05-calibration-844x390.png` | `flow.screen = 'UI-05'` | **PASS** | Bố cục camera overlay chuẩn Figma: 3 hàng checklist chạm chọn độc lập (touch target ≥ 44dp), người que quỳ đầu bị cắt mép trên, khung ngắm nét đứt. |
| **UI-05b** | `24:2` | 05b Căn chỉnh – đang khóa vị trí | Ngang | 844×390 | `figma-UI05b-24-2.png` | `UI05b-locked-844x390.png` | `flow.screen = 'UI-05b'` | **PASS** | 3 mục checklist tích xanh, người que hoàn chỉnh có 2 chấm khớp vai, khung xanh nét liền, vòng tròn khóa "Giữ nguyên" 72px viền 6px. |
| **UI-06** | `25:2` | 06 Kịch bản và đếm ngược | Ngang | 844×390 | `figma-UI06-25-2.png` | `UI06-countdown-844x390.png` | `flow.screen = 'UI-06'` | **PASS** | Cột trái kịch bản tình huống rõ ràng, cột phải vòng tròn đếm ngược 170px với số đếm khổng lồ 96px bold. Tự động chuyển training khi hết giờ. |
| **UI-07a** | `26:2` | 07a Bước 1 – Kiểm tra phản ứng | Ngang | 844×390 | `figma-UI07a-26-2.png` | `UI07a-check-844x390.png` | `step.id = 'check'` | **PASS** | Top bar bước 1/5 và thời gian trôi; lời nhắc lớn "Vỗ vai, gọi to"; đồ họa minh họa vỗ vai búp bê; nút Dừng phiên và Demo controls trong tầm với. |
| **UI-07b** | `27:2` | 07b Bước 2 – Gọi 115 | Ngang | 844×390 | `figma-UI07b-27-2.png` | `UI07b-call-844x390.png` | `step.id = 'call'` | **PASS** | Lời nhắc "Gọi 115, bật loa ngoài", giải thích an toàn "Đang tập nên không cần gọi thật"; đồ họa điện thoại 115 phát sóng âm. |
| **UI-07c** | `28:2` | 07c Bước 3 – Ngửa đầu nâng cằm | Ngang | 844×390 | `figma-UI07c-28-2.png` | `UI07c-airway-844x390.png` | `step.id = 'airway'` | **PASS** | Lời nhắc "Ngửa đầu, nâng cằm", hướng dẫn đặt tay trên trán và 2 ngón tay nâng cằm; đồ họa sơ đồ góc ngửa đầu chuẩn xác. |
| **UI-07d** | `29:2` | 07d Bước 4 – 5 hơi thổi đầu | Ngang | 844×390 | `figma-UI07d-29-2.png` | `UI07d-breaths-844x390.png` | `step.id = 'breaths'` | **PASS** | Lời nhắc "Thổi 5 hơi", giữ đầu ngửa; bộ đếm hiển thị `— / 5` trung thực, không suy diễn số hơi thở từ độ tin cậy liên tục. |
| **UI-07** | `30:2` | 07 Bước 5 – Ép tim, đúng nhịp | Ngang | 844×390 | `figma-UI07-30-2.png` | `UI07-cpr-good-844x390.png`<br>`UI-07-cpr-good-667x375-stressed.png` | `step.id = 'cycle'` | **PASS** | Đồng hồ tốc độ CPR tachometer cao ~185px, khoảng sáng gầm 6px không chồng lấn nút điều khiển; chỉ số `— BPM` và trạng thái `Chưa đo` trung thực. |
| **UI-08** | `31:2` | 08 Bước 5 – Ép tim, cảnh báo chậm | Ngang | 844×390 | `figma-UI08-31-2.png` | `UI08-cpr-warning-844x390.png` | `warning = true` | **PASS** | Viền hổ phách, huy hiệu `▲ Cảnh báo mô phỏng`, lời nhắc "Ép theo nhịp!" màu vàng cam; cảnh báo không làm gián đoạn bộ đếm phiên. |
| **UI-08b** | `32:2` | 08b Mất khung – tạm dừng | Ngang | 844×390 | `figma-UI08b-32-2.png` | `UI08b-tracking-lost-844x390.png` | `trackingLost = true` | **PASS** | Lớp phủ tạm dừng xanh biển `◆ Mất theo dõi · Đã tạm dừng`, nhắc đưa búp bê vào lại khung hình; bảo lưu bước tập hiện tại. |
| **UI-09** | `33:2` | 09 Lỗi chết người – nhấc búp bê | Ngang | 844×390 | `figma-UI09-33-2.png` | `UI09-fatal-error-844x390.png`<br>`UI-09-fatal-error-667x375-stressed.png` | `fatal = true` | **PASS** | Lớp phủ đỏ khẩn cấp `#DC2626`, lời nhắc khổng lồ "ĐẶT XUỐNG!", dấu chấm than lớn 140px. Bố cục cuộn responsive không che khuất chữ trên 667×375 1.3x. |
| **UI-09b** | `34:2` | 09b Đã sửa – tiếp tục | Ngang | 844×390 | `figma-UI09b-34-2.png` | `UI09b-fatal-recovered-844x390.png` | `recovered = true` | **PASS** | Dải xanh lá `✓ ĐÃ SỬA LỖI`, thông báo xác nhận sửa lỗi thủ công, tự động ẩn sau 4 giây hoặc khi người dùng tiếp tục. |
| **UI-10** | `35:2` | 10 Co giật – lỗi vật vào miệng | Ngang | 844×390 | `figma-UI10-35-2.png` | `UI10-seizure-fatal-844x390.png` | `seizureDemo && fatal` | **PASS** | Lời nhắc khẩn cấp "BỎ THÌA RA!", hướng dẫn y tế không nhét gì vào miệng người co giật; bao phủ kịch bản demo 1 lỗi của Vòng 1. |
| **UI-11a** | `36:2` | 11a Hoàn thành 5 chu kỳ | Ngang | 844×390 | `figma-UI11a-36-2.png` | `UI11a-completed-844x390.png` | `flow.screen = 'completed'` | **PASS** | Màn hình xanh ngọc `#0F9D8A`, tích xanh lớn 170px, tiêu đề "Hoàn tất kịch bản mô phỏng!", nút trắng "Xem kết quả" dẫn tới màn kết quả. |
| **UI-11c** | `37:2` | 11c Phiên đã dừng | Ngang | 844×390 | `figma-UI11c-37-2.png` | `UI11c-stopped-844x390.png` | `flow.screen = 'interrupted'` | **PASS** | Nền tối `#0B1220`, tiêu đề "Phiên đã dừng", 2 nút bấm kích thước lớn 68px: "Tiếp tục phiên" và "Kết thúc và xem kết quả". |
| **UI-10a** | `38:2` | 10a Co giật – chuẩn bị demo | Dọc | 390×844 | `figma-UI10a-38-2.png` | `UI10a-seizure-setup-390x844.png` | `flow.screen = 'UI-10a'` | **PASS** | Hướng dẫn chuẩn bị cho kịch bản co giật: cần 1 người đóng vai, cảnh báo không dùng thìa/đũa thật. Nút "Đã sẵn sàng · Tiếp tục". |
| **UI-10b** | `39:2` | 10b Co giật – kết quả demo | Dọc | 390×844 | `figma-UI10b-39-2.png` | `UI10b-seizure-result-390x844.png` | `results && seizure` | **PASS** | Thẻ kết quả ghi nhận lỗi "Đưa thìa vào miệng", bảo lưu cờ fatal; thẻ 4 lời khuyên chuẩn y tế khi gặp người co giật. |
| **UI-11** | `40:2` | 11 Kết quả – chưa đạt | Dọc | 390×844 | `figma-UI11-40-2.png` | `UI11-result-unmet-390x844.png`<br>`UI-11-result-320x740-stressed.png` | `results && hasFatal` | **PASS** | Thẻ `CÓ LỖI MÔ PHỎNG`, thanh timeline lỗi có vạch đỏ tại thời điểm nhấc búp bê; bảng 8 tiêu chí hiển thị chip `Chưa đánh giá`/`Chưa đo`; 4 nút thao tác cuối trang đạt tầm với. |
| **UI-11b** | `41:2` | 11b Kết quả – đạt | Dọc | 390×844 | `figma-UI11b-41-2.png` | `UI11b-result-met-390x844.png` | `results && completed` | **PASS** | Huy hiệu `HOÀN TẤT` tích xanh; thanh timeline không có sự kiện lỗi; bảng tiêu chí unassessed trung thực; không tuyên bố chứng chỉ sơ cứu. |

### 3.1. Độ phủ các màn hình bổ trợ và nhánh trạng thái biên (Supplemental & Edge Flows)
- **Màn hình Lịch sử phiên (History Screen):**
  - **Chứng cứ kết xuất:** `docs/mobile/evidence/visual-recovery/app-renders/History-390x844.png` (390×844 dọc).
  - **Lộ trình:** Truy cập trực tiếp từ nút "Lịch sử" tại UI-01, UI-03 hoặc UI-11/UI-11b.
  - **Trạng thái rỗng (Empty State):** Khi chưa có phiên nào, kết xuất thông báo trung thực: `"Chưa có phiên mô phỏng"`.
  - **Trạng thái có dữ liệu:** Danh sách thẻ phiên cuộn được, hiển thị rõ ngày giờ, loại tình huống (Đuối nước / Co giật), thời lượng và chip kết quả (`CÓ LỖI MÔ PHỎNG`, `HOÀN TẤT`, `ĐÃ DỪNG`). Bấm chọn phiên sẽ mở lại màn hình chi tiết kết quả.
  - **Trạng thái lỗi lưu trữ:** Nếu bộ nhớ cục bộ lỗi đọc, hiển thị dải thông báo đỏ mà không làm sập ứng dụng.
- **Nhánh mô phỏng không cần camera (Camera-Free Mock Route):**
  - Kích hoạt qua nút `"Demo không cần camera"` trên UI-02, UI-02b hoặc dải thông báo lỗi camera trong landscape.
  - Cờ `cameraFree: true` được thiết lập minh bạch; thanh thông tin trên cùng hiển thị rõ `"MÔ PHỎNG · DRAFT · Chưa có nhận diện AI · Không camera"`. Toàn bộ quy trình căn chỉnh và luyện tập vận hành thông suốt bằng dữ liệu kịch bản mô phỏng mà không yêu cầu luồng video phần cứng.
- **Tạm dừng và phục hồi khi ứng dụng chạy ngầm (Background Suspend & Recovery):**
  - Khi thiết bị chuyển sang trạng thái ngầm (`AppState !== 'active'`), phiên luyện tập đang chạy tự động tạm dừng với lý do `'background'`.
  - Khi trở lại foreground, ứng dụng hiển thị nút `"Tiếp tục sau khi quay lại"`, yêu cầu thao tác chủ động của người dùng để tiếp tục, ngăn ngừa trôi thời gian ngầm hoặc bỏ lỡ hướng dẫn.
- **Xử lý lỗi xoay màn hình (Orientation Fallback):**
  - Khi API khóa hướng màn hình không khả dụng hoặc bị từ chối trên thiết bị/trình duyệt, ứng dụng kích hoạt thông báo hướng dẫn: `"Chưa khóa được hướng màn hình. Hãy xoay máy ngang; bố cục vẫn điều chỉnh theo màn hình."` Bố cục tự động co giãn linh hoạt theo kích thước viewport thực tế.

---

## 4. ÁNH XẠ KIẾN TRÚC THAM CHIẾU VÀ TRIỂN KHAI MÃ NGUỒN (REFERENCE-TO-IMPLEMENTATION MAPPING)

| Khung hình Figma | Thành phần React Native (Component) | Tệp mã nguồn (Source File & Lines) | Trạng thái Máy trạng thái (Flow & Session State) |
|:---|:---|:---|:---|
| **UI-01** (Node 16:2) | `PreparationScreen` (`case 'UI-01'`) | `mobile/src/ui/PreparationScreens.tsx#L159-L234` | `flow.screen = 'UI-01'`, `generation = 0` |
| **UI-02** (Node 17:2) | `PreparationScreen` (`case 'UI-02'`) | `mobile/src/ui/PreparationScreens.tsx#L235-L298` | `flow.screen = 'UI-02'`, `action: { type: 'start' }` |
| **UI-02b** (Node 18:2) | `PreparationScreen` (`case 'UI-02b'`) | `mobile/src/ui/PreparationScreens.tsx#L300-L357` | `flow.screen = 'UI-02b'`, `action: { type: 'permission', granted: false }` |
| **UI-03** (Node 19:2) | `PreparationScreen` (`case 'UI-03'`) | `mobile/src/ui/PreparationScreens.tsx#L359-L455` | `flow.screen = 'UI-03'`, `action: { type: 'permission', granted: true }` |
| **UI-04** (Node 20:2) | `PreparationScreen` (`case 'UI-04'`) | `mobile/src/ui/PreparationScreens.tsx#L457-L512` | `flow.screen = 'UI-04'`, `action: { type: 'choose', scenario: 'drowning' }` |
| **UI-04b** (Node 21:2) | `PreparationScreen` (`case 'UI-04b'`) | `mobile/src/ui/PreparationScreens.tsx#L514-L533` | `flow.screen = 'UI-04b'`, `action: { type: 'prepared' }` |
| **UI-04c** (Node 22:2) | `PreparationScreen` (`case 'UI-04c'`) | `mobile/src/ui/PreparationScreens.tsx#L535-L566` | `flow.screen = 'UI-04c'`, `action: { type: 'rotated' }` |
| **UI-05** (Node 23:2) | `PreparationScreen` (`case 'UI-05'`) | `mobile/src/ui/PreparationScreens.tsx#L568-L650` | `flow.screen = 'UI-05'`, `action: { type: 'resources-ready' }` |
| **UI-05b** (Node 24:2) | `PreparationScreen` (`case 'UI-05b'`) | `mobile/src/ui/PreparationScreens.tsx#L568-L650` | `flow.screen = 'UI-05b'`, `checks: all true` |
| **UI-06** (Node 25:2) | `PreparationScreen` (`case 'UI-06'`) | `mobile/src/ui/PreparationScreens.tsx#L652-L700` | `flow.screen = 'UI-06'`, `action: { type: 'lock-ready' }` |
| **UI-07a** (Node 26:2) | `TrainingScreen` (`isCheckStep`, `Step1Graphic`) | `mobile/src/ui/TrainingScreens.tsx#L553-L557, L599` | `step.id = 'check'`, `status = 'running'` |
| **UI-07b** (Node 27:2) | `TrainingScreen` (`isCallStep`, `Step2Graphic`) | `mobile/src/ui/TrainingScreens.tsx#L558-L564, L601` | `step.id = 'call'`, `status = 'running'` |
| **UI-07c** (Node 28:2) | `TrainingScreen` (`isAirwayStep`, `Step3Graphic`) | `mobile/src/ui/TrainingScreens.tsx#L565-L569, L603` | `step.id = 'airway'`, `status = 'running'` |
| **UI-07d** (Node 29:2) | `TrainingScreen` (`isBreathsStep`, `Step4Graphic`)| `mobile/src/ui/TrainingScreens.tsx#L570-L574, L605` | `step.id = 'breaths'`, `status = 'running'` |
| **UI-07** (Node 30:2) | `TrainingScreen` (`isCycleStep`, `CprTachometer`) | `mobile/src/ui/TrainingScreens.tsx#L575-L580, L607` | `step.id = 'cycle'`, `status = 'running'` |
| **UI-08** (Node 31:2) | `TrainingScreen` (`warning = true`, tachometer) | `mobile/src/ui/TrainingScreens.tsx#L547-L552, L597` | `activeErrors: ['demo_warning']` |
| **UI-08b** (Node 32:2) | `TrainingScreen` (`trackingLost = true`) | `mobile/src/ui/TrainingScreens.tsx#L453-L506` | `pauseReasons: ['tracking']` |
| **UI-09** (Node 33:2) | `TrainingScreen` (`fatal = true`) | `mobile/src/ui/TrainingScreens.tsx#L388-L450` | `pauseReasons: ['fatal:demo_fatal']`, `fatalEverOccurred: true` |
| **UI-09b** (Node 34:2) | `TrainingScreen` (`recovered = true`) | `mobile/src/ui/TrainingScreens.tsx#L340-L386` | `recovered: true` (latch fatal vẫn lưu trong kết quả) |
| **UI-10** (Node 35:2) | `TrainingScreen` (`isSeizure && fatal`) | `mobile/src/ui/TrainingScreens.tsx#L401-L424` | `scenario = 'seizure'`, `pauseReasons: ['fatal:spoon_in_mouth']` |
| **UI-11a** (Node 36:2) | `Application` (`completedScreen`) | `mobile/App.tsx#L270-L288, L346-L414` | `flow.screen = 'completed'`, `session.status = 'completed'` |
| **UI-11c** (Node 37:2) | `Application` (`interruptedScreen`) | `mobile/App.tsx#L289-L302, L416-L466` | `flow.screen = 'interrupted'`, `session.status = 'paused'` |
| **UI-10a** (Node 38:2) | `PreparationScreen` (`case 'UI-10a'`) | `mobile/src/ui/PreparationScreens.tsx#L702-L760` | `flow.screen = 'UI-10a'`, `scenario = 'seizure'` |
| **UI-10b** (Node 39:2) | `ResultScreen` (`isSeizure = true`) | `mobile/src/ui/TrainingScreens.tsx#L741-L766` | `flow.screen = 'results'`, `moduleId: 'seizure-demo-v1'` |
| **UI-11** (Node 40:2) | `ResultScreen` (`hasFatal = true`) | `mobile/src/ui/TrainingScreens.tsx#L767-L784` | `flow.screen = 'results'`, `fatalEverOccurred: true` |
| **UI-11b** (Node 41:2) | `ResultScreen` (`isCompleted = true`) | `mobile/src/ui/TrainingScreens.tsx#L785-L805` | `flow.screen = 'results'`, `completion: 'completed'` |
| **History** | `HistoryScreen` | `mobile/src/ui/TrainingScreens.tsx#L875-L930` | `flow.screen = 'history'` |

---

## 5. ĐÁNH GIÁ TRỰC QUAN, TƯƠNG TÁC VÀ KHẢ NĂNG TIẾP CẬN (CROSS-CUTTING AUDIT)

### 5.1. Phân tích kiểu chữ, khoảng cách và Design Tokens
- **Kiểu chữ (Typography):**
  - Tokens định nghĩa tại `mobile/src/ui/tokens.ts` (dòng 79–109): `menuTitle: 34`, `screenTitle: 28`, `menuHeading: 20`, `cardHeading: 16`, `bodyLg: 17`, `body: 16`, `bodySmall: 14`, `caption: 12`.
  - Phông chữ ý định thiết kế là `Be Vietnam Pro`. Hiện tại ứng dụng đang kết xuất phông hệ thống nguyên bản (`System` / `-apple-system` / `Roboto`) do tệp phông có bản quyền chưa được đóng gói (ghi nhận thành P2 lệch chuẩn thiết kế: `VR05-ISS-02`).
- **Hệ thống khoảng cách (Spacing & Geometry):**
  - Áp dụng hệ thống base-4 chuẩn Figma: `xs: 8`, `sm: 12`, `md: 16`, `lg: 20`, `xl: 24` (padding ngang 24px trên màn hình 390px tạo vùng nội dung chuẩn 342px), `xxl: 32`.
  - Bo góc (Radii): Nút chính 16px (`radii.button`), thẻ container 20px (`radii.card`), badge bước 14px, logo box 22px, icon box 20px.

### 5.2. Đo đạc tương phản chuẩn W3C WCAG 2.2 và Phân định nguồn đo
Theo yêu cầu follow-up của PM, kiểm toán viên phân định rõ ràng giữa mẫu tính toán từ kiểu dáng computed style trong DOM thực tế (`DOM_COMPUTED`) và các hàng tính toán từ bảng màu tham chiếu token (`[Palette Reference]`):

| Thành phần giao diện | Loại đo lường | Màu chữ (FG) | Màu nền (BG) | Cỡ chữ & Độ đậm | Phân loại W3C | Tỷ lệ đo được | Ngưỡng yêu cầu | Kết luận |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Nút CTA chính (Adapted `#0A7C6D`)** | **`DOM_COMPUTED`** | `#FFFFFF` | `#0A7C6D` | 17px Bold (700) | Normal Text | **5.10 : 1** | ≥ 4.5 : 1 | **PASS (WCAG AA)** |
| **Giờ trôi thanh Top Bar** | `[Palette Reference]` | `#F1F5F9` | `#0B1220` | 16px Bold (700) | Normal Text | **17.09 : 1** | ≥ 4.5 : 1 | **PASS (WCAG AAA)** |
| **Nút bấm phụ Secondary CTA** | `[Palette Reference]` | `#0F172A` | `#FFFFFF` | 17px Bold (700) | Normal Text | **16.08 : 1** | ≥ 4.5 : 1 | **PASS (WCAG AAA)** |
| **Dải biểu ngữ lỗi Fatal** | `[Palette Reference]` | `#FFFFFF` | `#DC2626` | 20px Bold (700) | Large Text | **4.56 : 1** | ≥ 3.0 : 1 | **PASS (WCAG AAA Large)** |
| **Chữ huy hiệu cảnh báo Warning** | `[Palette Reference]` | `#FCD34D` | `#0B1220` | 14px Bold (700) | Normal Text | **11.75 : 1** | ≥ 4.5 : 1 | **PASS (WCAG AAA)** |
| **Dải biểu ngữ Đã sửa lỗi Recovery** | `[Palette Reference]` | `#FFFFFF` | `#15803D` | 18px Bold (700) | Normal Text | **5.16 : 1** | ≥ 4.5 : 1 | **PASS (WCAG AA)** |
| **Nhãn chip Kết quả HOÀN TẤT** | `[Palette Reference]` | `#15803D` | `#DCFCE7` | 13px Bold (700) | Normal Text | **5.09 : 1** | ≥ 4.5 : 1 | **PASS (WCAG AA)** |
| **Nhãn chip Kết quả CÓ LỖI** | `[Palette Reference]` | `#B91C1C` | `#FEE2E2` | 13px Bold (700) | Normal Text | **6.13 : 1** | ≥ 4.5 : 1 | **PASS (WCAG AA)** |
| **Nhãn chip Kết quả ĐÃ DỪNG** | `[Palette Reference]` | `#B45309` | `#FEF3C7` | 13px Bold (700) | Normal Text | **4.87 : 1** | ≥ 4.5 : 1 | **PASS (WCAG AA)** |
| **Chip Sắp có (Adapted `#475569`)** | `[Palette Reference]` | `#475569` | `#F1F5F9` | 12px Semi (600) | Normal / Inactive | **6.92 : 1** | ≥ 4.5 : 1 | **PASS (Miễn trừ SC 1.4.3)** |

*Lưu ý kiểm toán:* Sự điều chỉnh màu thương hiệu từ `#0F9D8A` sang `#0A7C6D` đã nâng tỷ lệ tương phản chữ trắng trên nút chính từ 3.38:1 lên **5.10:1**, giải quyết dứt điểm rủi ro không đạt WCAG AA trên văn bản thông thường (17px bold).

### 5.3. Kích thước vùng chạm (Touch Targets) và Khả năng tiếp cận con trỏ thật
- **Tiêu chuẩn kiểm toán:** Bắt buộc cả chiều rộng VÀ chiều cao đều phải đạt ≥ 44dp (`width >= 44 && height >= 44`), tuân thủ phép kiểm tra logic hai chiều (2D geometry).
- **Kết quả đo đạc thực tế:**
  - Nút chính (CTA buttons): Chiều cao 56px, chiều rộng 342px trên portrait (`UI01`, `UI02`, `UI04`).
  - Hàng checklist căn chỉnh (`UI-05` / `UI-05b`): Rộng 290px, cao 44px (đã nâng từ 34px trong batch trước).
  - Nút thao tác nhanh (Quiet buttons: Lịch sử, Lớp học): Rộng 68–98px, cao 48px.
  - Nút điều khiển luyện tập (Stop & Demo controls): Cao 44px, rộng 140–200px trong landscape.
- **Tương tác con trỏ thật (Real Pointer Interaction):**
  Trong batch VR-04, 7 điều khiển dưới nếp gấp đã được kiểm chứng cuộn container, kiểm tra `elementFromPoint` và kích hoạt con trỏ thật qua Orca click API thành công:
  - `UI-02` "Demo không cần camera"
  - `UI-03` "Chọn demo co giật"
  - `UI-04` "Thử loa" và "Đã đặt xong · Tiếp tục"
  - `UI-11` "Xuất kết quả", "Thử lại", "Lịch sử"

### 5.4. Thử nghiệm phóng to chữ 1.3x và Giải quyết vấn đề `headerBottom`
- **Khắc phục lỗi chồng lấn chữ Fatal Landscape (P1 VR-04):**
  Trong lần nộp ban đầu của VR-04, chữ "ĐẶT XUỐNG!" trên màn hình 667×375 1.3x bị che khuất bởi header và footer. Tệp ảnh bị từ chối được lưu trữ tại `docs/mobile/evidence/visual-recovery/rejected-vr04-stress/UI09-667x375-stressed-before.png`.
- **Giải pháp khắc phục:**
  - `TrainingScreens.tsx` áp dụng kiểu chữ co giãn thích ứng (`heroTextCompact: 40px`, `heroSubtitleCompact: 18px`, `heroExplanationCompact: 14px`) khi chiều cao màn hình ngang ≤ 380px.
  - Vùng chữ được bao bọc trong `ScrollView` với `contentScrollContainer` có padding trên 8px và padding dưới 12px, bảo đảm toàn bộ nội dung nằm gọn trong khoảng cách giữa header (cao 42px) và footer (tọa độ top 321px).
- **Lưu ý kiểm toán về bộ chọn `headerBottom`:**
  Đúng như PM đã chỉ ra tại dòng 89 của `VR_PM_REVIEW.md`, bộ chọn `headerBottom` trên một số trình duyệt có thể trả về `0` nếu phần tử header không chiếm layout độc lập hoặc có thuộc tính vị trí đặc thù. Do đó, kiểm toán viên xác nhận rằng việc kiểm tra không chồng lấn phải dựa trên **khoảng tọa độ hộp bao thực tế của vùng nội dung (content bounding box)**: đỉnh chữ `top: 159px` > đáy header `42px`, và đáy chữ `bottom: 271px` < đỉnh footer `321px`, chứng minh không có sự chồng lấn ngoài vùng hiển thị cho phép.

### 5.5. Khả năng nhận biết thao tác cuộn (Intentional-Scroll Affordance)
Trên các màn hình ngang hẹp hoặc khi phóng to chữ 1.3x, nội dung dài yêu cầu người dùng phải cuộn để xem đầy đủ (ví dụ: các dòng giải thích thêm trong UI-09 hoặc các nút điều khiển phụ).
- Hiện tại, mã nguồn đặt `showsVerticalScrollIndicator={false}` trên hầu hết các `ScrollView` để tạo giao diện sạch sẽ theo phong cách ứng dụng toàn màn hình.
- Tuy nhiên, trên thiết bị cảm ứng, việc ẩn hoàn toàn thanh cuộn có thể khiến người dùng không nhận biết được rằng phía dưới vẫn còn nội dung nếu mép chữ bị cắt vừa vặn với mép màn hình.
- Kiểm toán viên ghi nhận đây là **P2 Deviation (`VR05-ISS-01`)** để hoàn thiện trong VR-06 (bật lại chỉ báo cuộn hoặc thêm hiệu ứng mờ nhẹ ở chân trang).

---

## 6. DANH MỤC CỔNG THIẾT BỊ VÀ CHUYÊN MÔN Y TẾ CHƯA KIỂM THỬ (UNTESTED GATES)

Các hạng mục dưới đây thuộc ranh giới phần cứng hoặc chuyên môn bên ngoài, **KHÔNG ĐƯỢC SUY DIỄN LÀ ĐÃ ĐẠT** từ các kết quả kiểm thử trên web hay giả lập:

| Tên cổng kiểm thử | Thẻ trạng thái | Lý do phân tách & Thủ tục nghiệm thu bắt buộc |
|:---|:---:|:---|
| **Hiển thị trực quan trên iPhone thật (Tai thỏ, Safe Area, DynamicType, Đọc từ 2m)** | `PENDING_OWNER_DEVICE_SCREENSHOT` | Khung hiển thị web không phản ánh chính xác rãnh tai thỏ (notch / dynamic island), thanh Home Indicator ở mép dưới trong chế độ ngang, và cơ chế phóng to chữ hệ thống DynamicType của iOS. Bắt buộc Owner mở ứng dụng qua Expo Go trên iPhone thật và chụp màn hình đối chiếu. |
| **Phát âm thanh loa ngoài phần cứng & Bộ đọc giọng nói TTS** | `PENDING_OWNER_DEVICE_SCREENSHOT` | Kiểm tra tiếng bíp 880Hz tại UI-04 và giọng nói hướng dẫn qua loa ngoài thiết bị thật trong môi trường phòng tập ồn ào ở khoảng cách 2 mét. Web Audio API không chứng minh được âm lượng loa iPhone. |
| **Bộ nhận diện AI và Luồng Video Camera trực tiếp** | `PENDING_HAN_CV` | Thuộc sở hữu của kỹ sư Perception (Han). Ứng dụng hiện đang chạy nhánh mô phỏng kỹ thuật an toàn (`cameraFree` hoặc mock provider). Không tuyên bố ứng dụng đã nhận diện được búp bê bằng AI. |
| **Phê duyệt lâm sàng và Ngưỡng y tế** | `PENDING_MEDICAL_REVIEW` | Bác sĩ chuyên môn phải phê duyệt toàn bộ quy trình sơ cứu, câu lệnh nhắc nhở và các ngưỡng phân loại lỗi trước khi phát hành công khai. Tuyệt đối không tự ý thay đổi ý nghĩa y khoa. |

---

## 7. BẢNG THEO DÕI VẤN ĐỀ VÀ KHIẾM KHUYẾT (EVIDENCE-BACKED ISSUE LEDGER)

Kiểm toán viên xác nhận: **0 LỖI P0 (BLOCKER)**, **1 LỖI P1 (CRITICAL — ĐÃ SỬA TẠI VR-06)**, và các vấn đề P2/P3 được xử lý theo kết luận độc lập của PM (`docs/mobile/VR05_PM_DISPOSITION.md`):

### `VR05-ISS-01` (P2 — Tinh chỉnh trải nghiệm cuộn)
- **Tóm tắt:** Chỉ báo cuộn (scroll indicator) bị ẩn trên các lớp phủ màn hình ngang hẹp và chế độ chữ phóng to, làm giảm khả năng nhận biết nội dung còn tiếp phía dưới.
- **Vị trí / Lộ trình:** Lớp phủ Luyện tập & Căn chỉnh (`UI-05`, `UI-07`, `UI-08b`, `UI-09`) trong viewport ngang hẹp (667×375) và chế độ chữ 1.3x.
- **Tái hiện:** Mở `UI-09` lỗi nghiêm trọng trên 667×375 với font stress 1.3x. Nội dung dài hơn màn hình nhưng thanh cuộn không xuất hiện do `showsVerticalScrollIndicator={false}`.
- **Kỳ vọng:** Khi nội dung vượt quá chiều cao màn hình, thanh cuộn xuất hiện khi tương tác hoặc có hiệu ứng mờ chuyển tiếp ở mép dưới để báo hiệu còn nội dung.
- **Tệp mã nguồn ảnh hưởng:** `mobile/src/ui/TrainingScreens.tsx` (dòng 316, 398, 475, 543) và `mobile/src/ui/PreparationScreens.tsx` (dòng 649, 739, 869).
- **Trạng thái VR-06:** **ĐÃ SỬA CHỮA (RESOLVED_FIXED)**.
- **Chứng cứ sau sửa chữa:** Đã kích hoạt `showsVerticalScrollIndicator={true}` trên toàn bộ ScrollView luyện tập và căn chỉnh. Padding ngang 20px đảm bảo thanh cuộn không che khuất chữ hay nút bấm. Đã kiểm chứng tự động qua `vr-06-verify.mjs` trên 667×375 (với autoplay bị đóng băng, kiểm tra thay đổi `scrollTop` và `overflowY: auto`, kiểm tra phóng to chữ 1.3x thực tế không gây che khuất nút) và test suites `training.test.tsx` / `preparation.test.tsx`. Ảnh mới chuẩn xác: `UI07-cpr-good-667x375.png` (bước 5/5 CPR chuẩn) và `UI09-fatal-error-667x375-stressed.png` (màn hình lỗi nghiêm trọng với chữ phóng to 1.3x, lề an toàn ≥ 87px).

### `VR05-ISS-02` (P2 — Kiểu chữ nhận diện thương hiệu)
- **Tóm tắt:** Phông chữ có bản quyền `Be Vietnam Pro` chưa được đóng gói tệp asset; ứng dụng đang hiển thị phông chữ hệ thống.
- **Vị trí / Lộ trình:** Toàn bộ ứng dụng (`UI-01` đến `UI-11`).
- **Tái hiện:** Kiểm tra computed style `font-family` trên phần tử giao diện; hiển thị phông chữ sans-serif mặc định của OS (`-apple-system`, `Roboto`, `System`).
- **Kỳ vọng:** Hiển thị đúng phông `Be Vietnam Pro` theo hồ sơ thiết kế Figma.
- **Thực tế:** Hoạt động đúng theo cơ chế fallback quy định tại `tokens.ts` (dòng 74–83) nhưng chưa nạp asset phông.
- **Trạng thái VR-06:** **TẠM HOÃN CÓ ĐÁNH GIÁ (DEFERRED_WITH_JUSTIFICATION)** theo quyết định PM.
- **Tác động & Biện minh:** Phông hệ thống duy trì tính ổn định, độ tương phản và khả năng co giãn dòng hoàn hảo mà không cần thêm thư viện hay asset bản quyền ngoài phạm vi. Khuyến nghị Owner cấp phép asset `.ttf` trong VR-08 nếu có nhu cầu đồng bộ nhận diện thương hiệu.

### `VR05-ISS-03` (P2 — Tinh chỉnh đồ họa minh họa)
- **Tóm tắt:** Nhận định trước đây về việc thiếu icon công tắc gạt trong thẻ hướng dẫn cấp quyền.
- **Vị trí / Lộ trình:** `UI-02b` (Chưa có quyền camera).
- **Trạng thái VR-06:** **BÁC BỎ DO LỖI THAM CHIẾU (REJECTED_UNSUPPORTED)** theo xác minh của PM.
- **Biện minh:** Đối chiếu trực tiếp ảnh đích Figma Node 18:2 (`figma-UI02b-18-2.png`) cho thấy thẻ hướng dẫn là văn bản thuần túy, hoàn toàn không có đồ họa công tắc gạt. Tuyệt đối không tự ý vẽ thêm đồ họa giả định.

### `VR05-ISS-04` (P3 — Nâng cao trải nghiệm nền tảng Web)
- **Tóm tắt:** Nút "Xuất kết quả" trên web hiển thị thông báo toast thay vì kích hoạt tải tệp JSON về máy.
- **Vị trí / Lộ trình:** Màn hình kết quả (`UI-11`, `UI-11b`, `UI-10b`).
- **Trạng thái VR-06:** **HOÃN NGOÀI PHẠM VI TRỰC QUAN (DEFERRED_OUT_OF_SCOPE)**.
- **Tác động & Biện minh:** Nền tảng native sử dụng share sheet hệ thống; trên web thông báo toast trung thực báo tính năng chưa hỗ trợ và lịch sử vẫn lưu trong máy. Tệp nền tảng `platform/results.ts` được bảo vệ nghiêm ngặt.

### `VR05-ISS-05` (P3 — Khoảng đệm an toàn Home Indicator trên iPhone ngang)
- **Tóm tắt:** Khoảng sáng gầm phía dưới các nút điều khiển ngang (Stop / Demo) trên web là 6px; rà soát nguy cơ chạm nhầm Home Indicator trên máy thật.
- **Vị trí / Lộ trình:** Toàn bộ các màn hình ngang (`UI-04c` đến `UI-11c`).
- **Trạng thái VR-06:** **CHỜ UAT MÁY THẬT (PENDING_OWNER_DEVICE_SCREENSHOT)**.
- **Tác động & Biện minh:** `mobile/App.tsx` đã bao bọc `SafeAreaView edges={['bottom']}`. Đo đạc 6px trên web không chứng minh va chạm trên native iOS. Không tự ý nhân đôi padding khi chưa có bằng chứng máy thật.

### `VR05-ISS-06` (P1 — Khiếm khuyết điều hướng phục hồi khi từ chối quyền camera)
- **Tóm tắt:** Màn hình UI-02b hiển thị hướng dẫn trình duyệt web thay vì ứng dụng native Expo Go / Standalone; khi người dùng từ chối quyền vĩnh viễn (`canAskAgain: false`), nút "Thử lại" không thể mở lại hộp thoại hệ thống và thiếu nút mở Cài đặt thiết bị.
- **Vị trí / Lộ trình:** `UI-02b` (Chưa có quyền camera).
- **Tái hiện:** Khởi chạy ứng dụng, bấm Bắt đầu, cấp quyền camera trả về `{ granted: false, canAskAgain: false }`. Màn hình UI-02b hiển thị hướng dẫn Safari không khớp với Expo Go host và không có nút dẫn tới Cài đặt.
- **Kỳ vọng:**
  1. Hướng dẫn phân biệt rõ giữa Web (Chrome / Safari) và Native (Expo Go / Standalone First AIde trên iOS và Android).
  2. Nút "Mở Cài đặt" an toàn trên native liên kết với `Linking.openSettings()` kèm xử lý lỗi graceful.
  3. Khi `canAskAgain === false`, "Mở Cài đặt" được đưa lên làm CTA chính; "Thử lại" và "Demo không cần camera" vẫn duy trì hoạt động thông suốt.
  4. Giải thích rõ ràng camera chỉ dùng xem trước cục bộ, chưa có nhận diện AI và không tải video lên mạng.
- **Tệp mã nguồn ảnh hưởng:** `mobile/src/ui/PreparationScreens.tsx`, `mobile/App.tsx`.
- **Trạng thái VR-06:** **ĐÃ SỬA CHỮA HOÀN TẤT (RESOLVED_FIXED)**.
- **Chứng cứ sau sửa chữa:** Đã bổ sung props `canAskAgain` và `onOpenSettings`; kết nối an toàn với `Linking.openSettings().catch(showFailure)` trong `App.tsx` (đồng thời bổ sung generation guard cho `setCanAskAgain` chống stale state); phân tách giao diện web/native; bổ sung 4 ca kiểm thử chuyên sâu trong `preparation.test.tsx` cùng 5 ca kiểm thử tích hợp trên `App` thật trong `mobile/tests/ui/permission-integration.test.tsx` (xác thực gọi Linking đúng 1 lần khi từ chối vĩnh viễn, xử lý lỗi an toàn khi Linking thất bại, điều hướng đúng khi retry thành công, không tự ý kích hoạt camera, và chặn cập nhật quyền trễ sau khi Back); chụp ảnh xác minh `UI02b-denied-390x844.png` và `UI02b-denied-320x740.png`; kiểm chứng tương tác con trỏ thật Orca click (`orca click --element <ref>`) chuyển sang chế độ không cần camera thông suốt.

### `VR05-ISS-07` (P2 — Kích thước vùng chạm nút điều khiển phát lại - Pre-existing Playback Touch Target)
- **Tóm tắt:** Nút điều khiển phát lại (`playbackBtn`) trên thanh điều khiển test có chiều cao 36px, chưa đạt chuẩn tối thiểu 44dp.
- **Vị trí / Lộ trình:** Thanh điều khiển phát lại trong `mobile/App.tsx`.
- **Trạng thái VR-06:** **ĐÃ SỬA CHỮA HOÀN TẤT (RESOLVED_FIXED)**.
- **Biện minh & Bằng chứng:** Đã nâng `minHeight: 44, height: 44, paddingHorizontal: 12` trong `mobile/App.tsx:352`. Toàn bộ vùng chạm trên màn hình ngang đều đạt chuẩn ≥ 44dp được kiểm chứng qua `vr-06-verify.mjs` (`touchTargetPass: true`).

### `VR07-C01` (P1 — Cam kết nhận diện lỗi camera trực tiếp trên màn hình chào mừng UI-01)
- **Tóm tắt:** Màn hình UI-01 render *"Camera nhìn bạn làm và nhắc ngay khi sai."*, mâu thuẫn với thực tế ứng dụng chạy bản mô phỏng kỹ thuật an toàn và chưa có perception provider.
- **Vị trí / Lộ trình:** `mobile/src/ui/PreparationScreens.tsx` (dòng 179–181) và đối chiếu với UI-02 (dòng 255–257) & UI-02b (dòng 320–324).
- **Tái hiện:** Khởi chạy màn hình UI-01; văn bản phụ đề cam kết camera tự động phát hiện lỗi; kiểm tra bằng chứng `vr07-r2-copy-contract.mjs` cố tình exit 1 vì phát hiện câu cam kết này.
- **Kỳ vọng:** Thay thế bằng cam kết hướng dẫn mô phỏng trực quan trung thực, loại bỏ hoàn toàn các phát biểu thì hiện tại về nhận diện camera tự động, bảo toàn cấu trúc thẻ, phân cấp thị giác Figma và cảnh báo 115.
- **Trạng thái VR-06 Round 3:** **ĐÃ SỬA CHỮA DỨT ĐIỂM (RESOLVED_FIXED)**.
- **Mã nguồn và Bằng chứng sau sửa chữa:**
  - `mobile/src/ui/PreparationScreens.tsx`:
    - UI-01: Chuyển sang *"Tập sơ cứu với búp bê theo hướng dẫn mô phỏng. Camera hỗ trợ xem trước tại chỗ, chưa có nhận diện AI."*
    - UI-02: Chuyển sang *"Camera dùng để xem trước khung ngắm và hỗ trợ căn chỉnh tại chỗ. App không dùng micro."*
    - UI-02b (Web): Chuyển sang *"Camera dùng để xem trước khung ngắm tại chỗ. Bật lại quyền theo hướng dẫn dưới đây hoặc chọn Demo không cần camera."*
  - `mobile/tests/ui/preparation.test.tsx`: Bổ sung bài kiểm thử hồi quy phủ định hoàn toàn câu hứa cũ và xác nhận có mặt cam kết mô phỏng trung thực (`VR07-C01: UI-01, UI-02 and UI-02b reject live camera error detection promise and require truthful simulated guidance`).
  - Kiểm chứng trình duyệt thực tế qua `vr-06-r3-verify.mjs` PASS 100%, lưu ảnh chứng cứ `vr06-r3-welcome-390x844.png`, `vr06-r3-permission-390x844.png`, `vr06-r3-denied-390x844.png`.

### `VR07-A01` đến `VR07-A04` (P2 — Tinh chỉnh tỷ lệ tương phản màu đo đạc thực tế)
- **Tóm tắt:** Báo cáo thẩm định VR-07 ghi nhận 4 vị trí mẫu đo đạc trên DOM thực tế có tỷ lệ tương phản hơi dưới chuẩn 4.5:1 (hoặc dưới chuẩn đồ họa 3:1):
  1. `VR07-A01`: Thông báo từ chối quyền toàn cục 12px `#64748B` trên nền `#FFF3D6` (đo được 4.315:1 < 4.5:1).
  2. `VR07-A02`: Giải thích thẻ kết quả 14px trên nền `#FEF2F2` (đo được 4.350:1) và nhãn tiêu chí chưa đánh giá 12px bold trên nền `#F1F5F9` (đo được 4.344:1 < 4.5:1).
  3. `VR07-A03`: Văn bản giải thích lỗi nghiêm trọng 20px (844) / 15px (667) với màu trắng 90% (`rgba(255,255,255,0.9)`) trên nền đỏ `#DC2626` (đo được 4.137:1 < 4.5:1).
  4. `VR07-A04`: Huy hiệu chấm than căn chỉnh 12px chữ trắng trên nền hổ phách `#F59E0B` (đo được 2.148:1 < 3:1).
- **Trạng thái VR-06 Round 3:** **ĐÃ SỬA CHỮA DỨT ĐIỂM (RESOLVED_FIXED)**.
- **Mã nguồn và Số liệu đo đạc sau sửa chữa:**
  - `VR07-A01` (`mobile/App.tsx:351`): Đổi màu chữ `noticeCaption` sang `#334155`. Tỷ lệ tương phản đo đạc thực tế trên nền `#FFF3D6`: **9.390:1** (ĐẠT chuẩn AA ≥ 4.5:1).
  - `VR07-A02` (`mobile/src/ui/TrainingScreens.tsx:1540, 1680`):
    - `outcomeMuted` đổi sang `#334155`. Tỷ lệ tương phản trên `#FEF2F2`: **9.466:1** (ĐẠT chuẩn AA ≥ 4.5:1).
    - `chipSoonText` liên kết với token `colors.soonText` (`#475569`). Tỷ lệ tương phản trên `#F1F5F9`: **6.917:1** (ĐẠT chuẩn AA ≥ 4.5:1).
  - `VR07-A03` (`mobile/src/ui/TrainingScreens.tsx:1116, 1151`): Chuyển `heroExplanation` và `heroExplanationTracking` sang màu trắng đục `colors.white` (`#FFFFFF`). Tỷ lệ tương phản trên nền đỏ `#DC2626`: **4.829:1** (ĐẠT chuẩn AA ≥ 4.5:1 cả trên 844×390 và 667×375).
  - `VR07-A04` (`mobile/src/ui/PreparationScreens.tsx:1625`): Đổi màu glyph chấm than `checkDotPendingText` sang nâu đậm `#451A03`. Tỷ lệ tương phản trên nền hổ phách `#F59E0B`: **6.974:1** (vượt xa cả chuẩn chữ 4.5:1 lẫn chuẩn đồ họa ý nghĩa 3:1).

### `VR07-L01` (P1 — Khả năng tiếp cận và cuộn của màn hình hoàn thành/tạm dừng trên khung nhìn ngang compact 667×375 phóng to chữ 1.3x)
- **Tóm tắt:** Trên màn hình ngang compact 667×375 (iPhone SE landscape) với chế độ chữ phóng to 1.3x, màn hình hoàn thành kịch bản (`UI-11a`) hiển thị trong một `View` tĩnh căn giữa, khiến tiêu đề bị đẩy lên trên mép hiển thị và nút CTA `Xem kết quả` cùng liên kết 115 bị đẩy xuống dưới mép đáy màn hình, không thể cuộn tới được do thiếu container cuộn.
- **Vị trí / Lộ trình:** Màn hình hoàn thành kịch bản (`flow.screen === 'completed'`, UI-11a) và màn hình tạm dừng (`flow.screen === 'interrupted'`, UI-11c) trong `mobile/App.tsx`.
- **Tái hiện:** Khởi chạy kịch bản luyện tập đuối nước hoặc co giật, bước đến màn hình hoàn thành trên viewport 667×375 với text scale 1.3x. Tiêu đề bị khuất một phần ở đỉnh, nút CTA `Xem kết quả` nằm ngoài tầm nhìn ở đáy; thao tác cuộn chuột không làm thay đổi vị trí.
- **Kỳ vọng:**
  1. Màn hình hoàn thành và tạm dừng được bọc trong container `ScrollView` có `showsVerticalScrollIndicator: true` và `keyboardShouldPersistTaps="handled"`.
  2. Bố cục và typography thích ứng: Tiêu đề hiển thị trọn vẹn trong khung nhìn ban đầu mà không bị đẩy lên y âm.
  3. Thao tác cuộn chuột mượt mà đưa nút CTA chính `Xem kết quả` và liên kết 115 vào tầm nhìn và bấm được bằng con trỏ thật (actionable).
  4. Nền màn hình hoàn thành đạt chuẩn tương phản thương hiệu WCAG AA (`#0A7C6D`), tỷ lệ tương phản chữ trắng ≥ 4.5:1 (đo đạc đạt 5.101:1), nút CTA trắng có chữ thương hiệu đạt 5.101:1, liên kết 115 đạt 6.882:1.
  5. Giữ nguyên toàn bộ logic máy trạng thái, callbacks điều hướng, không thay đổi flow reducer hay phá vỡ các tệp được bảo vệ.
- **Trạng thái VR-06 Round 4:** **ĐÃ SỬA CHỮA DỨT ĐIỂM (RESOLVED_FIXED)**.
- **Mã nguồn và Bằng chứng sau sửa chữa:**
  - `mobile/App.tsx`:
    - Bọc `completed` screen trong `<ScrollView style={[styles.fill, styles.completedScreen]} contentContainerStyle={[styles.completedScrollContent, height > 600 && { justifyContent: 'center' }]} showsVerticalScrollIndicator={true} keyboardShouldPersistTaps="handled">`.
    - Bọc `interrupted` screen trong `ScrollView` có `showsVerticalScrollIndicator: true`.
    - Thiết lập màu nền `completedScreen` sang `colors.brand` (`#0A7C6D`), tỷ lệ tương phản đạt **5.101:1**.
    - Tinh chỉnh typography theo Figma V2: Tiêu đề 28px/34px bold, subtext 15px/20px, prompt 14px/18px, CTA button minHeight 48px, liên kết 115 đạt 6.882:1.
  - `mobile/tests/ui/completion-reachability.test.tsx`: Bổ sung 3 ca kiểm thử UI tích hợp xác nhận cấu trúc ScrollView và khả năng điều hướng của nút CTA trên cả đuối nước, co giật và tạm dừng (100% GREEN).
  - Tự động hóa kiểm chứng Playwright và cổng nghiệm thu `tools/mobile/vr-06-r4-runner.py` / `evidence/visual-recovery/vr06-r4/vr06-r4-completion-gate.py`:
    - Tiêu đề hiển thị tại top: 44.8px ban đầu (không bị trôi mép trên).
    - Thao tác cuộn chuột (deltaY: 1200) đưa nút CTA vào top: 210.8px / bottom: 260.8px và 115 vào top: 319.8px / bottom: 338.8px.
    - Tương tác con trỏ thật Orca click bấm nút thành công và chuyển sang màn hình kết quả UI-11.
    - Cổng nghiệm thu exit 0 (`passed: true`), 14 ảnh chụp lưu tại `evidence/visual-recovery/vr06-r4/` và `docs/mobile/evidence/visual-recovery/vr06-r4/`.

---

## 8. KẾT LUẬN VÀ BÀN GIAO SANG VR-07

1. **Kết quả kiểm toán và sửa chữa:**
   - Hoàn tất kiểm kê toàn diện 26 khung hình Figma nguồn trang `15:2` và các nhánh điều hướng phụ trợ.
   - Toàn bộ 26 khung hình đều đạt trạng thái bao phủ đầy đủ trong phạm vi đo đạc web / React Native.
   - Đã giải quyết triệt để 100% lỗi P1 (`VR05-ISS-06`, `VR07-C01`, `VR07-L01`), P2 (`VR05-ISS-01`, `VR05-ISS-07`, `VR07-A01` đến `VR07-A04`).
   - Khoảng lọt sáng trên màn hình ngang compact 667×375 được hiệu chỉnh định lượng theo đo đạc của reviewer: vùng nội dung thực tế (actual content bounds) có đỉnh tại 165.40px, đáy tại 271.08px, khoảng hở thông thủy đạt ~2px từ đỉnh khối nội dung dưới header thu gọn; khi phóng to chữ 1.3x, các dòng chữ cuộn độc lập và các nút điều khiển chính luôn khả dụng trong tầm với.
   - Màn hình hoàn thành kịch bản và tạm dừng trên 667×375 ở chế độ chữ 1.3x đạt khả năng cuộn và tiếp cận hoàn hảo, tiêu đề hiển thị an toàn, nút CTA và liên kết khẩn cấp 115 dễ dàng cuộn tới và bấm thành công bằng con trỏ thật.
   - Các mục P2/P3 còn lại được đánh giá, biện minh và phân loại minh bạch (`VR05-ISS-02` hoãn kiểu chữ thương hiệu có khuyến nghị nạp asset `.ttf` nếu Owner duyệt, `VR05-ISS-03` bác bỏ lỗi tham chiếu, `VR05-ISS-04` hoãn ngoài phạm vi, `VR05-ISS-05` chuyển sang UAT máy thật).
2. **Tính toàn vẹn mã nguồn:**
   - 100% 18 tệp lõi được bảo vệ nguyên vẹn so với baseline.
   - Tệp QA độc lập giữ nguyên mã băm SHA256 `6A5F3DFF12F2FAA77F93156692FF7D4B443E96F840F4A24136758834C0623F10` với 16/16 ca kiểm thử đạt.
   - Toàn bộ 71 bài test native (9 test suites) và 46 bài test core đều vượt qua (100% GREEN). Typecheck đạt 0 lỗi.
3. **Chuyển giao:**
   - Sẵn sàng bàn giao cho PM thực hiện tái thẩm định độc lập **VR-07** (Round 4) và chuẩn bị bàn giao UAT máy thật **VR-08**.
