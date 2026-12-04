# Kế hoạch Triển khai — `CM-NOAI: Cầm máu không dùng AI (hướng a)`

- **Ngày lập:** `2026-12-04`
- **Baseline source code:** `6f23cbb` (nhánh `feature/ai-integration-v2`, UI V2 đang Feature Freeze)
- **Đặc tả liên kết:** quyết định của Owner trong phiên 04/12. AI chấm Cầm máu không có ý nghĩa vì camera không đo được lực ép, vị trí vết thương hay khăn. Bỏ AI, giữ module thành bài tập có hướng dẫn: đồng hồ giữ ép, từng bước, người tập tự xác nhận. Không bật camera và không chấm "đạt" bằng máy.
- **Mức rủi ro:** `Cao (Full 10-step)`. Lý do: đổi phạm vi MVP và luật nghiệp vụ, đụng code đang Freeze, lệch khỏi Figma và spec.

## 0. Đã làm (04/12)

- Gỡ phần AI Cầm máu chưa commit khỏi `web/vision`:
  - xoá `bleed.js` và `test/bleed.test.mjs`;
  - trả `pose.js`, `demo.html`, `rate.js` và `README.md` về `HEAD`.
- `npm test` đạt 14/14.
- Bản sao lưu nằm ở `logs/bleed-ai-backup/` (thư mục này git bỏ qua).

## 1. Hiện trạng (Inspect)

| Chỗ | Hiện tại | Liên quan AI |
|---|---|---|
| `session/steps.js` | Cấp 1 có 3 bước `bleed-hold` (đặt khăn 5 giây, ép lòng bàn tay 5 giây, giữ 60 giây) và 2 bước `self-confirm` (Gọi 115, Đặt thêm khăn). Có Cấp 2 và Cấp 3. | `bleed-hold` chờ tín hiệu `hand_lifted` / `off_target` |
| `session/engine.js` | Đếm `bleedLiftCount` và `bleedOffTargetAccumSec`. Lỗi nguy hiểm khi lệch chỗ quá 5 giây. Tính điểm và đạt/không đạt theo số lần nhấc tay. | Có |
| `goi4/session-view.js` | Chờ `awaitingBleedSignal`. Nếu không có số đo thì ghi `holdDurationSec`, `liftCount`, `offTargetSec` = `null`. | Có |
| `goi3/b1`–`b5` | B1 chuẩn bị đạo cụ, B2 đặt máy, B3 xoay ngang, B4 căn chỉnh camera (`rawVision` giả, chỉ có camera), B5 mục tiêu. | B2–B4 phục vụ camera |
| `goi5/b7-ket-qua.js`, `a2-tien-do.js` | Đạt Cấp 1 thì mở khoá cấp sau, có chuỗi ngày tập. | Đạt hay không phụ thuộc AI |
| `goi6` (trạm), `supabase/functions/station/result-schema.ts` | Kết quả trạm cho phép `liftCount` và các trường đo khác là `null`. | **Không cần migration** |
| `web/instructor` | Hiện tên module và số liệu. | Hiện "không đo" khi `null` |
| Tài liệu | `MVP_SCOPE.md`, `BUSINESS_RULES.md`, spec UI/UX Phụ lục Cầm máu (dòng 664–698), handoff UI V2, `BACKLOG` SPEC-01, form vòng 1 | Ghi là camera chấm |

## 2. Các quyết định Owner cần chốt trước khi code

1. **Luồng chuẩn bị:** bỏ B2, B3, B4 với Cầm máu (không dùng camera), đi thẳng B1 → B5 → B6. *Đề xuất: có.*
2. **Màn B6 Cầm máu:**
   - Nền tối không có camera. Bỏ dòng "camera thật + lớp tối 74%" cho module này.
   - Giữ màn ngang 844×390 hay chuyển sang dọc 390×844? *Đề xuất: giữ ngang để dùng lại component và Figma, ít sửa nhất.*
3. **Bước giữ ép:**
   - Bước "đặt khăn" và "ép lòng bàn tay" chuyển thành `self-confirm` (người tập bấm xác nhận).
   - Bước "giữ ép" là đồng hồ tự chạy hết 60 giây / 2 phút / 3 phút ("Đã giữ 0:42 / 1:00"). Không có lỗi nguy hiểm vì không phát hiện được.
4. **Kết quả và mở khoá cấp:**
   - Xong phiên thì hỏi tự đánh giá "Bạn có nhấc tay hay mở khăn lần nào không?". Trả lời "Không" thì tính hoàn thành và mở cấp sau.
   - B7 ghi rõ "tự đánh giá, app không chấm". *Đề xuất: có.*
   - Phương án thay thế: hoàn thành là đủ, không hỏi gì.
5. **Câu chữ mới** (câu hỏi tự đánh giá, nhãn "tự đánh giá", tiêu đề B7) chưa có trong Figma/spec. Owner hoặc thiết kế phải duyệt nguyên văn. Có cần cập nhật Figma trang `71:3` trước không?
6. **Feature Freeze và phối hợp:**
   - Code `web/app` là của Vinh, và có một phiên khác đang sửa `web/app` (WIP chưa commit).
   - Ai làm phần sửa? Làm sau khi phiên kia commit?
7. **Hồ sơ vòng 1:** giữ câu "module cầm máu" (vẫn đúng). Có thêm ghi chú "không chấm bằng camera" không?

## 3. Phạm vi file dự kiến (sau khi chốt mục 2)

| Thao tác | Đường dẫn | Mục đích |
|---|---|---|
| Sửa | `web/app/js/session/steps.js` | Bỏ `bleed-hold` có tín hiệu, thay bằng `self-confirm` và kiểu bước giữ có hẹn giờ |
| Sửa | `web/app/js/session/engine.js` | Bỏ đếm nhấc tay / lệch chỗ và các lỗi nguy hiểm Cầm máu. Thêm kết quả tự đánh giá. |
| Sửa | `web/app/js/screens/goi4/session-view.js` | Cầm máu không mở camera, không chờ tín hiệu vision |
| Sửa | `web/app/js/screens/goi3/b1-dao-cu.js`, `b5-muc-tieu.js`, `core/router.js` | Bỏ qua B2–B4 với Cầm máu |
| Sửa | `web/app/js/screens/goi5/b7-ket-qua.js`, `a2-tien-do.js`, `helpers.js` | Hiện kết quả tự đánh giá |
| Sửa | `web/app/js/fixtures/*`, `gallery.js`, test `web/app/test/*` | Fixture và test theo luồng mới |
| Sửa | `web/instructor` (nếu cần) | Hiện "Tự đánh giá / không đo" cho Cầm máu |
| Giữ nguyên | `supabase/*` | Các trường đo đã cho phép `null`, không đổi API contract |
| Cấm sửa | `web/vision/*` | Đã trả về HEAD |
| Chạy | `node web/app/tools/precache.mjs` | Cập nhật precache sau khi sửa `web/app` |

## 4. Các bước

1. - [x] Owner chốt mục 2.
2. - [x] Test-first: viết test cho luồng Cầm máu không camera. Chạy và xác nhận `FAIL`.
3. - [x] Sửa client theo mục 3. Chạy `precache.mjs`.
4. - [x] Verify: chạy `npm test`, `npm run test:app`, `npm run test:instructor`. Chụp B6 và B7 Cầm máu ở đúng kích thước và ghi điểm lệch so với Figma.
5. - [x] Đồng bộ tài liệu theo mục 5.
6. - [ ] Review độc lập. Owner nghiệm thu. Checkpoint.

## 5. Doc Maintenance

- [x] `docs/specs/MVP_SCOPE.md`: Module 2 ghi "không chấm bằng camera ở Đ1".
- [x] `docs/specs/BUSINESS_RULES.md`: đạt Cầm máu là tự đánh giá.
- [x] `docs/specs/2026-11-14-ui-ux-mvp-design.md`, Phụ lục Cầm máu: bố trí, cột "Một lần đạt", lỗi nguy hiểm, cảnh báo.
- [x] `docs/handoff/ui-v2/AI_INTEGRATION_HANDOFF.md`: bỏ phần nối vision cho Cầm máu.
- [x] `docs/BACKLOG.md`: SPEC-01 bỏ phần "xác nhận bước tự xác nhận với Vision" cho Cầm máu.
- [x] `docs/CURRENT_STATE.md`
- [x] ADR mới: [ADR-0007](../adr/0007-cam-mau-khong-dung-ai-d1.md).

## 6. Cổng phê duyệt Owner

- **Trạng thái duyệt:** mục 2 `APPROVED` (04/12/2026); nghiệm thu triển khai `PENDING`
- **Ghi chú / Điều chỉnh từ Owner:** giữ B3 làm bước chỉ xoay ngang (B1 → B3 → B5 → B6, bỏ B2 và B4). Làm trên worktree `cam-mau/khong-ai`. Duyệt nguyên văn câu hỏi tự đánh giá và chữ B7.

## 7. Kết quả verify (04/12/2026, local)

- `npm test` 14/14 PASS. `npm run test:app` 265 PASS, 0 FAIL, 1 SKIPPED (test Edge live, có sẵn). `npm run test:instructor` 41 PASS, 1 SKIPPED. Precache `a840c4e27241`.
- Chụp trên preview `app-cam-mau` (cổng 8127, `?speed=4`): B6 giữ ép 844×390, B6 hộp tự đánh giá 844×390, B7 đạt 390×844. Console không lỗi.
- **Lệch so với Figma** (Figma chưa cập nhật theo quyết định này):
  - B6: nửa trái là khối tối trống (chỗ camera cũ), không có ảnh nền; Figma vẽ nền camera + lớp tối 74%.
  - B6: không có chip "Đang đo"; không còn trạng thái `B6 Cầm máu · nhấc tay` (80:384).
  - B6: hộp tự đánh giá (câu hỏi + "Không" / "Có") là màn mới, chưa có khung Figma; nút Tạm dừng ẩn.
  - B7 Cầm máu (79:274): bỏ dòng "Ép lệch chỗ", đổi dòng thành "Nhấc tay, mở khăn" (Không/Có), thêm ghi chú "Tự đánh giá, app không chấm bằng camera".
  - Bước tự xác nhận vẫn hiện chip "Bước chưa chấm" và câu "Kết quả ghi “chưa chấm”" (hành vi sẵn có của `self-confirm`).

## 8. Bổ sung: đo bằng cảm ứng màn hình (Owner duyệt 04/12/2026)

**Bối cảnh:** Owner thấy câu tự khai "Bạn có nhấc tay hay mở khăn ra lần nào không?" không kiểm chứng được, nên yêu cầu thêm theo dõi. Owner chọn đo bằng cảm ứng màn hình, không dùng camera. ADR-0007 giữ nguyên: không camera, không AI, không đụng `web/vision`.

**Cách tập:**
- Điện thoại nằm ngửa trên bàn, đóng vai "vết thương".
- Người tập phủ khăn mỏng lên màn hình rồi ép lòng bàn tay lên.
- App đọc sự kiện chạm (Pointer Events) để đo:
  - thời gian giữ ép;
  - số lần nhấc tay (không còn điểm chạm nào quá ngưỡng ân hạn).

**Luồng:**
- B1 → B5 → B6. Bỏ B3: không cần xoay ngang vì máy nằm ngửa.
- Phản hồi trong B6 bằng giọng nói, vì tay che màn hình:
  - nhấc tay thì đọc câu có sẵn "Ép lại ngay, đừng mở khăn!" (đã có file thu sẵn `nguy-hiem-ep-lai-ngay.mp3`);
  - đồng hồ chỉ chạy khi đang ép.

**Chấm:**
- **Đạt** khi đủ thời gian giữ ép mục tiêu (60 giây / 2 phút / 3 phút) và số lần nhấc tay = 0.
- **Chưa đạt** khi có nhấc tay, nhưng vẫn cho hoàn thành bài.
- **B7** hiện số đo thật: "Thời gian giữ ép", và "Nhấc tay, mở khăn" là số lần.
- **Bỏ** hộp tự đánh giá Không/Có.

**Câu chữ mới cần Owner duyệt nguyên văn:**
1. Hướng dẫn đặt máy, hiện ở B5 hoặc ở bước đầu B6: "Đặt điện thoại nằm ngửa trên bàn. Phủ khăn mỏng lên màn hình, rồi ép cả lòng bàn tay lên."
2. Ghi chú ở B7 (thay "Tự đánh giá, app không chấm bằng camera"): "Đo bằng cảm ứng màn hình, không dùng camera."
3. Nếu máy không nhận chạm sau 10 giây: "Máy chưa nhận tay bạn. Dùng khăn mỏng hơn hoặc ép trực tiếp lên màn hình."

**Rủi ro cần thử trên máy thật:**
- Màn hình cảm ứng điện dung có thể không nhận tay qua khăn dày.
- Ép mạnh lâu có thể làm trượt máy.
- Ngưỡng ân hạn khi nhấc tay cần chỉnh theo máy thật để không đếm nhầm khi người tập chỉ dịch tay.

**Phạm vi file:**
- Mới: `web/app/js/session/touch-hold.js`, bộ theo dõi chạm thuần, có test.
- Sửa: `steps.js`, `engine.js` (bước `timed-hold` nhận tín hiệu chạm), `goi4/session-view.js` (bắt Pointer Events toàn màn khi giữ ép), `practice-state-map.js`, `b7-ket-qua.js`, router/B1/B5, test.
- Không đổi `supabase/*`: `liftCount` và `holdDurationSec` đã có trong schema kết quả.

**Owner duyệt 04/12/2026:** duyệt spec và nguyên văn 3 câu chữ trên. Chế độ trạm chọn phương án (b): Đ1 chưa cho trạm chạy Cầm máu. Web giảng viên chỉ cho tạo lớp CPR. Lớp Cầm máu cũ nếu còn thì C4 chạy theo đồng hồ, không treo, `liftCount = null`. Bỏ hộp tự đánh giá Không/Có. B7 dùng lại nhãn Figma "Số lần nhấc tay".
