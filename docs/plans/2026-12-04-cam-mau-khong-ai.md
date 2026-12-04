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
