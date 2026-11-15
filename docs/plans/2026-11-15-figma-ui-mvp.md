# Figma UI/UX MVP: kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Mục tiêu:** dựng bộ chuẩn thiết kế, sơ đồ luồng, toàn bộ màn MVP (Đ1 + Đ2) và prototype bấm được trên Figma, đúng tài liệu thiết kế.

**Cách làm:**
- Làm trực tiếp trên Figma qua Figma MCP (`use_figma`, `get_metadata`, `get_screenshot`, `generate_diagram`).
- Thứ tự: biến (variables) và kiểu chữ → thành phần → màn hình (chỉ ghép từ thành phần, không tô màu tay) → nối prototype → rà lại.
- "Test" của mỗi việc là một đoạn script kiểm tra chạy bằng `use_figma`, cộng ảnh chụp bằng `get_screenshot`.

**Công cụ:**
- Figma Design `0R6q7yDNWMyeBdWrxbrrhP`, FigJam `OCWGUog4AvmS1hbgvsUYEa`.
- Skill: `figma:figma-use` (bắt buộc nạp trước mọi lệnh `use_figma`), `figma:figma-generate-library`, `figma:figma-generate-design`, `figma:figma-use-figjam`, `design:accessibility-review`, `design:ux-copy`, `design:design-critique`.

**Spec:** `docs/specs/2026-11-14-ui-ux-mvp-design.md`. Luật hành vi trong phiên lấy từ `docs/specs/2026-11-10-ui-ux-design.md`, mục "Luật hành vi v2".

## Ràng buộc chung

**Màu**

| Biến | Giá trị |
|---|---|
| `color/text/primary` | #1F2933 |
| `color/text/secondary` | #5B636D |
| `color/brand/cobalt` | #1F5FD1 |
| `color/brand/cobalt-soft` | #E3ECFB |
| `color/brand/cobalt-ink` | #16449A |
| `color/bg/app` | #F8F7F4 |
| `color/bg/card` | #FFFFFF |
| `color/border` | #E1DED7 |
| `color/session/bg` | #12171D |
| `color/session/text` | #FFFFFF |
| `color/session/text-secondary` | #AEB6C2 |
| `color/status/ok` | #22C55E |
| `color/status/warn` | #F59E0B |
| `color/status/danger` | #EF4444 |

- Ba màu trạng thái chỉ dùng cho trạng thái. Trạng thái luôn có ký hiệu (● ▲ ✗ ✓) và chữ đi kèm.

**Chữ**
- Font Be Vietnam Pro, dự phòng Inter.
- Cỡ chữ trong phiên (khung 844×390): lời nhắc 52, số lần ép 72, số nhịp 48, thanh trên 20, chữ phụ ≥ 14.

**Khung và đặt tên**
- Kích thước: app dọc 390×844, phiên tập ngang 844×390, web 1440×900.
- Tên khung bắt đầu bằng mã màn trong spec, ví dụ `A1.1 Cấp 1 – danh sách kỹ năng`. Trạng thái thêm sau dấu `·`, ví dụ `B6 · lỗi nguy hiểm`.
- Mỗi khung có nhãn `Đ1` hoặc `Đ2` ở góc trên.

**Chữ cho người tập**
- "lỗi nguy hiểm", không viết "lỗi chết người".
- "búp bê tập CPR", không viết "manikin".
- Lần đầu xuất hiện viết "Hồi sinh tim phổi (CPR)".
- Viết "100–120 lần/phút".
- Không có 🔥. Không có chữ "chứng nhận" hay "chứng chỉ".

**Nội dung**
- Nội dung chuyên môn lấy ở Phụ lục của spec, kèm nhãn nhỏ "Bản nháp – chờ cố vấn".
- Không dùng ảnh hay video của bên thứ ba. Hình minh hoạ vẽ đơn giản bằng vector.

**Cách làm trên Figma**
- Màu và khoảng cách trên màn phải gắn vào biến, không gõ mã hex trực tiếp.
- Các trang cũ giữ lại, đổi tên thêm "– lưu trữ", không xoá.

## Điểm cần soi khi review

1. **Chữ tiếng Việt dài làm vỡ khung.** Ví dụ "Thí điểm – đối chứng", hay tên tình huống ở 390 px. Mong đợi: xuống dòng gọn, không bị cắt, không chồng lên nhau. Kiểm ở Task 9: tìm text bị tràn khung cha.
2. **Đọc từ 2 m.** Mọi chữ trong khung 844×390 phải từ 14 px trở lên; lời nhắc 52 px; tương phản ≥ 4.5:1 trên `color/session/bg`. Kiểm ở Task 3 và Task 9.
3. **Màu trạng thái bị dùng làm màu trang trí.** Màu xanh lá, vàng, đỏ chỉ được xuất hiện trong thành phần trạng thái. Kiểm ở Task 9.
4. **Nút cụt trong prototype.** Mọi nút trên màn phải dẫn tới một màn khác, hoặc mang nhãn "chưa nối (Đ2)". Kiểm ở Task 8.
5. **Lượt kiểm tra lộ kết quả.** Khung C5t không được có chỉ số, gợi ý hay chữ "đạt". Kiểm ở Task 6.

---

### Task 1: Chuẩn bị file và sơ đồ luồng

**Tệp:**
- Figma Design: đổi tên trang `Vòng 1 – v2 (12/11)` thành `Vòng 1 – v2 (12/11) – lưu trữ`. Trang `v1 (10/11) – lưu trữ` giữ nguyên.
- Figma Design, tạo các trang: `Design system`, `MVP – App học viên`, `MVP – Phiên tập`, `MVP – Trạm`, `MVP – Web giảng viên`.
- FigJam: tạo trang `MVP – luồng (14/11)`.

**Đầu ra:**
- Các trang trên, đúng tên.
- Sơ đồ có 4 làn: Lần đầu · Tự tập · Trạm · Web giảng viên.

- [ ] **Bước 1:** Nạp skill `figma:figma-use` và `figma:figma-use-figjam`.
- [ ] **Bước 2:** Đổi tên và tạo trang bằng `use_figma`.
- [ ] **Bước 3: kiểm tra trang.** Chạy `get_metadata` trên file Design (không truyền nodeId). Mong đợi: có đủ 5 trang mới và 2 trang lưu trữ.
- [ ] **Bước 4:** Vẽ sơ đồ mục 5.2 của spec trên FigJam.
  - Mỗi ô ghi mã màn và tên.
  - Ô Đ2 có viền nét đứt.
  - Mũi tên theo đúng luồng.
- [ ] **Bước 5: kiểm tra sơ đồ.** Chụp `get_screenshot` trang FigJam. Mong đợi: đọc được, không có ô chồng lên nhau, đủ các mã A0, A0c, Trang chủ, A1, A1.1, A1.2, A1.3, A2, A3.1–A3.4, A4, B1–B7, B6x, C1–C6, C5t, D0, D2, D2.1, D3, D4, D5, D6, D8, D1/D7/D9.

### Task 2: Biến và kiểu chữ

**Tệp:** trang `Design system`.

**Đầu ra:**
- Bộ biến `Màu`: đủ các biến ở mục Ràng buộc chung, cộng `color/status/ok-ink` #04210F và `color/on-brand` #FFFFFF.
- Bộ biến `Kích thước`:
  - `space/4`, `space/8`, `space/12`, `space/16`, `space/24`, `space/32`.
  - `radius/8`, `radius/12`, `radius/16`, `radius/full` (999).
- Kiểu chữ:

  | Kiểu chữ | Cỡ (px) | Độ đậm |
  |---|---|---|
  | `Session/Count` | 72 | ExtraBold |
  | `Session/Prompt` | 52 | ExtraBold |
  | `Session/Rate` | 48 | Bold |
  | `Session/Bar` | 20 | SemiBold |
  | `Session/Small` | 14 | Medium |
  | `App/Title` | 24 | Bold |
  | `App/Heading` | 18 | SemiBold |
  | `App/Body` | 16 | Regular |
  | `App/Label` | 14 | SemiBold |
  | `App/Caption` | 13 | Regular |
  | `Web/Body` | 14 | Regular |

- Khung `Bảng màu và chữ` hiện tất cả biến và kiểu chữ trên.

- [ ] **Bước 1:** Nạp skill `figma:figma-generate-library`.
- [ ] **Bước 2: viết script kiểm tra trước.** Script đọc biến và kiểu chữ trong file, so với danh sách trên, in ra những biến/kiểu còn thiếu và những giá trị sai.
- [ ] **Bước 3: chạy để thấy sai.** Mong đợi: báo thiếu toàn bộ.
- [ ] **Bước 4:** Tạo biến và kiểu chữ. Nếu file không có Be Vietnam Pro thì dùng Inter và ghi lại quyết định đó.
- [ ] **Bước 5: chạy lại.** Mong đợi: "thiếu 0, sai 0".
- [ ] **Bước 6:** Dựng khung `Bảng màu và chữ`, chụp `get_screenshot`.

### Task 3: Thư viện thành phần

**Tệp:** trang `Design system`, khung `Thành phần`.

**Dùng:** biến và kiểu chữ của Task 2.

**Đầu ra:** các bộ thành phần sau, mỗi bộ có thuộc tính biến thể (variant property) như ghi.

| Thành phần | Biến thể |
|---|---|
| `Button` | `kind=primary\|secondary\|text\|danger`, `size=md\|lg` |
| `Card/Hero` | `type=review\|continue\|new` |
| `Card/Module` | `state=new\|progress\|done\|soon` |
| `LevelPath` | `level1..3 = done\|current\|locked`, có chữ điều kiện mở |
| `ProgressBar` | |
| `StatusChip` | `status=ok\|warn\|danger\|unscored\|unseen\|interrupted` |
| `ListRow/History` | |
| `TabBar` | `active=tap\|tiendo\|canhan` |
| `Session/TopBar` | |
| `Session/RateRing` | `state=measuring\|ok\|slow\|fast` |
| `Session/HoldTimer` | `state=ok\|lifted` |
| `Session/Counter` | `type=compress\|breath\|cycle` |
| `Session/DangerOverlay` | |
| `Setup/Condition` | `met=true\|false` |
| `Station/NameTile` | `state=default\|done\|busy\|consent-missing` |
| `Web/StationCard` | `state=online\|offline\|pending` |
| `Web/StudentCell` | `state=notyet\|active\|pass\|fail` |
| `Input`, `Select`, `Dialog`, `BadgeĐợt` | `BadgeĐợt`: `dot=1\|2` |

- [ ] **Bước 1: viết script kiểm tra trước.** Script liệt kê component set trên trang và so với bảng trên. Với mỗi thành phần, nó còn:
  - Báo mọi fill/stroke không gắn biến.
  - Báo mọi text dưới 14 px nằm trong thành phần `Session/*`.
- [ ] **Bước 2: chạy để thấy sai.** Mong đợi: báo thiếu toàn bộ.
- [ ] **Bước 3:** Dựng các thành phần, dùng auto layout.
- [ ] **Bước 4: chạy lại.** Mong đợi: thiếu 0, màu không gắn biến 0, chữ quá nhỏ 0.
- [ ] **Bước 5: kiểm tra tương phản.** Script tính tương phản WCAG cho các cặp chữ/nền dùng trong thành phần. Mong đợi: mọi cặp chữ thường ≥ 4.5:1, chữ ≥ 24 px ≥ 3:1. Cặp nào hỏng thì sửa biến, ghi lại thay đổi.
- [ ] **Bước 6:** Chụp `get_screenshot` khung `Thành phần`.

### Task 4: Khu A, app học viên

**Tệp:** trang `MVP – App học viên`, khung 390×844.

**Dùng:** thành phần của Task 3.

**Đầu ra:** các khung sau, đặt tên đúng như dưới.

| Màn | Khung |
|---|---|
| A0 | `A0 Chào – 1/3`, `A0 Chào – 2/3`, `A0 Chào – 3/3`, `A0 An toàn` |
| A0b | `A0b Xếp cấp` (Đ2) |
| A0c | `A0c Quyền camera`, `A0c · bị từ chối – iOS`, `A0c · bị từ chối – Android` |
| Trang chủ | `Trang chủ · người mới`, `Trang chủ · đang học`, `Trang chủ · đến hạn ôn` (Đ2) |
| A1 | `A1 CPR`, `A1 Cầm máu` |
| A1.1 | `A1.1 CPR – đuối nước`, `A1.1 Cầm máu` |
| A1.2 | `A1.2 Kỹ năng camera chấm`, `A1.2 Kỹ năng tự xác nhận` |
| A1.3 | `A1.3 Cấp 2`, `A1.3 Cấp 3` |
| A2 | `A2 Tiến độ`, `A2 · trống`, `A2 Tổng quan` (Đ2) |
| A3 | `A3 Cá nhân`, `A3.1 Cài đặt phiên tập`, `A3.2 Quyền riêng tư`, `A3.3 Trợ giúp & an toàn`, `A3.3 · xác nhận gọi 115`, `A3.4 Mở chế độ trạm` |
| A4 | `A4 Vào lớp` (Đ2) |

Nội dung từng khung lấy theo spec mục 5.3 khu A; nội dung chuyên môn lấy theo Phụ lục.

- [ ] **Bước 1:** Nạp skill `figma:figma-generate-design`.
- [ ] **Bước 2: viết script kiểm tra tên khung.** Script so tên khung trên trang với bảng trên. Với mỗi khung, nó còn báo:
  - Khung không có `BadgeĐợt`.
  - Fill không gắn biến.
  - Có chữ "chứng nhận", "chứng chỉ", "lỗi chết người", "manikin" hay "🔥".
- [ ] **Bước 3: chạy để thấy sai.**
- [ ] **Bước 4:** Dựng các khung, theo thứ tự xuất hiện trong luồng.
- [ ] **Bước 5: chạy lại.** Mong đợi: thiếu 0 và không vi phạm nào.
- [ ] **Bước 6:** Chụp `get_screenshot` 4 khung: `Trang chủ · đang học`, `A1 CPR`, `A1.1 CPR – đuối nước`, `A3.3 Trợ giúp & an toàn`. Soi tràn chữ.

### Task 5: Khu B, phần chung cho mọi phiên tập (CPR và cầm máu)

**Tệp:** trang `MVP – Phiên tập`.
- B1–B5 dọc 390×844, trừ B4 ngang.
- B6, B6x ngang 844×390.
- B7 dọc.

**Đầu ra:**

| Màn | Khung |
|---|---|
| B1 | `B1 Chọn đạo cụ – CPR`, `B1 Chọn đạo cụ – Cầm máu` |
| B2 | `B2 Đặt máy – CPR`, `B2 Đặt máy – Cầm máu`, `B2 · loa đang tắt`, `B2 · pin yếu` |
| B3 | `B3 Xoay ngang`, `B3 Tải bộ nhận diện`, `B3 · lỗi mạng` |
| B4 | `B4 Căn chỉnh · chưa đạt`, `B4 Căn chỉnh · đang khoá`, `B4 Căn chỉnh – Cầm máu` |
| B5 | `B5 Mục tiêu cấp 1`, `B5 Tình huống cấp 3`, `B5 Đếm ngược` |
| B6 CPR | `B6 CPR · đang đo`, `B6 CPR · đúng nhịp`, `B6 CPR · chậm`, `B6 CPR · tay rời ngực`, `B6 CPR · bước tự xác nhận`, `B6 CPR · thổi hơi`, `B6 · lỗi nguy hiểm`, `B6 · đã sửa`, `B6 · mất khung`, `B6 · đã dừng` |
| B6 cầm máu | `B6 Cầm máu · đang giữ`, `B6 Cầm máu · nhấc tay` |
| B6x | `B6x · gián đoạn`, `B6x · máy nóng` |
| B7 | `B7 Kết quả · đạt`, `B7 Kết quả · chưa đạt`, `B7 Kết quả – Cầm máu`, `B7 · gián đoạn` |

- [ ] **Bước 1:** Chạy lại script kiểm tra của Task 4 cho trang này, với bảng khung ở trên. Thêm luật: mọi text trong khung 844×390 phải ≥ 14 px. Chạy và thấy sai.
- [ ] **Bước 2:** Dựng các khung.
  - Lời nhắc, cỡ số và luật nhịp theo "Luật hành vi v2".
  - Câu thứ hai của lớp phủ lỗi nguy hiểm đổi theo bước.
- [ ] **Bước 3:** Chạy lại. Mong đợi: thiếu 0 và không vi phạm nào.
- [ ] **Bước 4:** Chụp `get_screenshot` 4 khung: `B6 CPR · đúng nhịp`, `B6 · lỗi nguy hiểm`, `B6 Cầm máu · đang giữ`, `B7 Kết quả · chưa đạt`. Xem ở kích thước gốc: lời nhắc và số phải đọc được.

### Task 6: Khu C, chế độ trạm

**Tệp:** trang `MVP – Trạm`. Khung dọc 390×844, riêng phiên tập dùng lại khung B6.

**Đầu ra:**

| Màn | Khung |
|---|---|
| C1 | `C1 Quét QR`, `C1 Chọn trạm + PIN`, `C1 · QR hết hạn` |
| C2 | `C2 Thiết lập trạm` |
| C3 | `C3 Ai tập lượt này?`, `C3 · lớp thí điểm`, `C3 · chưa có học viên`, `C3 · tên chưa có`, `C3 · xác nhận tên` |
| C4 | `C4 · huỷ lượt`, `C4 Kiểm tra · lỗi nguy hiểm – bản dừng`, `C4 Kiểm tra · lỗi nguy hiểm – bản chỉ ghi` |
| C5 | `C5 Kết quả ngắn`, `C5 · không phải tôi`, `C5t Đã ghi lại` |
| C6 | `C6 Thoát trạm`, `C6 · còn kết quả chưa gửi` |

- [ ] **Bước 1: viết script kiểm tra.**
  - Kiểm tên khung như Task 4.
  - Riêng `C5t Đã ghi lại`: không được chứa số, "%", "đạt", "lỗi", "tập lại".
  - Chạy và thấy sai.
- [ ] **Bước 2:** Dựng các khung.
- [ ] **Bước 3:** Chạy lại. Mong đợi: thiếu 0 và không vi phạm nào.
- [ ] **Bước 4:** Chụp `get_screenshot` 2 khung: `C3 · lớp thí điểm` và `C5t Đã ghi lại`.

### Task 7: Khu D, web giảng viên

**Tệp:** trang `MVP – Web giảng viên`, khung 1440×900, có thanh bên trái chung.

**Đầu ra:**

| Màn | Khung |
|---|---|
| D0 | `D0 Đăng nhập`, `D0 · quên mật khẩu` |
| D2 | `D2 Danh sách lớp`, `D2 · trống` |
| D2.1 | `D2.1 Chi tiết lớp – thí điểm can thiệp`, `D2.1 Chi tiết lớp – đối chứng` |
| D3 | `D3 Tạo lớp`, `D3 · có học viên dưới 18` |
| D4 | `D4 Buổi học · đang chạy`, `D4 · ghép tên tạm` |
| D5 | `D5 Học viên` |
| D6 | `D6 Xuất` |
| D8 | `D8 Phiếu đồng ý` |
| Đ2 | `D1 Tổng quan`, `D7 Ôn lại`, `D9 Tổ chức` |

- [ ] **Bước 1:** Viết script kiểm tra như Task 4. Thêm luật: khung `D3 · có học viên dưới 18` và `D4` không chứa tên người cạnh mã "HS-". Chạy và thấy sai.
- [ ] **Bước 2:** Dựng các khung.
- [ ] **Bước 3:** Chạy lại. Mong đợi: thiếu 0 và không vi phạm nào.
- [ ] **Bước 4:** Chụp `get_screenshot` 2 khung: `D2.1 Chi tiết lớp – thí điểm can thiệp` và `D4 Buổi học · đang chạy`.

### Task 8: Nối prototype

**Dùng:** mọi khung của Task 4–7.

**Đầu ra:** 7 điểm bắt đầu luồng (flow starting point), đặt tên đúng:
1. `1 Lần đầu mở app`
2. `2 Tự tập CPR cấp 1`
3. `3 Tự tập Cầm máu cấp 1`
4. `4 Phiên có lỗi nguy hiểm`
5. `5 Trạm – lượt tập`
6. `6 Trạm – lượt kiểm tra`
7. `7 Web – lớp thí điểm`

Đường đi của từng luồng theo spec mục 5.4.

Quy ước:
- Bấm nút thì chuyển màn kiểu Smart animate 200 ms.
- Trong phiên tập, các trạng thái tự chuyển bằng `After delay` 1500–3000 ms.
- Nút nào không nối thì đặt cạnh nó nhãn "chưa nối (Đ2)".

- [ ] **Bước 1: viết script kiểm tra.** Trên 4 trang MVP, script:
  - Đếm flow starting point và so với 7 tên trên.
  - Liệt kê mọi instance `Button`, `Card/*`, `TabBar`, `Station/NameTile` không có reaction và không có nhãn "chưa nối (Đ2)" bên cạnh.
  - Liệt kê reaction trỏ tới khung không tồn tại.
- [ ] **Bước 2: chạy để thấy sai.** Mong đợi: 0/7 luồng, nhiều nút cụt.
- [ ] **Bước 3:** Nối từng luồng bằng `use_figma`.
- [ ] **Bước 4: chạy lại.** Mong đợi: 7/7, nút cụt 0, reaction hỏng 0.
- [ ] **Bước 5:** Ghi link prototype của từng luồng (lấy node-id của khung bắt đầu) vào spec mục 5.4.

### Task 9: Rà lại và sửa

**Dùng:** toàn bộ file.

- [ ] **Bước 1:** Nạp skill `design:accessibility-review`, rồi chạy script toàn file:
  - Tương phản mọi cặp chữ/nền.
  - Chữ < 14 px trong khung ngang.
  - Text tràn khung cha (bounding box của text vượt khung cha, hoặc bị cắt khi khung có clip).
  - Màu `color/status/*` dùng ngoài `StatusChip`, `Session/*`, `Setup/Condition`, `Web/StudentCell`.

  Mong đợi lần đầu: có thể có vi phạm. Sửa đến khi tất cả bằng 0.
- [ ] **Bước 2:** Nạp `design:ux-copy`. Rà chữ toàn bộ màn theo quy tắc chữ trong spec mục 5.1, sửa ngay.
- [ ] **Bước 3:** Gửi một subagent mới làm review độc lập, dùng skill `design:design-critique`. Đầu vào: link file, spec, ảnh chụp các khung chính. Phân loại ý kiến: chặn / lớn sửa ngay; nhỏ ghi lại.
- [ ] **Bước 4:** Chạy lại các script của Task 2–8. Mong đợi: tất cả đều sạch.

### Task 10: Bàn giao

**Tệp:**
- Sửa `docs/specs/2026-11-14-ui-ux-mvp-design.md`: thêm mục "Liên kết Figma", gồm link từng trang và 7 luồng prototype.
- Figma: thêm khung `Đọc trước` ở đầu trang `Design system`, gồm:
  - Cách đọc nhãn Đ1/Đ2.
  - Quy tắc đặt tên.
  - Danh sách việc còn mở (mục 7 của spec).
  - Ghi chú "Nội dung chuyên môn là bản nháp".
- Bộ nhớ dự án: thêm một dòng về file Figma MVP.

- [ ] **Bước 1:** Nạp `figma:figma-spec`, tạo khung `Đọc trước`.
- [ ] **Bước 2:** Cập nhật spec và bộ nhớ.
- [ ] **Bước 3:** Chụp `get_screenshot` khung `Đọc trước`.
- [ ] **Bước 4:** Hỏi Han có commit các tệp trong `docs/` không. Không commit `.claude/` và `.superpowers/`.
