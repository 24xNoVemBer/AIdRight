# Báo cáo Thẩm định Trực quan Độc lập Figma V2 (Final Visual Review)

**Dự án:** First AIde (Ứng dụng luyện tập sơ cứu trên búp bê)  
**Thời gian thẩm định:** 13/11/2026  
**Vai trò:** Thẩm định viên trực quan độc lập (Independent Visual Reviewer - Gemini Flash)  
**Tài liệu tham chiếu:** `AGENTS.md`, `mobile/App.tsx`, `mobile/src/ui/`, `docs/mobile/ACCEPTANCE.md`, `docs/mobile/DESIGN_HANDOFF.md`, `docs/mobile/VISUAL_QA.md`.

---

## 1. Kết luận Thẩm định (Verdict & Boundary Statements)

- **Kết luận:** **ĐẠT (PASS) cho tập kết xuất React Native Web đã kiểm tra.**  
  Không phát hiện lỗi P0 hoặc P1 nào trong 11 ảnh kết xuất thực tế tại `docs/mobile/evidence/final-qa/` (SDK 58) cũng như tập ảnh lịch sử tại `docs/mobile/evidence/`. Các nhãn công bố mô phỏng, hướng dẫn gọi 115, trạng thái chưa đánh giá y khoa, và quy ước ghép cặp biểu tượng - văn bản hiển thị đầy đủ và rõ ràng.
- **Ranh giới nghiêm ngặt (STRICT BOUNDARY - NO DEVICE PASS):**  
  **KHÔNG XÁC NHẬN ĐẠT TRÊN THIẾT BỊ VẬT LÝ.** Thẩm định này giới hạn trong phạm vi ảnh chụp màn hình React Native Web (viewport 390×844, 320×740, 844×390). Ảnh kết xuất web không thể chứng minh:
  1. Biên an toàn phần cứng (Notch / Dynamic Island và Home Indicator) trên iOS/Android thực tế.
  2. Khả năng đọc rõ ở khoảng cách 2 mét trong điều kiện ánh sáng thực tế.
  3. Hành vi của thanh trạng thái gốc (`StatusBar`) và tương tác cảm ứng vật lý.
  4. Không đưa ra khẳng định khớp từng pixel (pixel-match) so với Figma V2; việc triển khai hiện tại mang tính chất khung mô phỏng kỹ thuật (synthetic demonstration) có chủ đích.
  5. Quá trình nghiệm thu người dùng/chủ sở hữu (Owner UAT) đang chờ thực hiện (pending) và không nằm trong phạm vi kết luận kỹ thuật này.

---

## 2. Bằng chứng Trực quan Được Kiểm tra Thực tế

### 2.1. Tập ảnh kết xuất web mới nhất (Expo SDK 58 - `docs/mobile/evidence/final-qa/`)
Đã kiểm tra trực quan đầy đủ 11 tệp PNG kết xuất thực tế cùng bản ghi kiểm thử tự động `visual-smoke.json` (11 ảnh / 14 tiêu chí PASS, 0 tràn viền ngang, 0 thành phần hệ điều hành giả lập):
1. `welcome-390x844-final.png` (Dọc 390×844): Màn hình chào đón chuẩn, có thông báo an toàn và nhãn DRAFT.
2. `welcome-320x740-final.png` (Dọc 320×740): Màn hình chào đón hiển thị vừa vặn trên chiều rộng hẹp, không tràn ngang.
3. `permission-320x740-final.png` (Dọc 320×740): Giao diện xin quyền camera kèm nút "Demo không cần camera".
4. `calibration-844x390-final.png` (Ngang 844×390): Panel căn chỉnh mô phỏng với 3 hộp kiểm tự kiểm tra.
5. `countdown-844x390-final.png` (Ngang 844×390): Đếm ngược số lớn (3) trên nền panel sáng.
6. `training-844x390-final.png` (Ngang 844×390): HUD luyện tập thời gian thực, bảng chỉ số thể hiện "Chưa đo".
7. `warning-844x390-final.png` (Ngang 844×390): Cảnh báo mô phỏng không nguy hiểm với biểu tượng ▲.
8. `fatal-844x390-final.png` (Ngang 844×390): Bề mặt đỏ sẫm báo lỗi nghiêm trọng, biểu tượng ■ và trạng thái "Đã tạm dừng".
9. `tracking-844x390-final.png` (Ngang 844×390): Trạng thái mất dấu theo dõi với biểu tượng ◆ và thông báo tạm dừng.
10. `result-390x844-final.png` (Dọc 390×844): Kết quả mô phỏng, bảo toàn lịch sử lỗi chết người, liệt kê nhật ký sự kiện.
11. `history-390x844-final.png` (Dọc 390×844): Lịch sử phiên kèm thông báo hạn chế lưu trữ tệp trên môi trường web.

*(Tập ảnh trước đó tại `docs/mobile/evidence/*-final.png` cũng đã được rà soát và ghi nhận tính nhất quán về mặt bố cục).*

### 2.2. Đối chiếu Bản thiết kế Figma V2 (File `NXHHRTDV58TV5yHlfcYan9`, Trang `15:2`)
Phân định rõ ràng giữa siêu dữ liệu và hình ảnh trích xuất trực tiếp từ Figma:
- **Siêu dữ liệu trang (`get_metadata`):** Xác nhận cây cấu trúc của 26 khung giao diện V2 (`16:2` đến `41:2`), bao gồm kích thước chuẩn (dọc 390×844, ngang 844×390) và cấu trúc phân tầng.
- **Ảnh màn hình Figma được tải và xem trực tiếp (`get_screenshot` với base64 payload):**
  - Khung `16:2` (01 Chào và an toàn): Chứa 3 thẻ hướng dẫn và nút "Tôi đã hiểu, bắt đầu".
  - Khung `23:2` (05 Căn chỉnh – chưa thấy vai): Chứa lớp phủ đồ họa hình que và khung nét đứt xanh định vị búp bê.
  - Khung `30:2` (07 Bước 5 – Ép tim, đúng nhịp): Chứa thước đo nhịp ép hình vòng cung (100–120 bpm) và bộ đếm `18 / 30`.
  - Khung `31:2` (08 Bước 5 – Cảnh báo chậm): Chứa cảnh báo "▲ Chậm quá" và thước đo nhịp ở mức 86 bpm.
  - Khung `32:2` (08b Mất khung – tạm dừng): Nền màu nâu đất với thông báo "Đưa búp bê vào khung hình".
  - Khung `33:2` (09 Lỗi chết người – nhấc búp bê): Nền đỏ thẫm với cảnh báo "ĐẶT XUỐNG!".
  - Khung `40:2` (11 Kết quả – chưa đạt): Chứa thanh tiến trình thời gian trực quan với các mốc cảnh báo/nguy hiểm.

---

## 3. Kết quả Thẩm định Chi tiết Theo Tiêu chuẩn

### 3.1. Vùng an toàn và Bố cục Màn hình Ngang (Safe Areas & Landscape Space)
- **Giả định Safe Area:** Mã nguồn `App.tsx` sử dụng `SafeAreaView` từ `react-native-safe-area-context` với cấu hình lề cạnh cụ thể. Tuy nhiên, trên ảnh kết xuất React Native Web, lề an toàn mặc định bằng 0. Dải văn bản trên cùng nằm sát mép y=0 trên web; trên thiết bị thật có tai thỏ hoặc Dynamic Island, lề trên (~44pt–59pt) sẽ dời nội dung xuống. Cần chạy thực tế trên iPhone để xác nhận không bị che khuất.
- **Không gian hiển thị ngang (844×390):**
  - Màn hình căn chỉnh (`calibration-844x390-final.png`) và đếm ngược (`countdown-844x390-final.png`): Nội dung nằm gọn trong khung hình, 3 nút kiểm tra sắp xếp linh hoạt, không bị tràn.
  - HUD luyện tập (`training`, `warning`, `fatal`, `tracking`): Theo bản ghi `visual-smoke.json`, hộp trạng thái nằm trong khoảng y = 177.8 đến 203.2 và x = 28.7 đến 514.7, hoàn toàn nằm trong khung hình 844×390. Chữ nhắc chính (42pt) và khối chỉ số bên phải (flex: 1) không bị đè lấn.
- **Khả năng cuộn (Scrollability):**
  - Màn hình luyện tập được bọc trong `<ScrollView>`; khi mở bộ điều khiển thử nghiệm thủ công (`demoControlsOpen = true`), giao diện mở rộng theo chiều dọc và cuộn được bình thường.
  - Màn hình kết quả (`result-390x844-final.png`): Danh sách nhật ký phiên kéo dài khiến các nút hành động (`Thử lại`, `Xuất kết quả`) nằm dưới nếp gấp màn hình (fold). Người dùng phải cuộn màn hình để chạm tới các nút này.

### 3.2. Độ tương phản & Khả năng Tiếp cận (Contrast & Legibility)
1. **Nút bấm chính (Chữ trắng `#FFFFFF` trên nền xanh ngọc `#0F9D8A`):**
   - Độ sáng tương đối (Relative Luminance): `#FFFFFF` = 1.0; `#0F9D8A` ≈ 0.26054 (R=15/255 → 0.004787, G=157/255 → 0.33719, B=138/255 → 0.25434).
   - Tỉ lệ tương phản chính xác: **3.38159046495:1** (khoảng **3.38:1**).
   - *Đánh giá:* Tỉ lệ 3.38:1 **dưới ngưỡng 4.5:1** của chuẩn WCAG AA cho văn bản thông thường. Do cỡ chữ 16pt bold trong môi trường React Native chưa được xác minh tương đương với chuẩn chữ lớn WCAG (14pt bold / 18.67 CSS px), báo cáo không áp dụng quy chế miễn trừ chữ lớn mà ghi nhận trung thực đây là phát hiện **P2** cần tinh chỉnh bảng màu.
2. **Nền sáng Menu / Kết quả (`#F7FAF9` với chữ mực `#14211F`):**
   - Chữ mực tối trên nền kem nhạt hiển thị rất rõ ràng, tương phản thị giác cao, dễ đọc.
3. **Màn hình tối HUD Luyện tập và Bề mặt Lỗi nghiêm trọng:**
   - Các bề mặt tối (`#0B1220`) và đỏ sẫm kết hợp chữ trắng ngà hoặc trắng tinh mang lại độ tương phản trực quan rõ rệt, phân biệt rõ các cấp độ cảnh báo. Báo cáo không suy diễn tỉ lệ số học đối với các nền có độ trong suốt (alpha channel) chưa được đo lường cụ thể trên từng lớp tổng hợp.

### 3.3. Biểu tượng và Nhãn Cảnh báo (Icon & Error Pairing)
Giao diện áp dụng nguyên tắc trợ năng đa phương thức, ghép cặp hình học đặc thù với chuỗi văn bản rõ ràng:
- **Cảnh báo (Warning):** `▲ Cảnh báo mô phỏng` (Hình tam giác đặc ▲).
- **Lỗi nghiêm trọng (Fatal):** `■ Lỗi nghiêm trọng mô phỏng · Đã tạm dừng` (Hình vuông đặc ■).
- **Mất dấu theo dõi (Tracking Lost):** `◆ Mất theo dõi · Đã tạm dừng` (Hình thoi đặc ◆).
- **Khôi phục thành công (Recovered):** `✓ Đã sửa lỗi mô phỏng · Tiếp tục` (Dấu kiểm ✓).
- **Cảnh báo an toàn (Safety):** `▲ An toàn` kèm nội dung nhắc gọi 115.

### 3.4. Minh bạch Bản quyền Y khoa, Bản nháp và Gọi Cấp cứu 115
- Dải thông điệp thường trực trên cùng: `MÔ PHỎNG · DRAFT · Chưa có nhận diện AI · Không camera` (hoặc `Chưa có nhận diện AI`).
- Thông báo an toàn bắt buộc: *"Đây là công cụ luyện tập. Không dùng trong lúc cấp cứu thật và không thay thế chứng chỉ sơ cứu. Gặp nạn nhân thật: gọi 115 ngay."*
- Trong HUD luyện tập ngang: `Chỉ luyện tập · Cấp cứu thật: gọi 115 ngay`.
- Thẻ chỉ số hiển thị rõ ràng: `Số lần: Chưa đo`, `Nhịp: Chưa đo`, `Độ sâu: Chưa đo`.
- Màn hình kết quả: `Chưa đánh giá · Không chứng nhận kỹ năng sơ cứu.`, `Điểm: Chưa đánh giá`.
- Khi có lỗi chết người diễn ra: `■ Đã có lỗi nghiêm trọng trong phiên · Lịch sử được giữ lại`. Tuyệt đối không hiển thị đạt chứng chỉ y khoa.
- Thông báo lưu trữ trên web: `Chưa lưu được vào máy. Kết quả vẫn còn trong phiên này; hãy thử xuất JSON.` hiển thị trung thực giới hạn kỹ thuật của trình duyệt web.

### 3.5. Không có Thành phần Giả lập Hệ điều hành (Absent Fake OS Chrome)
- Đối chiếu với các khung mẫu Figma `16:2`, `17:2`, `40:2` có chứa chuỗi giả lập `9:41` và `●●● 100%`:
- Ảnh kết xuất thực tế của ứng dụng hoàn toàn không chứa đồng hồ giả lập, không vẽ biểu tượng pin hay sóng viễn thông.
- Thanh trạng thái hệ thống được giao phó cho nền tảng quản lý thông qua cấu hình `<StatusBar>`.

---

## 4. Ranh giới Triển khai Kỹ thuật So với Figma V2

Bản vẽ thiết kế Figma V2 đại diện cho mục tiêu hoàn thiện khi đã có mô hình Computer Vision (CV) trực tiếp từ đối tác kỹ thuật (Han). Sự khác biệt trong bản kết xuất hiện tại là **chủ đích thiết kế kiến trúc**:
- **Căn chỉnh (Figma `23:2` vs Web `calibration`):** Figma thể hiện khung nhận diện người và búp bê theo thời gian thực; ứng dụng hiện tại triển khai 3 hộp kiểm tự kiểm tra có nhãn `DRAFT · TỰ KIỂM TRA` để phục vụ nguyên mẫu không camera.
- **HUD Luyện tập (Figma `30:2` vs Web `training`):** Figma thể hiện thước đo nhịp ép hình vòng cung và đếm số lần; ứng dụng hiện tại hiển thị giá trị `Chưa đo` và bảng điều khiển thử nghiệm nội bộ để kiểm tra máy trạng thái.
- **Kết quả (Figma `40:2` vs Web `result`):** Figma thể hiện thanh tiến trình đồ họa trực quan; ứng dụng hiện tại hiển thị nhật ký phiên văn bản ghi lại các mốc thời gian thực hiện.

---

## 5. Bảng Phân loại Vấn đề Trực quan (P0 / P1 / P2)

| Mức độ | Mã vấn đề | Tệp liên quan | Hiện tượng & Đánh giá | Khuyến nghị (Không sửa mã nguồn lúc này) |
|---|---|---|---|---|
| **P0** | *Không có* | - | Không phát hiện lỗi gây sập, chặn luồng, hoặc vi phạm nghiêm trọng cảnh báo an toàn. | - |
| **P1** | *Không có* | - | Không phát hiện lỗi vỡ layout nghiêm trọng, mất chữ cảnh báo, hoặc chữ không đọc được. | - |
| **P2** | P2-01 | `mobile/src/ui/tokens.ts`, `Primitives.tsx` | Nút chính `#0F9D8A` trên nền chữ trắng `#FFFFFF` có tỉ lệ tương phản chính xác là **3.38159046495:1** (khoảng **3.38:1**), dưới ngưỡng chuẩn 4.5:1 của WCAG AA cho chữ thông thường. Không áp dụng miễn trừ chữ lớn do 16pt bold trong React Native chưa được kiểm chứng quy đổi sang chuẩn CSS. | Cân nhắc làm sẫm màu teal thương hiệu (ví dụ: `#0B8272`) trong các đợt cập nhật thiết kế tiếp theo để đạt độ tương phản ≥ 4.5:1. |
| **P2** | P2-02 | `mobile/src/ui/TrainingScreens.tsx` | Màn hình kết quả dọc (`result-390x844-final.png`) có nhật ký phiên dài, đẩy cụm nút hành động chính (`Thử lại`, `Xuất kết quả`) xuống dưới nếp gấp màn hình, buộc phải cuộn. | Cân nhắc ghim cố định thanh nút bấm ở chân màn hình (sticky bottom action bar) trong các bản nâng cấp sau. |
| **P2** | P2-03 | `mobile/src/ui/tokens.ts` | Ứng dụng đang hiển thị phông chữ hệ thống thay vì phông chữ mục tiêu *Be Vietnam Pro* do chưa đóng gói tệp asset phông chữ trong dự án. | Bổ sung gói phông chữ *Be Vietnam Pro* khi chuẩn bị bản build native hoàn chỉnh. |
| **P2** | P2-04 | Toàn bộ ứng dụng | Chưa có dữ liệu kiểm thử thực tế trên iPhone vật lý (tai thỏ, Dynamic Island, độ đọc 2m, âm thanh loa ngoài). | Tiến hành thử nghiệm thiết bị vật lý trên iPhone/Expo Go sau khi hoàn tất di chuyển SDK. |
