# Báo Cáo Kiểm Tra — Gói 4: Bộ Máy Phiên Tập & Màn Phiên Tập B6 (`ui/session-hud-b6`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/session-hud-b6` · Phạm vi: `docs/agent-tasks/09-goi-4-b6.md`.

---

## 1. Bảng đối chiếu 15 trạng thái màn hình (`id × state`) với Figma & Bản Hi-Fi Chốt

Toàn bộ 15 ảnh chụp trong `web/app/docs/goi4/` đều xuất qua `node web/app/tools/shoot.mjs goi4` ở đúng kích thước ngang `844×390` (`deviceScaleFactor = 1`), dùng nền kiểm thử phòng sáng trung tính `camera-room-neutral.svg` + lớp phủ tối bắt buộc `74%` (`rgba(11, 16, 21, 0.74)`).

| # | Mã màn (`id`) | Trạng thái (`?state=`) | Node Figma | Tệp ảnh chụp (`844×390`) | Lời nhắc / Mệnh lệnh duy nhất trên màn | Dải đáy / Nút hành động | Đối chiếu & Điểm lệch có chủ đích so với Figma low-fi / Hi-Fi |
|---:|---|---|:---:|---|---|---|---|
| 1 | `b6-cpr` | `dang-do` | `80:187` | `b6-cpr-dang-do.png` | `Bắt đầu ép` | Không dải đáy · Tiến độ `Chu kỳ 1 trên 5` | Vòng nhịp `164px` hiện `…` + `lần/phút`; ẩn chữ trên viền tiến độ `6px` theo `AGENTS.md`. |
| 2 | `b6-cpr` | `dung-nhip` | `80:212` | `b6-cpr-dung-nhip.png` | `Tốt, giữ nhịp` *(kèm `✓`)* | Không dải đáy · Tiến độ `Chu kỳ 2 trên 5` | Khớp 100% `design/hifi/final/screens/b6-dung-nhip.png` (số `112` `.tnum`, đĩa đệm tối `68%`). |
| 3 | `b6-cpr` | `cham` | `80:237` | `b6-cpr-cham.png` | `Ép nhanh hơn` | Dải hổ phách `NHỊP CHẬM` | Vành vàng `#F59E0B`, số `92`, ẩn biểu tượng `✓`/`‖` khi cảnh báo, vạch ngăn `2px` trên viền tiến độ. |
| 4 | `b6-cpr` | `nhanh` | `75:27` | `b6-cpr-nhanh.png` | `Ép chậm hơn` | Dải hổ phách `NHANH` | Theo quyết định chốt của Han (18/11): vòng nhịp `131` (`75:27`), lời nhắc `"Ép chậm hơn"`, dải `"NHANH"`. |
| 5 | `b6-cpr` | `tay-roi-nguc` | `80:262` | `b6-cpr-tay-roi-nguc.png` | `Giữ tay trên ngực` | Dải hổ phách `TAY RỜI NGỰC` | Khớp 100% `design/hifi/final/screens/b6-tay-roi-nguc.png` (`CLS = 0.0px` so với `dung-nhip`). |
| 6 | `b6-cpr` | `buoc-tu-xac-nhan` | `80:276` | `b6-cpr-buoc-tu-xac-nhan.png` | `Ngửa đầu, nâng cằm` | Không dải đáy · Tiến độ `Bước 3 trên 5` | Giữ nguyên văn câu phụ `20px`: `Sang bước sau trong 7 giây. Kết quả ghi “chưa chấm”.` (bọc `.tnum` riêng cho số `7`). |
| 7 | `b6-cpr` | `thoi-hoi` | `80:296` | `b6-cpr-thoi-hoi.png` | `Thổi 2 hơi` | Không dải đáy · Tiến độ `Chu kỳ 2 trên 5` | Thanh trên đổi sang `CPR · Cấp 2 · Thổi hơi`, câu phụ `Tiếng bíp tạm dừng khi thổi`, không đếm hơi thổi. |
| 8 | `b6-cpr` | `loi-nguy-hiem` | `80:311` | `b6-cpr-loi-nguy-hiem.png` | `Đặt nạn nhân nằm xuống!` | Phủ đỏ toàn màn `Session/DangerOverlay` | Khớp 100% `design/hifi/final/screens/b6-loi-nguy-hiem.png`; thanh trên giữ nguyên nền đỏ sẫm `session-topbar--danger` kèm viền tiến độ đáy. |
| 9 | `b6-cpr` | `da-sua` | `80:319` | `b6-cpr-da-sua.png` | `Tốt. Tiếp tục ép tim` *(kèm `✓`)* | Không dải đáy · Tiến độ `Chu kỳ 2 trên 5` | Chỉ xuất hiện `1,5 giây` ngay sau lỗi nguy hiểm; kèm câu phụ nguyên văn `Lỗi vẫn được ghi vào kết quả`. |
| 10 | `b6-cpr` | `mat-khung` | `80:333` | `b6-cpr-mat-khung.png` | `Tôi không thấy bạn` *(kèm `‖`)* | Không dải đáy · Tiến độ `Chu kỳ 2 trên 5` | Đồng hồ thanh trên chuyển sang `Tạm dừng 0:04` (`.tnum`), câu phụ nguyên văn Figma `80:333`. |
| 11 | `b6-cpr` | `da-dung` | `80:347` | `b6-cpr-da-dung.png` | `Phiên đã dừng` *(kèm `‖`)* | 2 nút `56px`: `Tập tiếp` · `Thoát` | Thanh trên hiện `Đã dừng`, câu phụ `Không thấy người quá 30 giây`, giữ viền tiến độ `6px` ở đáy. |
| 12 | `b6-cam-mau` | `dang-giu` | `80:370` | `b6-cam-mau-dang-giu.png` | `Giữ chặt, đừng mở khăn` *(kèm `✓`)* | Không dải đáy · Tiến độ `Bước 3 trên 3` | Dùng `Session/HoldTimer` (`0:42` / `/ 1:00 giữ ép`); lược dòng phụ `"Còn 18 giây"` theo mẫu Gói 0 (`gallery-session-hud.png`) để giữ đúng 1 lời nhắc cạnh vòng đếm. |
| 13 | `b6-cam-mau` | `nhac-tay` | `80:384` | `b6-cam-mau-nhac-tay.png` | `Ép lại ngay, đừng mở khăn!` | Phủ đỏ toàn màn `Session/DangerOverlay` | Bắt buộc là lỗi nguy hiểm phủ đỏ theo `05b-sua-goi-0.md` & Figma `80:384` (`Máu chưa cầm thì chưa được buông tay`), tuyệt đối không dùng dải hổ phách. |
| 14 | `b6x` | `gian-doan` | `80:392` | `b6x-gian-doan.png` | `Phiên bị gián đoạn` *(kèm `‖`)* | 2 nút `56px`: `Tập lại từ đầu` · `Thoát` | Giữ đúng bố cục màn ngang `844×390` của Figma `80:392` (thanh trên `Gián đoạn`, câu phụ `Có cuộc gọi đến. Lần tập này không tính là chưa đạt.`). |
| 15 | `b6x` | `may-nong` | `80:411` | `b6x-may-nong.png` | `Tạm dừng một chút` | Dải hổ phách `MÁY ĐANG NÓNG` | Khớp quy tắc cảnh báo `AGENTS.md` và Figma `80:411`: dải đáy ghi tên lỗi `MÁY ĐANG NÓNG`, giữa màn ghi cách sửa, không có biểu tượng `✓`/`‖` và không qua `"đã sửa"` khi hết nóng. |

> **Lưu ý nền camera:** Toàn bộ ảnh mẫu có mặt người thật trong Figma low-fi đều bị loại bỏ. Khi mở phiên thật không có `?fake=` hay `?state=`, màn tự nhận luồng `<video>` camera trước lật gương (`scaleX(-1)`) truyền từ B5 qua `store.getActiveVision()` (không mở camera lần hai) và phủ lớp tối đúng `74%`.

---

## 2. Bộ máy phiên tập (`web/app/js/session/`) & Các kịch bản thời gian thực (`?fake=`)

1. **Kiến trúc không DOM (`steps.js`, `fps-monitor.js`, `engine.js`, `fake-vision.js`, `audio.js`):**
   - Chạy độc lập trong Node (`document === undefined`), nhận tin nhắn ~15 Hz theo đúng hợp đồng JSON của `web/vision/README.md`.
   - **Bảo mật dữ liệu đưa ra màn:** Mọi biến đếm lần ép (`cycleCompressionCount`, `prevRawCount`) đóng kín trong closure nội bộ; đối tượng trạng thái trả ra màn không có bất kỳ khoá hay chuỗi nào chứa số lần ép hoặc số hơi thổi.
   - **Viền tiến độ 5 đoạn:** Bước 1–4 chia theo bước (`Bước k trên 5`); bước ép tim chia theo 5 chu kỳ và **chỉ nhảy thêm 1 đoạn `"done"` ngay khi kết thúc trọn vẹn một chu kỳ (sau pha thổi hơi)**.
   - **Luật cảnh báo vs lỗi nguy hiểm:** Cảnh báo (`slow`, `fast`, `hands_off`, `thermal`) ẩn dải hổ phách ngay khi tín hiệu về chuẩn, không bao giờ đi qua `"đã sửa"`. Lỗi nguy hiểm (`doll_lifted`, `long_pause` > 10s, `skipped_compressions` > 10s, `hand_lifted_early`, `off_target` > 5s) phủ đỏ dừng đồng hồ bước, chờ sửa liên tục `1,0 giây` rồi hiện `"đã sửa"` đúng `1,5 giây`, và kết quả cuối phiên luôn là `"fail"` dù đã sửa.
   - **Âm thanh (`audio.js`):** Bíp giữ nhịp `110 lần/phút` (`545ms`) bằng WebAudio `880 Hz` (tự giảm âm lượng còn `25%` khi đang đọc lời nhắc, dừng ngay khi thổi hơi / tạm dừng / lỗi nguy hiểm / cầm máu); đọc lời nhắc bằng `speechSynthesis` ưu tiên giọng `vi-VN` đúng nguyên văn chữ trên màn (cảnh báo nhịp chờ lệch liên tục `3 giây`, lặp lại cách nhau tối thiểu `10 giây`), đồng thời báo `audioPlaying` để HUD chuyển `aria-live="off"` tránh đọc đè.
2. **Đường dẫn chạy thử thời gian thực trên trình duyệt:**
   - `#/b6-cpr?fake=dung-nhip` (5 chu kỳ đúng nhịp `112 lần/phút` → lưu `SessionResult` Đạt → tự chuyển sang `#/b7-tom-tat?state=dat`)
   - `#/b6-cpr?fake=cham` · `#/b6-cpr?fake=nhanh` · `#/b6-cpr?fake=tay-roi-nguc` · `#/b6-cpr?fake=may-nong`
   - `#/b6-cpr?fake=nhac-nan-nhan` · `#/b6-cpr?fake=bo-qua-ep-tim` · `#/b6-cpr?fake=dung-ep-lau`
   - `#/b6-cpr?fake=mat-khung` · `#/b6-cpr?fake=da-dung` · `#/b6-cpr?fake=gian-doan` · `#/b6-cpr?fake=quy-trinh`
   - `#/b6-cam-mau?fake=dang-giu` · `#/b6-cam-mau?fake=nhac-tay`

---

## 3. Chữ chưa có nguồn Figma trực tiếp (dùng chuỗi có thật gần nhất)

1. **Nhịp ép nhanh (`b6-cpr?state=nhanh`):** Dùng **`"Ép chậm hơn"`** + dải **`"NHANH"`** — Nguồn: quyết định chốt của Han ngày `18/11/2026` (đã ghi nhận tại `05b-sua-goi-0.md` và `09-goi-4-b6.md`).
2. **Lời nhắc ở bước 4 Đuối nước (`5-hoi-thoi-dau`) khi chạy quy trình động:** Dùng **`"Thổi 5 hơi"`** (rút trực tiếp từ vế đầu trong thẻ kỹ năng Figma `151:753`: *"Thổi 5 hơi, mỗi hơi khoảng 1 giây"*, đối xứng với `"Thổi 2 hơi"` ở `80:296` và tránh cụm danh từ đếm `"hơi thổi"` trên HUD B6; nhãn bước trong `SessionResult` gửi sang B7 vẫn giữ nguyên văn `"5 hơi thổi đầu"` theo `79:163`).
3. **Mệnh lệnh phủ đỏ cho 2 lỗi nguy hiểm bổ sung từ Phụ lục Spec (`long_pause` & `skipped_compressions` — chưa có khung vẽ riêng trên Figma):**
   - Dừng ép quá 10 giây (`long_pause`): ghép từ chuỗi có sẵn `"Bắt đầu ép"` (Figma `80:187`) + lý do `"Dừng ép quá 10 giây ngoài lúc thổi"` (nguyên văn Spec Phụ lục mục CPR) + chú thích `"Phiên tạm dừng cho đến khi sửa xong"` (Figma `80:311`).
   - Bỏ qua ép tim (`skipped_compressions`): ghép từ `"Bắt đầu ép"` (`80:187`) + `"Bé cần được ép tim ngay"` (`80:311`) + `"Phiên tạm dừng cho đến khi sửa xong"` (`80:311`).
4. **Lời nhắc trung tính ở Cấp 3 (tình huống không có lời nhắc hướng dẫn):** Dùng **`"Thực hiện theo tình huống"`** (không đọc giọng nói, chỉ dừng khi gặp lỗi nguy hiểm theo Spec mục B6).

---

## 4. Đề xuất cho Gói 0

- **Không có thay đổi chặn:** Toàn bộ tệp của Gói 0 (`tokens.css`, `components.css`, `js/components/*`) và Gói 0b (`js/core/*`, `manifest.js`) được giữ nguyên 100%, không sửa bất kỳ dòng nào.
- **Đề xuất nhỏ cho vòng gộp nhánh (không bắt buộc):** `createSessionHud()` hiện tự hạ `status: "resolved"` về `"ok"` nếu lần `render` liền trước không phải `"danger"`. Khi mở thẳng mẫu tĩnh `#/b6-cpr?state=da-sua` hoặc khi đồng hồ giây nhảy giữa khoảng `1,5 giây` của trạng thái `"đã sửa"`, Gói 4 đang mồi nhẹ qua trạng thái `"danger"` trong `session-view.js` để giữ nguyên `data-status="resolved"`. Ở vòng gộp có thể cho `createSessionHud` giữ `hadDangerBeforeResolve = true` suốt chuỗi liên tiếp `status === "resolved"`.

---

## 5. Kết quả Kiểm tra Tự động, Vùng chạm & `impeccable detect`

- **Kiểm thử tự động:**
  - `cd web && npm test`: **14/14 đạt** (`web/vision`).
  - `cd web && npm run test:app`: **23/23 đạt** (Gói 0 + Gói 0b + kiểm thử bộ máy phiên tập Gói 4 không DOM, đủ kịch bản giả, dữ liệu thật `web/vision/test/*.json`, WebAudio 110 bpm, `speechSynthesis` `vi-VN`, và toàn bộ 15 trạng thái màn hình Gói 4).
- **Chụp ảnh màn hình (`node web/app/tools/shoot.mjs goi4`):** **15/15 ảnh đúng `844×390`, `0` lỗi console.**
- **Kiểm chứng vùng chạm & chạy thời gian thực trên Chrome Headless (`CDP`):**
  - Toàn bộ nút đạt `≥ 44×44px`: nút `Tạm dừng` `44×44px`, nút `Tập tiếp` `118×56px`, nút `Tập lại từ đầu` `160×56px`, nút `Thoát` `98×56px`.
  - Mở trực tiếp 7 tuyến `#/b6-cpr?fake=dung-nhip|cham|nhanh|tay-roi-nguc|nhac-nan-nhan|mat-khung|gian-doan` chạy mượt thời gian thực qua đúng chuỗi trạng thái, **`0` lỗi console / `0` lỗi runtime**.
- **Kết quả `impeccable detect` (tĩnh + kết xuất trình duyệt `844×390`):**

```text
> impeccable.cmd detect --json web/app/css/screens/goi4.css web/app/js/screens/goi4 web/app/js/session web/app/js/fixtures/goi4.js
[]  (EXIT: 0 — 0 errors, 0 warnings, 0 advisories)

> impeccable.cmd detect --json --viewport 844x390 .../index.html?frame=0#/b6-cpr?state=dung-nhip      -> []
> impeccable.cmd detect --json --viewport 844x390 .../index.html?frame=0#/b6-cpr?state=tay-roi-nguc   -> []
> impeccable.cmd detect --json --viewport 844x390 .../index.html?frame=0#/b6-cpr?state=loi-nguy-hiem  -> []
> impeccable.cmd detect --json --viewport 844x390 .../index.html?frame=0#/b6-cpr?state=da-dung        -> []
> impeccable.cmd detect --json --viewport 844x390 .../index.html?frame=0#/b6-cam-mau?state=dang-giu   -> []
> impeccable.cmd detect --json --viewport 844x390 .../index.html?frame=0#/b6-cam-mau?state=nhac-tay   -> []
> impeccable.cmd detect --json --viewport 844x390 .../index.html?frame=0#/b6x?state=gian-doan         -> []
> impeccable.cmd detect --json --viewport 844x390 .../index.html?frame=0#/b6x?state=may-nong          -> []
```
