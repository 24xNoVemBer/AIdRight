# Báo Cáo Kiểm Tra — Gói 5: Kết quả B7, Tiến độ A2, Cá nhân & Cài đặt A3 (`ui/results-tabs`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/results-tabs` · Thư mục gói: `goi5` · Phạm vi: `docs/agent-tasks/10-goi-5-ket-qua.md` & `docs/agent-tasks/quy-uoc-goi-man.md`.

---

## 1. Bảng đối chiếu từng màn × trạng thái trong Gói 5

| # | Mã màn (`id`) | Trạng thái (`?state=`) | Node Figma | Hướng & Kích thước | Tệp ảnh chụp | Trạng thái kiểm tra |
|---:|---|---|:---:|:---:|---|:---:|
| 1 | `b7-tom-tat` | `dat` | `92:992` | Ngang `844×390` | `b7-tom-tat-dat.png` | Đạt |
| 2 | `b7-tom-tat` | `chua-dat` | `92:1012` | Ngang `844×390` | `b7-tom-tat-chua-dat.png` | Đạt |
| 3 | `b7-ket-qua` | `dat` | `79:143` | Dọc `390×844` | `b7-ket-qua-dat.png` | Đạt |
| 4 | `b7-ket-qua` | `chua-dat` | `79:199` | Dọc `390×844` | `b7-ket-qua-chua-dat.png` | Đạt |
| 5 | `b7-ket-qua` | `cam-mau` | `79:274` | Dọc `390×844` | `b7-ket-qua-cam-mau.png` | Đạt |
| 6 | `b7-ket-qua` | `gian-doan` | `79:311` | Dọc `390×844` | `b7-ket-qua-gian-doan.png` | Đạt |
| 7 | `a2-tien-do` | `co-lich-su` | `77:150` | Dọc `390×844` | `a2-tien-do-co-lich-su.png` | Đạt |
| 8 | `a2-tien-do` | `trong` | `77:207` | Dọc `390×844` | `a2-tien-do-trong.png` | Đạt |
| 9 | `a3-ca-nhan` | `mac-dinh` | `77:295` | Dọc `390×844` | `a3-ca-nhan-mac-dinh.png` | Đạt |
| 10 | `a3-1-cai-dat` | `mac-dinh` | `77:335` | Dọc `390×844` | `a3-1-cai-dat-mac-dinh.png` | Đạt |
| 11 | `a3-2-quyen-rieng-tu` | `mac-dinh` | `77:378` | Dọc `390×844` | `a3-2-quyen-rieng-tu-mac-dinh.png` | Đạt |
| 12 | `a3-2-quyen-rieng-tu` | `xac-nhan-xoa` | `91:707` | Dọc `390×844` | `a3-2-quyen-rieng-tu-xac-nhan-xoa.png` | Đạt |
| 13 | `a3-3-tro-giup` | `mac-dinh` | `77:396` | Dọc `390×844` | `a3-3-tro-giup-mac-dinh.png` | Đạt |
| 14 | `a3-4-mo-tram` | `mac-dinh` | `77:471` | Dọc `390×844` | `a3-4-mo-tram-mac-dinh.png` | Đạt |

---

## 2. Điểm lệch có chủ đích so với Figma Low-Fi & Đối chiếu Hi-Fi Chốt

1. **Khớp 100% mẫu Hi-Fi chốt `design/hifi/final/screens/b7-ket-qua-dat.html`:**
   - Màn `b7-ket-qua?state=dat` giữ nguyên toàn bộ cấu trúc thẻ `.result-header`, huy hiệu kiểm `.result-header__badge` (`44×44`), 3 bảng `.clinical-panel` tách riêng (`Từng bước`, `Chỉ số`, `So với lần trước`), thẻ mở khoá `.unlock-callout` kèm `pictogram-unlock-level3.svg` (`48×48`), nút chính `"Về module"` có icon mũi tên phải, nút phụ `"Tập lại"` và dòng miễn trừ cuối trang.
   - Bảng màu, độ đậm chữ và viền thẻ áp dụng đúng hệ `tokens.css` đã chốt ở Gói 0 (`--color-brand-cobalt` `#1751C5`, `--color-border-default` `#7E868F` đạt `≥ 3.44:1` thay cho viền nhạt `#E1DED7` `1.27:1` trên Figma low-fi).
2. **Thay toàn bộ ký tự giả biểu tượng bằng SVG Vector nét `2px`:**
   - Các ký tự Unicode trong Figma low-fi (`✓`, `✗`, `▲`, `●`, `||`, `›`, `‹`) được thay hoàn toàn bằng hệ icon SVG của Gói 0 (`StatusChip`, `Session/StatusBand`, `chevron-right`) và `createChevronLeftIcon` cục bộ trong Gói 5.
   - Khung minh hoạ ở `A2 · trống` (`77:207`) dùng `Pictogram` `kind="trống"` (`56×56`) trên nền `--color-brand-cobalt-subtle`; khung minh hoạ ở `A3.4 Mở chế độ trạm` (`77:471`) dùng component `QR` vector từ Gói 0 thay cho ô ảnh trống trong Figma low-fi.
3. ** Chuẩn hoá vùng chạm trợ năng `≥ 44×44px` (`AGENTS.md`):**
   - Ba nút lọc module (`Tất cả`, `CPR`, `Cầm máu`) trên `A2 Tiến độ` (`77:150`) được nâng từ `34px` lên `min-height: 44px`.
   - Nút điều hướng quay lại `Cá nhân` ở đầu các màn `A3.1`–`A3.4` được nâng lên `min-height: 44px`, `min-width: 44px`.
   - Các dòng đơn trên `A3.3 Trợ giúp & an toàn` (`77:396`) và thanh trượt âm lượng trên `A3.1` (`77:335`) đều đảm bảo vùng chạm thực tế `≥ 44px` (`44px–68px`).
4. **Đồng bộ trục dọc `24px` và nền quang học trên `B7 Tóm tắt ngang` (`92:992`, `92:1012`):**
   - Lề trái/phải của sân khấu trung tâm và dải kết luận đáy (`ĐẠT` / `CHƯA ĐẠT`) đặt `24px` (`--space-24`) thẳng trục dọc với `Session/TopBar` của Gói 0; sử dụng nền phòng sáng trung tính `camera-room-neutral.svg` + lớp tối `74%` đúng quy ước màn ngang Khu B (không dùng ảnh người thật).
   - Trạng thái `"CHƯA ĐẠT"` trên dải đáy dùng biến thể cảnh báo vàng `--color-status-warning` (`#F59E0B`, chữ `#0F1720` tương phản `8.40:1`), không dùng màu đỏ cho kết luận chung theo đúng Spec mục 5.4.
5. **Loại bỏ triệt để các thành phần thuộc Đợt 2 (Đ2) và nút 115 ngoài Trang chủ:**
   - `A2 Tiến độ`: không dựng màn `A2 Tổng quan` (`77:229`), không hiện thống kê chuỗi tuần, lỗi hay mắc, biểu đồ nhịp hay lịch ôn.
   - `A3 Cá nhân`: bỏ dòng `"Vào lớp bằng mã riêng"` (ghi chú ngoài khung Figma `77:333`: *"Dòng “Vào lớp bằng mã riêng” là Đ2"*). Giữ nguyên văn dòng phụ `"Hướng dẫn, gọi 115, báo lỗi"` của mục `"Trợ giúp & an toàn"` theo Figma `77:317`, nhưng tuyệt đối không đặt nút nổi `FAB/Gọi 115` hay thẻ gọi `tel:115` trên `A3` và `A3.3`.
   - `A3.1 Cài đặt phiên tập`: bỏ cụm `"Nhắc ôn"` (`"Nhắc ôn sau 3 tuần"`, `"Giờ nhắc"` — ghi chú ngoài khung Figma `77:376`: *"Mục “Nhắc ôn” là Đ2"*).

---

## 3. Chữ chưa có nguồn Figma trực tiếp (dùng cho trạng thái tương tác động)

Toàn bộ màn hình ở trạng thái mặc định hiển thị 100% chữ nguyên văn từ Figma/Spec. Đối với các trạng thái tương tác động khi người dùng bấm đổi trên giao diện mà Figma chỉ vẽ một chiều trạng thái, Gói 5 dùng các chuỗi đối xứng sát nhất từ từ vựng có thật:

1. **`A3.1 Cài đặt phiên tập` — Dòng tải phần nhận diện khi `modelCached === false`:**
   - Hiển thị `"Chưa tải · 9 MB"` (đối xứng trực tiếp với chuỗi Figma `77:362` `"Đã tải · 9 MB"`); khi bấm tải chuyển về đúng `"Đã tải · 9 MB"`.
2. **`A3.1 Cài đặt phiên tập` — Đổi `"Tay thuận"` sang tay trái:**
   - Hiển thị `"Trái"` (lấy từ câu giải thích ngay bên cạnh ở Figma `77:359` `"Để hướng dẫn đặt máy bên trái hay phải"`, đối xứng với `"Phải"` ở `77:357`).
3. **`A3.1 Cài đặt phiên tập` — Nhãn phần trăm âm lượng lời nhắc:**
   - Hiển thị con số phần trăm thực tế cạnh nhãn `"Âm lượng lời nhắc"` (`70%`, `aria-valuetext`) để trình đọc màn hình và người tập biết mức âm lượng hiện tại khi kéo thanh trượt.
4. **`A3.2 Quyền riêng tư` — Thông báo xác nhận sau khi xoá xong:**
   - Hiển thị dòng trạng thái tại chỗ `"Đã xoá toàn bộ lịch sử trên máy."` (ghép trực tiếp từ nhãn nút Figma `77:392` `"Xoá toàn bộ lịch sử trên máy"`).
5. **`B7 Kết quả chi tiết` — Khi mở khoá Cấp 2 từ Cấp 1 theo Phụ lục Spec:**
   - Dùng `"Đã mở cấp 2"` và `"Bạn có thể tập quy trình có nhắc."` (ghép từ mẫu `"Đã mở cấp 3"` ở `79:190` và tên cấp `"Cấp 2 · Quy trình có nhắc"` ở `76:433`).
6. **`A3.3 Trợ giúp & an toàn` — Nội dung mở rộng tại chỗ của `"Câu hỏi thường gặp"` và `"Nguồn quy trình và cố vấn y tế"`:**
   - Mặc định thu gọn khớp 100% Figma `77:396`. Khi bấm mở, chỉ hiển thị nguyên văn các câu đã có nguồn trong Figma (`76:48`, `77:384`, `79:196`, `76:274`, `76:275`), tuyệt đối không thêm nội dung y khoa ngoài Spec.

---

## 4. Đề xuất cho Gói 0

Gói 5 **không sửa** bất kỳ tệp nào của Gói 0 hay Gói 0b. Có 2 đề xuất nhỏ không chặn nếu hợp nhất thư viện component sau này:
1. Bổ sung icon `"chevron-left"` vào `web/app/js/components/icons.js` (hiện Gói 5 dựng cục bộ `createChevronLeftIcon` trong `web/app/js/screens/goi5/helpers.js` cho nút quay lại `Cá nhân`).
2. Bổ sung component công tắc `Switch` (`role="switch"`) dùng chung nếu các gói sau cần tái sử dụng ngoài `A3.1`.

---

## 5. Kết quả `impeccable detect` & Kiểm thử tự động

### 5.1 Kết quả `impeccable detect` (`v4.9.1`)

- Quét tĩnh mã nguồn Gói 5 (`impeccable.cmd detect --json web/app/css/screens/goi5.css web/app/js/screens/goi5 web/app/js/fixtures/goi5.js`):
  - Kết quả: `[]` (**0 errors, 0 warnings, 0 advisories**).
- Quét trực tiếp DOM kết xuất trên trình duyệt Headless đúng kích thước (`844×390` và `390×844`) cho toàn bộ 14 trạng thái Gói 5 + kiểm tra vùng chạm CDP:
  - Kết quả: `[]` (**0 errors, 0 warnings, 0 advisories**; 100% phần tử tương tác `≥ 44×44px`, `0` tràn ngang, `0` trùng `id`, `0` lỗi console).

### 5.2 Kết quả chạy bộ kiểm thử (`cd web && npm test && npm run test:app`)

- `npm test` (`web/vision/test/*.test.mjs`): **14/14 đạt**.
- `npm run test:app` (`web/app/test/*.test.mjs`, gồm `goi5-results-tabs.test.mjs`): **19/19 đạt** — kiểm chứng đầy đủ:
  - Mọi `id × state` của Gói 5 dựng thành công, không có nút 115 nổi, không có nội dung Đ2;
  - Trên B7, thẻ lỗi nguy hiểm luôn đứng đầu tiên ngay dưới header, `"So với lần trước"` là thẻ riêng, mở khoá Cấp 2 / Cấp 3 đúng Phụ lục Spec, nút `"Tập lại"` về `b1-dao-cu` cùng bài và `"Về module"` về `a1-module`;
  - Phiên `"interrupted"` hiển thị `"Gián đoạn"`, không tính là chưa đạt và không trừ tiến độ;
  - `A2 Tiến độ` nhóm đúng theo ngày, lọc theo module, trống hiện `A2 trống`, bấm dòng mở đúng phiên trên `B7`;
  - `A3.1` lưu cài đặt vào `store`; `A3.2` mở hộp xác nhận và xoá sạch toàn bộ `store` + bộ nhớ lưu trữ khi xác nhận.
