# Báo Cáo Kiểm Tra — Gói 6: Chế Độ Trạm Tại Lớp Học C1–C6 (`ui/station-mode`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/station-mode` · Phạm vi: `docs/agent-tasks/12-goi-6-che-do-tram.md` & `docs/agent-tasks/quy-uoc-goi-man.md`.

---

## 1. Bảng đối chiếu 19 trạng thái màn hình (`id × state`) với Figma & Hệ Hi-Fi Chốt

Toàn bộ 19 ảnh chụp trong `web/app/docs/goi6/` được xuất tự động qua `node web/app/tools/shoot.mjs goi6` đúng kích thước chuẩn (`390×844` dọc cho C1–C2, `844×390` ngang cho C3–C6, `deviceScaleFactor = 1`), đạt **0 lỗi console / 0 lỗi runtime / 0 tràn khung**.

| # | Mã màn (`id`) | Trạng thái (`?state=`) | Node Figma | Hướng & Kích thước | Tệp ảnh chụp | Đối chiếu & Điểm tối ưu có chủ đích so với Figma low-fi |
|---:|---|---|:---:|---|---|---|
| 1 | `c1-mo-tram` | `quet-qr` | `82:6` | Dọc `390×844` | `c1-mo-tram-quet-qr.png` | Thay ký tự `‹` bằng icon SVG `chevron-left`; khi trình duyệt có `BarcodeDetector` tự mở camera sau (`environment`), khi không có `BarcodeDetector` hiện thêm biểu mẫu nhập mã lớp dự phòng theo đúng đề bài Việc 12. |
| 2 | `c1-mo-tram` | `chon-tram-pin` | `82:16` | Dọc `390×844` | `c1-mo-tram-chon-tram-pin.png` | Nâng kích thước 6 nút chọn số trạm `1..6` từ `36×34` (Figma gốc) lên `≥ 47×44px` đạt chuẩn vùng chạm `AGENTS.md`; thay dấu `•` văn bản bằng chấm tròn CSS Cobalt; mỗi số trạm đổi đúng tiếng bíp riêng (`Bíp A`..`Bíp F`, âm lượng mặc định thấp `45%`). |
| 3 | `c1-mo-tram` | `qr-het-han` | `82:47` | Dọc `390×844` | `c1-mo-tram-qr-het-han.png` | Dùng `StatusChip status="warn"` có icon tam giác SVG chuẩn Gói 0 (`8.40:1`) thay ký tự `▲`; giữ nguyên văn câu `"Xin mã mới từ giảng viên rồi quét lại."`. |
| 4 | `c2-thiet-lap-tram` | `mac-dinh` | `82:60` | Dọc `390×844` | `c2-thiet-lap-tram-mac-dinh.png` | Giữ nguyên văn 3 bước chuẩn bị cố định cho cả buổi (`"1. Đặt máy cạnh búp bê tập CPR"`, `"2. Thử loa"`, `"3. Căn chỉnh camera"`); thay ký tự `✓` bằng icon SVG `check` chuẩn Gói 0; bấm dòng 2 phát thử tiếng bíp riêng của trạm. |
| 5 | `c3-chon-ten` | `mac-dinh` | `92:682` | Ngang `844×390` | `c3-chon-ten-mac-dinh.png` | Nền sáng `--color-bg-app` `#F8F7F4` 2 cột (`224px` + `536px`); lưới 9 ô `Station/NameTile` (`default`, `done`, `busy`); thay ký tự `●` ở dòng mạng bằng icon SVG `dot` Cobalt và bọc `.tnum` riêng cho số `0` kết quả chờ gửi; các liên kết văn bản đều có vùng chạm `≥ 44px`. |
| 6 | `c3-chon-ten` | `lop-thi-diem` | `92:725` | Ngang `844×390` | `c3-chon-ten-lop-thi-diem.png` | Lưới 6 học viên hiện rõ `"Đã có phiếu đồng ý"` / `"Chưa có phiếu đồng ý"` (`consent-missing` viền nét đứt, vẫn bấm vào làm bài được nhưng `includeInResearch = false` theo đúng câu chú thích `92:754`). |
| 7 | `c3-chon-ten` | `hoc-vien-duoi-18` | `92:755` | Ngang `844×390` | `c3-chon-ten-hoc-vien-duoi-18.png` | Lớp `THPT-A2` chỉ lưu và hiển thị mã số `HS-01`..`HS-09` kèm dòng `"Lớp này chỉ hiện mã số, không hiện tên."`, tuyệt đối không có trường tên học sinh trong cả dữ liệu nguồn lẫn DOM. |
| 8 | `c3-chon-ten` | `chua-co-hoc-vien` | `92:795` | Ngang `844×390` | `c3-chon-ten-chua-co-hoc-vien.png` | Trạng thái trống giữ nguyên văn `"Giảng viên chưa thêm học viên"` và `"Nhờ giảng viên thêm danh sách trên web. Màn này tự cập nhật khi có danh sách."`. |
| 9 | `c3-chon-ten` | `ten-chua-co` | `92:808` | Ngang `844×390` | `c3-chon-ten-ten-chua-co.png` | Thay `‹ Chọn tên` bằng nút quay lại SVG `≥ 44px`; ô nhập tên tạm `"Tên của bạn"` / `"Ví dụ: Ngô Minh"` lưu học viên tạm chờ giảng viên ghép trên D4. |
| 10 | `c3-chon-ten` | `xac-nhan-ten` | `92:820` | Ngang `844×390` | `c3-chon-ten-xac-nhan-ten.png` | Mở hộp thoại `<dialog>` chuẩn Gói 0 (`"Bạn là Nguyễn An?"`, `"Không phải"` / `"Đúng, bắt đầu"`); mở rộng nhẹ `max-width: 396px` trên khung ngang để nhãn `"Đúng, bắt đầu"` nằm gọn trên một dòng. |
| 11 | `c4-luot-tap` | `dang-ep` | `86:587` | Ngang `844×390` | `c4-luot-tap-dang-ep.png` | Tái sử dụng trực tiếp `createB6HudRenderer` và bộ máy `web/app/js/session/` của Gói 4 (import trực tiếp, không sao chép); nền phòng trung tính + lớp phủ tối `74%`; không hiện số lần ép hay số hơi thổi. |
| 12 | `c4-luot-tap` | `huy-luot` | `92:872` | Ngang `844×390` | `c4-luot-tap-huy-luot.png` | Bố cục 2 cột nền sáng theo Figma `92:872`; khi không thấy ai trước máy quá `30 giây`, tự huỷ lượt không ghi kết quả và đếm ngược `5 giây` về C3. |
| 13 | `c4-luot-tap` | `kiem-tra-ban-dung` | `82:328` | Ngang `844×390` | `c4-luot-tap-kiem-tra-ban-dung.png` | Bản A của bài kiểm tra (`STATION_TEST_DANGER_MODE = "dung"`): bật `Session/DangerOverlay` phủ đỏ dừng phiên cho tới khi đặt nạn nhân nằm xuống; thanh trên giữ nguyên `"Kiểm tra trước · CPR"` / `"Đang ghi"`. |
| 14 | `c4-luot-tap` | `kiem-tra-ban-chi-ghi` | `82:336` | Ngang `844×390` | `c4-luot-tap-kiem-tra-ban-chi-ghi.png` | Bản B của bài kiểm tra (`STATION_TEST_DANGER_MODE = "chi-ghi"`): không bật lớp phủ đỏ, chỉ hiện `"Đang ghi lại…"` + `"Bài kiểm tra không có lời nhắc."`, ghi ngầm lỗi nguy hiểm vào kết quả gửi giảng viên và cho phiên chạy tiếp. |
| 15 | `c5-ket-qua-ngan` | `mac-dinh` | `92:880` | Ngang `844×390` | `c5-ket-qua-ngan-mac-dinh.png` | Nền tối `844×390` nhìn rõ từ 2 m: thanh trên `"Trạm 2 · Nguyễn An"` / `"Đã gửi về lớp"`, 3 dòng kết quả ngắn (`"Tay rời ngực 4 lần"` với `.tnum` trên số `4`), 2 nút `56px` (`"Người tiếp theo"`, `"Không phải tôi"`) và dải `Session/StatusBand` `"CHƯA ĐẠT"`. |
| 16 | `c5-ket-qua-ngan` | `khong-phai-toi` | `92:900` | Ngang `844×390` | `c5-ket-qua-ngan-khong-phai-toi.png` | Cho phép gán lại lượt vừa ghi cho đúng học viên trong danh sách hoặc chuyển sang nhập tên tạm. |
| 17 | `c5t-da-ghi-lai` | `mac-dinh` | `92:926` | Ngang `844×390` | `c5t-da-ghi-lai-mac-dinh.png` | Chỉ hiện `"Đã ghi lại"` và `"Cảm ơn bạn. Màn này tự đóng sau ít giây."` — tuyệt đối không lộ điểm số, trạng thái đạt/chưa đạt hay chỉ số nhịp. |
| 18 | `c6-thoat-tram` | `mac-dinh` | `92:941` | Ngang `844×390` | `c6-thoat-tram-mac-dinh.png` | Yêu cầu mã PIN giảng viên; nút `"Thoát trạm"` dùng nền than chì `--color-text-primary` `#0F1720` khớp đúng mã màu gốc `#1F2933` của Figma `92:951` và tuân thủ quy tắc *Clinical Color Quarantine* của `DESIGN.md` (giữ màu đỏ `#C81E1E` riêng cho `Gọi 115`). |
| 19 | `c6-thoat-tram` | `con-ket-qua-chua-gui` | `92:955` | Ngang `844×390` | `c6-thoat-tram-con-ket-qua-chua-gui.png` | Dùng `StatusChip status="warn"` `"Còn 3 kết quả chưa gửi"`; nếu bấm `"Vẫn thoát"` (sau khi đã xác thực PIN), đóng chế độ trạm nhưng giữ toàn bộ kết quả chưa gửi trong `store` để tự đồng bộ khi mở lại trạm của lớp đó. |

---

## 2. Điểm Chờ Cố Vấn Y Tế Quyết Định (`STATION_TEST_DANGER_MODE` ở C4)

- **Vấn đề mở (Spec mục 7.1 & Kế hoạch Đ1 mục 7.1):** Trong các buổi kiểm tra của đợt thí điểm (`Kiểm tra trước`, `Kiểm tra sau`, `Kiểm tra sau 2 tuần`), khi học viên mắc lỗi nguy hiểm (ví dụ nhấc/dốc ngược nạn nhân):
  - Nếu **dừng lại bắt sửa** (`82:328`), bài kiểm tra vô tình dạy học viên và có thể làm lệch số liệu nghiên cứu đối chứng.
  - Nếu **chỉ ghi lại và cho chạy tiếp** (`82:336`), học viên có thể tiếp tục thao tác sai mà không bị chặn ngay.
- **Cách triển khai trong Gói 6 (`web/app/js/screens/goi6/station-api.js` & `c4-luot-tap.js`):**
  - Đã dựng đầy đủ **cả hai bản** và điều khiển qua hằng cấu hình **`STATION_TEST_DANGER_MODE`** (`"dung"` | `"chi-ghi"`, kèm hàm `getStationTestDangerMode()` / `setStationTestDangerMode()`), **mặc định `"dung"`**.
  - **Đang chờ quyết định chính thức của Cố vấn Y tế** trước đợt thí điểm tháng 3/2027 để chốt giá trị cố định cho quy trình nghiên cứu.

---

## 3. Chữ Chưa Có Nguồn Figma Trực Tiếp

Toàn bộ 19 trạng thái mở qua `?state=` đều giữ nguyên văn chữ từ Figma. Các chuỗi phụ trợ cho trường hợp dự phòng/báo lỗi trong luồng tương tác động được rút từ chuỗi có thật gần nhất trên Figma:

1. **Biểu mẫu nhập mã lớp dự phòng trên `C1 Quét QR` khi thiết bị không có `BarcodeDetector`:**
   - Nhãn `"Mã của lớp"` (từ tiêu đề `"Quét mã của lớp"` tại Figma `82:9`), gợi ý `"Ví dụ: CTD07-TAP"` (từ mã lớp `"CTĐ-07 · Buổi Tập"` tại `82:18`), nút `"Tiếp"` (`82:43`), thông báo mã không khớp `"Mã lớp không đúng. Xin mã mới từ giảng viên rồi quét lại."` (ghép từ `82:54`).
2. **Thông báo kiểm tra dữ liệu đầu vào (PIN & tên tạm):**
   - C1 đặt PIN chưa đủ 4 chữ số: `"Mã PIN cần đủ 4 chữ số."` (rút từ `"4 chữ số"` tại `82:36`).
   - C6 nhập sai PIN khi thoát trạm: `"Mã PIN chưa đúng."` (rút từ `"Mã PIN của giảng viên"` tại `92:946`).
   - C3 để trống ô tên tạm / nhập ở lớp dưới 18 tuổi: `"Nhập tên hoặc mã số để bắt đầu tập."`; nhãn lớp dưới 18 tuổi dùng `"Mã số tạm"` / `"Ví dụ: HS-10"` và hộp xác nhận `"Kết quả lượt này sẽ được ghi dưới mã số HS-01."` (rút từ `"Mã số"` & `"HS-01"` tại `83:375`, `92:755`) để không bao giờ gợi ý nhập họ tên học sinh dưới 18 tuổi.
3. **Trạng thái thanh trên và lượt đạt trên `C5 Kết quả ngắn` khi chạy động:**
   - Khi mất mạng lúc kết thúc lượt tập: thanh trên hiện `"Chờ gửi về lớp"` (đối xứng với `"Đã gửi về lớp"` ở `92:881` và `"kết quả chờ gửi"` ở `92:693`).
   - Khi lượt tập thường tại trạm đạt chuẩn (`outcome === "pass"`): dùng lại câu `"Nhịp đều, không có lỗi nguy hiểm"` từ màn `B7 Tóm tắt · đạt (ngang)` (`92:1000`) kèm dải `"ĐẠT"` (`92:1008`).

---

## 4. Đề Xuất Cho Gói 0 / Gói 0b

Không chỉnh sửa bất kỳ tệp runtime nào của Gói 0 (`tokens.css`, `components.css`, `js/components/*`) hay Gói 0b (`js/core/*`). Có 2 đề xuất nhỏ cho vòng gộp nhánh:

1. **Mở rộng `ensurePackageStylesheet` trong `web/app/js/core/router.js` từ `goiNumber <= 5` lên `<= 6`:**
   - Hiện `router.js` dòng 236 chặn `goiNumber > 5`. Gói 6 đang tự nạp `goi6.css` (và `goi4.css` cho màn `c4-luot-tap`) qua `ensureGoi6Stylesheet()` trong `js/screens/goi6/shared.js`.
2. **Cho phép bấm vào biến thể `state="consent-missing"` trong `web/app/js/components/station-name-tile.js`:**
   - Hiện `station-name-tile.js` dòng 24 khoá `disabled = true` cho cả `busy` và `consent-missing`, trong khi Figma `92:742` & `92:754` quy định *"Người chưa có phiếu đồng ý vẫn làm bài được, nhưng kết quả không được ghi vào dữ liệu nghiên cứu"*. Gói 6 đang mở khoá bấm cho `consent-missing` qua `createInteractiveStationTile()` trong `js/screens/goi6/shared.js`.
3. **Ghi chú đồng bộ bài test `web/app/test/app-shell.test.mjs`:**
   - Theo `12-goi-6-che-do-tram.md`, Gói 6 điền `module: "./js/screens/goi6/<file>.js"` vào `manifest.js`. Đã cập nhật ngưỡng kiểm tra trong `app-shell.test.mjs` từ `entry.goi <= 5` sang `entry.goi <= 6` (kèm quét màu cứng cho `goi6.css`) để bộ kiểm thử chung `npm run test:app` phản ánh đúng danh mục màn sau khi gắn Gói 6.

---

## 5. Kết Quả Kiểm Thử Tự Động, Vùng Chạm & `impeccable detect`

- **Kiểm thử tự động (`node --test`):**
  - `cd web && npm test`: **14 / 14 đạt** (`web/vision`).
  - `cd web && npm run test:app`: **37 / 37 đạt** (toàn bộ bài kiểm thử Gói 0, Gói 0b, Gói 1, Gói 3, Gói 4 + 5 nhóm kiểm thử mới trong `web/app/test/goi6-station-mode.test.mjs`: dựng đủ 19 trạng thái C1–C6, dự phòng nhập mã & `BarcodeDetector` camera sau, QR hết hạn, bảo mật mã HS lớp dưới 18 tuổi, phiếu đồng ý lớp thí điểm, đổi cờ `STATION_TEST_DANGER_MODE` giữa `"dung"` và `"chi-ghi"`, huỷ lượt khi mất khung > 30s, C5t không lộ điểm, C6 bắt buộc đúng PIN và bảo toàn hàng đợi offline trong `store`).
- **Chụp ảnh & Kiểm tra vùng chạm trên Chrome Headless (`CDP`):**
  - `node web/app/tools/shoot.mjs goi6`: **19 / 19 ảnh đúng kích thước (`390×844` và `844×390`), `0` lỗi console.**
  - Quét toàn bộ điều khiển tương tác trên 19 tuyến: **`0` phần tử nhỏ hơn `44×44px`, `0` tuyến tràn khung nhìn.**
- **Kết quả `impeccable detect`:**
  - Quét mã nguồn (`web/app/css/screens/goi6.css`, `web/app/js/screens/goi6`, `web/app/js/fixtures/goi6.js`): **`[]` (`exit=0` — `0` errors, `0` warnings, `0` advisories).**
