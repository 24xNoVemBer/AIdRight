# Đọc mã từ camera đến kết quả

[Hướng dẫn giám khảo](../../REVIEWER_GUIDE.md) · [Chạy ứng dụng](../SETUP.md) · [Thử nghiệm](../TECHNICAL_VALIDATION.md)

Mốc đối chiếu `3bb3d1f`. Số dòng để tìm nhanh ở mốc gốc, ưu tiên tên hàm khi mã đã thay đổi. Phần dưới mô tả thuật toán trong ứng dụng, không phải tiêu chuẩn y khoa.

## 1. Tìm đúng điểm vào

| Vị trí | Đặt breakpoint ở đâu và quan sát gì |
|---|---|
| [index.html](../../web/app/index.html) → [pwa.js](../../web/app/js/pwa.js) → [router.js](../../web/app/js/core/router.js) | Ứng dụng học viên. Theo dõi màn hiện tại và cấu hình phiên. `dev.html` và gallery dành cho phát triển. |
| [B3](../../web/app/js/screens/goi3/vision-preloader.js) và [B4](../../web/app/js/screens/goi3/b4-can-chinh.js) dòng 33, 388–432 | Tải tài nguyên, `openPracticeCamera` lấy camera trước, không thu âm. B4 tạo model full, gắn video và chuyển handle qua store. |
| [pose.js](../../web/vision/pose.js) dòng 10–130 | `createVision` tải Tasks Vision 0.10.14 và WASM, chạy Pose Landmarker ở VIDEO, một người, thử GPU rồi CPU nếu khởi tạo thất bại. `detectForVideo` nhận khung và thời gian mili giây. |
| [Căn chỉnh](../../web/app/js/screens/goi3/alignment-logic.js) và [B5](../../web/app/js/screens/goi3/b5-muc-tieu.js) | B4 kiểm tra người, hai vai và độ sáng trung bình ≥ 42/255 trong 2 giây liên tục. Không nhận dạng đạo cụ. B5 đếm ngược CPR từ 5. |
| [B6](../../web/app/js/screens/goi4/session-view.js) dòng 717–737, 871–965 | `onVisionFrame` đưa thông điệp vào `engine.onFrame`, đồng bộ [âm thanh](../../web/app/js/session/audio.js), cập nhật giao diện. `persistAndFinish` lưu kết quả qua store rồi sang [B7](../../web/app/js/screens/goi5/b7-ket-qua.js). |

## 2. Tách mô hình khỏi thuật toán tính nhịp

```mermaid
flowchart TD
  L["Điểm vai, cổ tay, hông và gối"] --> Y["armSignal chọn trục và lấy trung bình cổ tay"]
  L --> H["handsOnChest và dollLifted"]
  Y --> M["RateMeter.push lấy mẫu lại 15 Hz"]
  H --> M
  M --> P{"Đủ thời gian, biên độ và tính chu kỳ?"}
  P -->|Có| R["Lọc, tìm đỉnh và phổ"]
  P -->|Chưa| N["Chờ hoặc không hoạt động"]
  R --> S["count, rate_bpm và zone"]
  S --> E["engine.onFrame"]
  H --> E
  N --> E
```

- **Tín hiệu đầu vào.** `armSignal` trong [pose.js](../../web/vision/pose.js) dùng hướng từ vai đến cổ tay trong 3 giây để chọn một trong bốn hướng trục ảnh. Việc này xử lý trường hợp máy xoay nhưng ảnh vẫn dọc. `msg.t` tính bằng giây. Mục tiêu xử lý 15 Hz không đảm bảo điện thoại đạt 15 FPS.
- **Đo và đếm.** [RateMeter](../../web/vision/rate.js) nội suy lên lưới 15 Hz. Khoảng trống hơn 0,5 giây xóa cửa sổ nhưng giữ số đếm. Cần ít nhất 4 giây, tỷ lệ năng lượng 1–3 Hz ≥ 0,5 và độ lệch chuẩn > 0,004. [signal.js](../../web/vision/signal.js) lọc Butterworth bậc 3 hai chiều. `rateFft` thực tế tính DFT ở các tần số trong dải với cửa sổ Hann, chọn tần số mạnh nhất nhân 60. Đếm đỉnh được lọc riêng để tránh đếm lặp, cử động ngoài tư thế và mép phải 0,5 giây.
- **Độ trễ.** Cửa sổ trượt 8 giây, lần cập nhật đầu từ 4 giây, sau đó khoảng mỗi giây. Nhịp chỉ xuất khi bộ đếm đạt ít nhất 5, lấy trung vị tối đa 5 ước lượng gần nhất. Vào chậm dưới 100, rời chậm trên 103. Vào nhanh trên 120, rời nhanh dưới 117. Các mốc khác nhau giúp giảm đổi cảnh báo qua lại. Khi `active=false`, giá trị cũ có thể còn trong bộ đo. Không kết luận chỉ từ `rate_bpm`.
- **Nhận diện lỗi.** `handsOnChest` xét dịch chuyển vai và cổ tay so với trung vị 6 giây, ngưỡng 0,4 chiều dài tay trong ít nhất 0,2 giây. `dollLifted` xét hai cổ tay trên hông, độ ổn định của hông và tư thế khi thấy gối trong ít nhất 0,4 giây. Nhấc thấp có thể bị bỏ sót. Ôm vật khác có thể tạo báo nhầm. Các trường `doll_found`, `head_tilted`, `mouth_to_mouth`, `object_in_mouth` hiện trả `null`.
- **Trạng thái và điểm.** [engine.js](../../web/app/js/session/engine.js) dòng 424–500, 630–690, 802–936. Lỗi nhấc ưu tiên hơn nhắc nhịp. Mất người trên 2 giây chuyển sang tạm dừng, trên 30 giây dừng phiên. Bài Ép đúng nhịp cấp 1 đặt đích 30 lần. Chỉ chu kỳ có phần thổi mới cho chuyển sớm khi đã ≥ 26 và chuyển từ hoạt động sang ngừng. [steps.js](../../web/app/js/session/steps.js) quy định bước tự xác nhận, thời lượng và giảm lời nhắc ở cấp 3.

`meanRateBpm` là trung bình làm tròn các mẫu nhịp hợp lệ, `inTargetPct` là tỷ lệ mẫu vùng `ok` trên số mẫu có vùng, khi đang hoạt động và tay không bị đánh dấu rời. Đây là mẫu theo khung, không phải tỷ lệ lần ép chuẩn. Cấp 1 Ép đúng nhịp xét 80%, số lần rời tay và lỗi nguy hiểm. Cấp 3 trừ điểm theo phần thiếu so với 85%, thời gian dừng quá 5 giây, lần rời tay và lỗi nguy hiểm. Xem công thức trong `buildFinalSessionResult`. Khi thiếu tỷ lệ, một số nhánh bỏ qua tiêu chí nhịp. Không coi kết quả đó là bằng chứng đạt kỹ thuật.

**Cầm máu** đi từ B1 sang B5, B6 lấy mẫu sự kiện con trỏ theo đồng hồ. [touch-hold.js](../../web/app/js/session/touch-hold.js) cho phép gián đoạn dưới 400 ms. Thời gian giữ và lần nhấc không nói lên lực hay vị trí ép. Trạm dùng [API riêng](../../web/app/js/screens/goi6/station-api.js).

## 3. Đổi tham số trực tiếp và quay lại mặc định

```sh
node web/tools/replay.mjs
node web/tools/replay.mjs --window 6
node web/tools/replay.mjs --window 8
```

Chỉ đổi `windowS` của đối tượng đo trong tiến trình Node. So sánh mẫu 03, 06, 08 và số mẫu còn đo được. Lệnh cuối dùng lại mặc định, không ghi đè file. Cửa sổ ngắn hơn không thay `minS` hay bảo đảm giảm trễ đầu cuối.

Trong trang kỹ thuật, thêm `?model=lite` vào `/vision/demo.html` để thử model khác, hoặc `?cam=back` để chọn camera sau. Bỏ tham số rồi tải lại để trở về full và camera trước. Các tùy chọn này không thay B4 của PWA. Không thay ngưỡng điểm, tần số hoặc hệ số lọc trong buổi kiểm tra.
