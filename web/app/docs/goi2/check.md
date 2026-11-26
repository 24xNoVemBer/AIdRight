# Báo Cáo Kiểm Tra — Gói 2: Module & Kỹ Năng A1, A1.1, A1.2, A1.3 (`ui/module-skills`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/module-skills` · Phạm vi: `docs/agent-tasks/11-goi-2-module-ky-nang.md` & `docs/agent-tasks/quy-uoc-goi-man.md`.

---

## 1. Bảng Màn Hình × Trạng Thái & Đối Chiếu Node Figma

Toàn bộ 5 mã màn hình (`15` tổ hợp `id × state`) thuộc Gói 2 trong `manifest.js` đều đã dựng hoàn chỉnh, hỗ trợ tham số `?state=` và chụp tự động qua `node web/app/tools/shoot.mjs goi2` đúng kích thước dọc **`390×844`**:

| STT | Mã màn (`id`) | Trạng thái (`?state=`) | Node Figma | Tệp ảnh chụp (`390×844`) | Trạng thái |
|---:|---|---|:---:|---|:---:|
| 1 | `a1-module` | `cpr` | `76:233` | `web/app/docs/goi2/a1-module-cpr.png` | Hoàn thành |
| 2 | `a1-module` | `cam-mau` | `76:277` | `web/app/docs/goi2/a1-module-cam-mau.png` | Hoàn thành |
| 3 | `a1-1-ky-nang` | `cpr-duoi-nuoc` | `76:314` | `web/app/docs/goi2/a1-1-ky-nang-cpr-duoi-nuoc.png` | Hoàn thành |
| 4 | `a1-1-ky-nang` | `cam-mau` | `76:357` | `web/app/docs/goi2/a1-1-ky-nang-cam-mau.png` | Hoàn thành |
| 5 | `a1-2-the-ky-nang` | `ep-dung-nhip` | `76:390` | `web/app/docs/goi2/a1-2-the-ky-nang-ep-dung-nhip.png` | Hoàn thành |
| 6 | `a1-2-the-ky-nang` | `ngua-dau-nang-cam` | `76:413` | `web/app/docs/goi2/a1-2-the-ky-nang-ngua-dau-nang-cam.png` | Hoàn thành |
| 7 | `a1-2-the-ky-nang` | `dat-tay` | `111:818` | `web/app/docs/goi2/a1-2-the-ky-nang-dat-tay.png` | Hoàn thành |
| 8 | `a1-2-the-ky-nang` | `dat-khan` | `111:905` | `web/app/docs/goi2/a1-2-the-ky-nang-dat-khan.png` | Hoàn thành |
| 9 | `a1-2-the-ky-nang` | `kiem-tra-phan-ung` | `149:741` | `web/app/docs/goi2/a1-2-the-ky-nang-kiem-tra-phan-ung.png` | Hoàn thành |
| 10 | `a1-2-the-ky-nang` | `goi-115` | `149:763` | `web/app/docs/goi2/a1-2-the-ky-nang-goi-115.png` | Hoàn thành |
| 11 | `a1-2-the-ky-nang` | `thoi-2-hoi` | `149:785` | `web/app/docs/goi2/a1-2-the-ky-nang-thoi-2-hoi.png` | Hoàn thành |
| 12 | `a1-2-the-ky-nang` | `dat-them-khan` | `149:807` | `web/app/docs/goi2/a1-2-the-ky-nang-dat-them-khan.png` | Hoàn thành |
| 13 | `a1-2-the-ky-nang` | `5-hoi-thoi-dau` | `151:753` | `web/app/docs/goi2/a1-2-the-ky-nang-5-hoi-thoi-dau.png` | Hoàn thành |
| 14 | `a1-3-cap-2` | `mac-dinh` | `76:433` | `web/app/docs/goi2/a1-3-cap-2-mac-dinh.png` | Hoàn thành |
| 15 | `a1-3-cap-3` | `mac-dinh` | `76:451` | `web/app/docs/goi2/a1-3-cap-3-mac-dinh.png` | Hoàn thành |

*(Không làm bất kỳ thành phần nhãn **Đ2** nào như lịch ôn, nhắc ôn hay thẻ "đến hạn ôn" theo đúng `AGENTS.md`).*

---

## 2. Điểm Tối Ưu / Lệch Có Chủ Đích So Với Figma Low-Fi & Bản Hi-Fi Chốt

1. **Hệ màu và tương phản theo `tokens.css` & `DESIGN.md` chốt (Gói 0):**
   - Áp dụng 100% biến màu từ `tokens.css` (`#F8F7F4` nền app, `#FFFFFF` nền thẻ, `#1751C5` Cobalt chính, `#E7F0FE` nền minh hoạ/đang chọn, viền `#7E868F` đạt **≥ 3.44:1** thay vì `#E1DED7` `1.27:1` của Figma low-fi gốc).
   - Tuân thủ tuyệt đối *Clinical Color Quarantine Rule*: không dùng màu xanh lá/vàng/đỏ cho các trạng thái tiến độ kỹ năng tĩnh trên A1, A1.1, A1.3 (chỉ dùng than chì và xanh Cobalt).
   - Hàng kỹ năng đang khoá (`"Khoá"`) trên A1.1 (`76:357`) và bước lộ trình đang khoá trên A1 (`76:233`, `76:277`) đặt `opacity: 1` trên nền chìm `--color-bg-subtle` (`#ECEAE4`) kèm chữ `--color-text-secondary` (`#3E4C59`, đạt **7.33:1**) thay vì giảm mờ `opacity` làm tụt tương phản chữ xuống dưới `4.5:1`.
2. **Thay toàn bộ ký tự glyph Unicode bằng SVG & phần tử ngữ nghĩa:**
   - Thay dấu `"‹"` ở nút quay lại đầu màn bằng icon SVG `chevron-left` nét `2.2px`.
   - Thay chuỗi ký tự `"●●●"`, `"●●○"`, `"●○○"` trên A1.1 (`76:314`, `76:357`) bằng dải 3 chấm tròn CSS thuần (`aria-hidden="true"`) đi kèm nhãn chữ `"Đạt"`, `2/3`, `1/3` bọc `.tnum`.
   - Thay dấu `"✓"` ở `"Đã xác nhận"` (A1.1) và `"●"` ở `"Đang chọn"` (A1.3 Cấp 3 `76:451`) bằng icon SVG `check` và `dot` chuẩn của Gói 0.
   - Chuyển các dòng gạch đầu dòng `"• …"` trên A1, A1.2 thành thẻ ngữ nghĩa `<ul>` / `<li>` với chấm tròn CSS Cobalt, và danh sách bước `"1. … 5. …"` trên A1.3 Cấp 2 (`76:433`) thành `<ol>` ngữ nghĩa.
3. **Vùng chạm trợ năng `≥ 44×44px`:**
   - Thanh 3 viên thuốc chọn biến thể (`Người lớn`, `Trẻ em`, `Đuối nước`) trên A1 CPR (`76:238` trong Figma cao `34px`) được nâng lên `min-height: 44px` để đạt chuẩn vùng chạm tối thiểu `44×44px` của `AGENTS.md`.
   - Nút `"Nghe lời hướng dẫn"` (`91:680`...) dùng `Button` `secondary` cao `48px` kèm icon loa SVG nét đơn `2px`.
4. **Hình minh hoạ trên 9 trạng thái A1.2 (`js/screens/goi2/skill-illustrations.js`):**
   - 3 trạng thái camera chấm (`ep-dung-nhip`, `dat-tay`, `dat-khan`) dùng trực tiếp `createIllustration` của Gói 0 (`h1-ep-tim-len.svg` / `h1-ep-tim-xuong.svg`, `h2-dat-tay.svg`, `h3-cam-mau.svg`); bấm `"Nghe lời hướng dẫn"` trên `ep-dung-nhip` phát lời đọc `vi-VN` đồng thời diễn hoạt 2 pha lên/xuống ở nhịp `110 lần/phút` (khớp `2026-11-15-hinh-huong-dan-design.md`).
   - 6 trạng thái tự xác nhận (`ngua-dau-nang-cam`, `kiem-tra-phan-ung`, `goi-115`, `thoi-2-hoi`, `dat-them-khan`, `5-hoi-thoi-dau` — trong `mvp-app.json` là khung chữ nhật placeholder ảnh bitmap) được vẽ bằng vector SVG thuần biến `tokens.css`, bám sát từng yêu cầu giải phẫu tại `docs/specs/2026-11-15-hinh-huong-dan-design.md` (cổ nạn nhân để trống, hai ngón nâng dưới xương cằm, bàn tay trên trán/bịt mũi, đường nhìn nét đứt xuống ngực, điện thoại bật loa ngoài cạnh đầu, khăn mới đặt chồng lên khăn cũ).

---

## 3. Chữ Chưa Có Nguồn Figma Trực Tiếp

- **Trên toàn bộ 15 trạng thái màn hình chụp chuẩn theo `?state=`:** **Không có** (100% tiêu đề, phụ đề, danh sách điểm chính, lỗi hay gặp, chú thích minh hoạ và nhãn nút đều lấy nguyên văn từ `mvp-app.json`).
- **Các biến thể động khi chạy thực tế trên ứng dụng:**
  1. **Nút chính trên A1 khi đổi tiến độ / biến thể:** Ghép theo đúng mẫu có thật của Figma `76:301` (`"Bắt đầu cấp 1"`) và `76:264` (`"Tập tiếp cấp 2"`): `"Bắt đầu cấp 1|2|3"` khi `pct === 0`, `"Tập tiếp cấp 1|2|3"` khi đã bắt đầu (`pct > 0`).
  2. **Dòng phụ đề trên A1.1 & A1.3 Cấp 2 cho biến thể Người lớn, Trẻ em và Cầm máu:** Ghép từ tên biến thể chuẩn trong `steps.js` và mẫu `76:318` / `76:437`: `"CPR · Người lớn"`, `"CPR · Trẻ em"`, `"CPR · Người lớn · khoảng 6 phút"`, `"CPR · Trẻ em · khoảng 6 phút"`, `"Cầm máu · khoảng 5 phút"`; thứ tự bước Cấp 2 của Người lớn/Trẻ em và Cầm máu lấy nguyên văn từ Phụ lục Spec và `web/app/js/session/steps.js`.
  3. **Hai thẻ kỹ năng camera tiếp theo của Cầm máu (`ep-long-ban-tay`, `giu-ep-60-giay`) khi mở khoá động từ A1.1:** Figma mới vẽ thẻ `dat-khan` (`111:905`), nên hai thẻ tiếp theo tái sử dụng bố cục `111:905` cùng câu điều kiện đạt nguyên văn từ bảng Phụ lục Cầm máu của Spec (`"Một lần đạt: một lòng bàn tay ép thẳng xuống khăn, giữ 5 giây. Cần 3 lần đạt liên tiếp."` và `"Một lần đạt: giữ 60 giây không nhấc tay. Cần 3 lần đạt liên tiếp."`).
  4. **A1.3 Cấp 3 khi chưa có lượt chấm điểm nào (`bestScore === null`) hoặc mở từ Cầm máu:** Hiển thị `"Chưa có điểm. Đạt khi từ 80 điểm và không có lỗi nguy hiểm nào."`; với Cầm máu hiển thị tình huống nguyên văn từ Phụ lục Spec (`"Đứt tay vì dao trong bếp, máu chảy nhiều"`).

---

## 4. Đề Xuất Cho Gói 0

Không chỉnh sửa bất kỳ tệp nào của Gói 0, Gói 0b, Gói 1, Gói 3 hay Gói 4. Ghi nhận 3 đề xuất cho bước tích hợp chung:

1. **Bổ sung 5 hình vector SVG kỹ năng tự xác nhận (`H10`, `H15`, `H16`, `H17`, `H18`) từ `js/screens/goi2/skill-illustrations.js` vào `js/components/illustration.js`:** Để thư viện `Illustration/*` của Gói 0 bao phủ trọn vẹn cả 9 trạng thái A1.2.
2. **Bổ sung icon `chevron-left` và `speaker` vào `js/components/icons.js`:** Hiện cả Gói 2 (`js/screens/goi2/shared.js`) và Gói 3 (`js/screens/goi3/shared.js`) đều đang tự khai báo `createChevronLeftIcon` cục bộ để không sửa Gói 0.
3. **Đồng bộ tên tham số `skill` / `skillId` và `cap` / `level` trong `goi3/shared.js` (`pickSessionFlowParams`):** Gói 2 truyền đầy đủ `{ module, cap, variant, skill }` sang `b1-dao-cu` theo đúng đề bài Việc 11, đồng thời ghi `sessionConfig` (`{ module, variant, level: cap, skillId: skill }`) vào `store.setRuntime("sessionConfig", ...)` để B6 đọc được ngay cả khi `pickSessionFlowParams` của Gói 3 chỉ lọc khoá `skillId`. Ở nhánh gộp, `pickSessionFlowParams` có thể thêm `"skill"` vào `allowedKeys` để đồng nhất cả trên URL lẫn runtime.

---

## 5. Kết Quả Kiểm Tra Tự Động, Trợ Năng & `impeccable detect`

- **Kiểm thử tự động (`cd web && npm test && npm run test:app`):**
  - `npm test` (`web/vision`): **14 / 14 đạt**.
  - `npm run test:app` (`web/app/test/*.test.mjs`, gồm `goi2-module-skills.test.mjs`): **35 / 35 đạt** (kiểm tra đủ 15 trạng thái Gói 2, điều kiện mở khoá Cấp 2 khi camera đạt 3 lần liên tiếp + tự xác nhận đủ trong cùng biến thể, điều kiện mở Cấp 3 khi đạt Cấp 2 một lần, truyền đúng `{ module, cap, variant, skill }` sang `b1-dao-cu` kể cả chế độ `"Ngẫu nhiên"`, và nút `"Tôi đã làm được"` lưu vào `store` qua `setProgress` không mở camera).
- **Vùng chạm, bố cục & Nhãn trợ năng (đo thực tế trên Chrome Headless `390×844`):**
  - 100% nút bấm và phần tử điều khiển trên cả 15 trạng thái đạt kích thước `≥ 44×44px`, `0` phần tử thiếu nhãn trợ năng, toàn bộ 15 màn vừa khít khung `390×844`, `0` lỗi console / mạng.
- **Kết quả `impeccable detect` (`v4.9.1`):**
  - Quét tĩnh mã nguồn Gói 2 (`impeccable.cmd detect --json web/app/css/screens/goi2.css web/app/js/screens/goi2 web/app/js/fixtures/goi2.js`): **`[]`** (`0 errors, 0 warnings, 0 advisories`).
  - Quét kết xuất trình duyệt thực tế (`--viewport 390x844`) trên toàn bộ `15/15` đường dẫn `index.html?frame=0#/<id>?state=<state>` của Gói 2: **`[]`** (`0 errors, 0 warnings, 0 advisories` trên cả 15 trạng thái; `scrollHeight = 844/844`, `smallTargets = 0`, `unnamed = 0`).
