# Báo Cáo Kiểm Tra — Gói 7: Web Giảng Viên Desktop (`ui/web-instructor`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/web-instructor` · Phạm vi: `docs/agent-tasks/13-goi-7-web-giang-vien.md` & `docs/agent-tasks/quy-uoc-goi-man.md`.

---

## 1. Bảng Màn Hình × Trạng Thái & Đối Chiếu Node Figma

Toàn bộ 8 mã màn hình (`15` tổ hợp `id × state`) thuộc Gói 7 đều đã dựng hoàn chỉnh trong `web/instructor/`, hỗ trợ định tuyến hash `#/<id>?state=`, liệt kê tại `web/instructor/dev.html` và chụp tự động qua `node web/instructor/tools/shoot.mjs` đúng kích thước desktop **`1440×900`** (`0` lỗi console):

| STT | Mã màn (`id`) | Trạng thái (`?state=`) | Node Figma | Tệp ảnh chụp (`1440×900`) | Trạng thái |
|---:|---|---|:---:|---|:---:|
| 1 | `d0-dang-nhap` | `mac-dinh` | `83:6` | `web/instructor/docs/d0-dang-nhap-mac-dinh.png` | Hoàn thành |
| 2 | `d0-dang-nhap` | `quen-mat-khau` | `83:25` | `web/instructor/docs/d0-dang-nhap-quen-mat-khau.png` | Hoàn thành |
| 3 | `d2-danh-sach-lop` | `mac-dinh` | `83:40` | `web/instructor/docs/d2-danh-sach-lop-mac-dinh.png` | Hoàn thành |
| 4 | `d2-danh-sach-lop` | `trong` | `83:136` | `web/instructor/docs/d2-danh-sach-lop-trong.png` | Hoàn thành |
| 5 | `d2-1-chi-tiet-lop` | `can-thiep` | `83:163` | `web/instructor/docs/d2-1-chi-tiet-lop-can-thiep.png` | Hoàn thành |
| 6 | `d2-1-chi-tiet-lop` | `doi-chung` | `83:271` | `web/instructor/docs/d2-1-chi-tiet-lop-doi-chung.png` | Hoàn thành |
| 7 | `d3-tao-lop` | `mac-dinh` | `83:356` | `web/instructor/docs/d3-tao-lop-mac-dinh.png` | Hoàn thành |
| 8 | `d3-tao-lop` | `duoi-18` | `83:450` | `web/instructor/docs/d3-tao-lop-duoi-18.png` | Hoàn thành |
| 9 | `d4-buoi-hoc` | `dang-chay` | `83:573` | `web/instructor/docs/d4-buoi-hoc-dang-chay.png` | Hoàn thành |
| 10 | `d4-buoi-hoc` | `ghep-ten-tam` | `83:685` | `web/instructor/docs/d4-buoi-hoc-ghep-ten-tam.png` | Hoàn thành |
| 11 | `d5-hoc-vien` | `mac-dinh` | `83:811` | `web/instructor/docs/d5-hoc-vien-mac-dinh.png` | Hoàn thành |
| 12 | `d6-xuat` | `mac-dinh` | `83:902` | `web/instructor/docs/d6-xuat-mac-dinh.png` | Hoàn thành |
| 13 | `d8-phieu-dong-y` | `nguoi-lon` | `83:949` | `web/instructor/docs/d8-phieu-dong-y-nguoi-lon.png` | Hoàn thành |
| 14 | `d8-phieu-dong-y` | `lop-duoi-18` | `94:442` | `web/instructor/docs/d8-phieu-dong-y-lop-duoi-18.png` | Hoàn thành |
| 15 | `d8-phieu-dong-y` | `xac-nhan-rut` | `94:339` | `web/instructor/docs/d8-phieu-dong-y-xac-nhan-rut.png` | Hoàn thành |

*(Các màn nhãn **Đ2** gồm `D1 Tổng quan` `83:1039`, `D7 Ôn lại` `83:1072`, `D9 Tổ chức` `83:1125` không dựng; ba mục tương ứng trên thanh bên trái hiển thị mờ kèm nhãn `"Đ2"` và bị khoá `aria-disabled="true"`, không bấm được).*

---

## 2. Điểm Khác Biệt Có Chủ Đích So Với Bản Figma Low-Fi Gốc (`mvp-web-giang-vien.json`)

1. **Hệ token màu & kiểu chữ chuẩn Hi-Fi chốt (`web/app/css/tokens.css`, `DESIGN.md`):**
   - Tái sử dụng 100% biến CSS từ `tokens.css` và component Gói 0 (`Logo`, `Button`, `Input`, `Select`, `Dialog`, `StatusChip`, `QR`, `Web/StationCard`, `Web/StudentCell`, `Icon`), nạp font `Be Vietnam Pro` `.woff2` nội bộ (không gọi CDN mạng ngoài).
   - Viền thẻ, ô nhập, bảng và nút phụ dùng `--color-border-default` (`#7E868F`, tương phản phi văn bản **3.44:1 – 3.69:1**) thay cho `#E1DED7` (**1.30:1**) của bản low-fi.
2. **Quy tắc cách ly màu lâm sàng (*Clinical Color Quarantine* — Spec mục 5.4 & `DESIGN.md`):**
   - Ba màu xanh lá / vàng / đỏ chỉ xuất hiện ở kết quả chấm điểm (`Web/StudentCell` ở D4, `StatusChip` ở D5) và nút xác nhận xoá dữ liệu nghiên cứu (`"Rút và xoá"` ở hộp thoại D8).
   - Các trạng thái vận hành/hành chính (`"Đang chạy"` ở D2.1, `"Đã nộp"` / `"Chưa nộp"` ở D8, trạm chờ gửi / mất kết nối ở D4) dùng chip xanh Cobalt nhạt hoặc nền trung tính kèm icon vector SVG (`dot`, `check`, `minus`, `warning`, `history`), loại bỏ hoàn toàn các ký tự glyph Unicode (`●`, `✓`, `–`, `▲`, `✗`, `…`, `▾`).
3. **Vùng chạm trợ năng `≥ 44×44px` & Ngữ nghĩa bảng (`AGENTS.md`):**
   - Nâng chiều cao mục điều hướng thanh bên (`40px → 44px`), viên nang lọc/tab (`36–38px → 44px`), liên kết `"Quên mật khẩu?"` / `"Về trang đăng nhập"` (`20px → 44px`), công tắc dưới 18 tuổi (`24px → 44px`) và nút thông báo ghép tên tạm ở D4 (`21px → 44px`).
   - Toàn bộ bảng chuyển từ `<div>` sang `<table>`, `<thead>`, `<th scope="col">`, `<tbody>` chuẩn trợ năng (cột thao tác để trống tiêu đề trong Figma được bổ sung `<span class="sr-only">Thao tác</span>`).
   - Chống lồng thẻ (*No Nested Cards*): bỏ viền con của `.qr-box` khi đặt trong `.ins-qr-panel` ở D4, dùng trực tiếp `Web/StudentCell` của Gói 0 làm ô phẳng trên lưới 4 cột ở D4, và gom 3 chỉ số đầu màn D5 thành dải `.ins-summary-strip`.
4. **Nhãn `"Mã QR"` ở D4 (`83:573`, `83:685`):**
   - Hiển thị SVG giả từ component `createQR` kèm nhãn hiển thị và `aria-label` `"Mã QR"` theo đúng yêu cầu của `13-goi-7-web-giang-vien.md` mục Hành vi.
5. **Chỉnh lại tiêu đề bị ghi nhầm node khi nhân bản khung `D8 · lớp dưới 18` (`94:442`) trong Figma JSON:**
   - Trong `mvp-web-giang-vien.json`, khung `94:442` (nhân bản từ `83:949`) bị ghi nhầm hai chữ `"Mã số"` và `"Nhà trường"` vào hai node văn bản đầu tiên của trang (`94:460`, `94:461` — vị trí tiêu đề trang) trong khi hàng tiêu đề bảng (`94:476`) vẫn sót `"Học viên · Phiếu · Ngày nộp"` phía trên mã `HS-01..HS-04` và hai cột chip trạng thái; đồng thời hai nút hành động ở dòng `HS-02` (`94:494`, thiếu phiếu phụ huynh) và `HS-04` (`94:512`, đủ cả hai phiếu) còn giữ thứ tự nút của khung người lớn `83:949`.
   - Đối chiếu với Spec mục 5.4 (*"`D8 · lớp dưới 18` (hai cột phiếu: nhà trường, phụ huynh)"*) và `ui-d1-plan.md` mục 5.4, màn `d8-phieu-dong-y?state=lop-duoi-18` giữ tiêu đề trang là `"Phiếu đồng ý"` (`Lớp › THPT-A2 › Phiếu đồng ý · 2/4 đã nộp`), đặt đúng 3 tiêu đề cột `"Mã số"` · `"Nhà trường"` · `"Phụ huynh"`, và gắn nút `"Rút đồng ý và xoá dữ liệu nghiên cứu"` cho dòng đã đủ 2 phiếu (`HS-01`, `HS-04`), `"Đánh dấu đã nộp"` cho dòng còn thiếu phiếu (`HS-02`, `HS-03`).

---

## 3. Chữ Chưa Có Nguồn Figma Trực Tiếp

- **Trên toàn bộ 15 trạng thái chụp chuẩn:** Mọi câu chữ hiển thị chính đều lấy nguyên văn từ `mvp-web-giang-vien.json` và `13-goi-7-web-giang-vien.md` (nhãn `"Mã QR"` ở D4; cột `"Phụ huynh"` trên bảng D8 dưới 18 tuổi lấy từ câu `"Học sinh cần phiếu của cả nhà trường và phụ huynh"` tại `94:474` và Spec mục 5.4).
- **Chuỗi kiểm tra biểu mẫu, tiêu đề cột CSV & nhãn trợ năng khi tương tác:**
  - Thông báo kiểm tra rỗng tại chỗ (D0, D3, D4): `"Vui lòng nhập email."`, `"Vui lòng nhập mật khẩu."`, `"Vui lòng nhập tên lớp."`, `"Vui lòng nhập đơn vị."`, `"Vui lòng chọn học viên trong danh sách lớp."`.
  - Dòng đếm khi chuyển sang tab `"Đã xong"` ở D2: `"1 lớp đã xong"` (đối xứng với `"4 lớp đang mở"` ở `83:61`).
  - Cột file CSV xuất ở D6 (rút trực tiếp từ mô tả `83:936` & `83:942`):
    - Bản ghi luyện tập: `Lớp, Học viên (hoặc Mã số với lớp dưới 18), Ngày tập, Module, Cấp đã đạt, Các lỗi còn mắc`.
    - Dữ liệu nghiên cứu ẩn danh: `Mã ẩn danh, Nhóm, Lớp, Kiểm tra trước, Kiểm tra sau, Kiểm tra sau 2 tuần`.
  - Nhãn ẩn cho trình đọc màn hình (`.sr-only` / `aria-label`): `"Thao tác"`, `"QR và các trạm"`, `"Danh sách học viên"`.

---

## 4. Đề Xuất Cho Gói 0

- **Không sửa bất kỳ tệp nào của Gói 0 / Gói 0b:** `web/app/css/tokens.css`, `web/app/css/components.css`, `web/app/js/components/*`, `web/app/tools/shoot.mjs`, `web/vision/*` và `web/serve.py` được giữ nguyên 100%.
- **Ghi chú tích hợp (tuỳ chọn ở vòng ghép nhánh):** Khi ghép `ui/web-instructor` về `ui/d1-tich-hop`, trang `web/app/dev.html` có thể trỏ các dòng Khu D (`goi: 7`) sang `../instructor/index.html#/<id>?state=<state>`.

---

## 5. Kết Quả Kiểm Tra Tự Động, Trợ Năng & `impeccable detect`

- **Kiểm thử tự động (`cd web && npm test && npm run test:app && npm run test:instructor`):**
  - `npm test` (`web/vision`): **14/14 đạt**.
  - `npm run test:app` (`web/app`): **31/31 đạt**.
  - `npm run test:instructor` (`web/instructor/test/instructor.test.mjs`): **7/7 đạt** (kiểm tra đủ 15 trạng thái, cấm glyph/emoji/manikin/FAB 115, khoá mục Đ2, kiểm tra rỗng D0, lọc lớp D2 & phân biệt can thiệp/đối chứng D2.1, tạo lớp & bảo mật mã số `HS-xx` dưới 18 tuổi trên D3/D4/D5/D6/D8, SVG Mã QR giả + cập nhật realtime + ghép tên tạm D4, xuất CSV UTF-8 BOM thật ở D6 và rút đồng ý xoá dữ liệu nghiên cứu ở D8).
- **Vùng chạm & Nhãn trợ năng (đo thực tế trên Chrome Headless `1440×900`):**
  - 100% phần tử tương tác trên toàn bộ 15 trạng thái và `dev.html` đạt kích thước `≥ 44×44px` (`smallTargets = 0`), `0` phần tử thiếu tên trợ năng (`unnamed = 0`), `0` tràn ngang (`overflowX = false`), `0` lỗi console.
- **Kết quả `impeccable detect` (`v4.9.1`):**
  - Quét tĩnh (`impeccable.cmd detect --json web/instructor/index.html web/instructor/dev.html web/instructor/css web/instructor/js`): **`[]`** (`0 errors, 0 warnings, 0 advisories`).
  - Quét kết xuất trình duyệt thực tế (`--viewport 1440x900`) trên `dev.html` và toàn bộ `15/15` trạng thái `#/<id>?state=<state>`: **`[]`** (`0 errors, 0 warnings, 0 advisories`).
