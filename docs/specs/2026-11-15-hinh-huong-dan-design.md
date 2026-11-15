# First AIde: hình hướng dẫn cho prototype (Vòng 2)

2026-11-15 · Han · Thiết kế ngắn, bổ sung cho `2026-11-14-ui-ux-mvp-design.md`.

## Ý định

Giám khảo Vòng 2 (phỏng vấn tuần 1 tháng 12/2026) mở prototype Figma cần hình dung ngay người tập làm gì và app chấm gì. Hiện các màn chính chỉ có 7 hình nét đơn giản (`Pictogram`), chưa cho thấy động tác. Việc này thay hình ở vài màn chính bằng hình hướng dẫn đúng kỹ thuật, và cho thẻ ép tim chuyển động.

## Mục tiêu, không làm, phản mục tiêu

- **Mục tiêu:** 5 màn chính có hình đúng kỹ thuật, cùng phong cách với bộ màn; thẻ ép tim có chuyển động khi bấm prototype.
- **Không làm:** đủ bộ hình cho mọi kỹ năng; video; ảnh chụp; hình cho web giảng viên.
- **Phản mục tiêu:** hình sai động tác (tay đặt lệch, khuỷu gập, tay không chồng nhau). Hình đẹp mà sai còn tệ hơn không có hình.

## Ràng buộc

- Vẽ đơn giản, không dùng ảnh hay video của bên thứ ba (spec MVP mục 8).
- Màu lấy từ biến của bộ chuẩn (than chì, cobalt, nền kem). Xanh/vàng/đỏ chỉ dùng cho chấm điểm, không dùng trong hình.
- Nội dung chuyên môn vẫn là bản nháp chờ cố vấn y tế; hình theo Phụ lục của spec MVP và hướng dẫn AHA cho người không chuyên.

## Các cách đã cân nhắc

| Cách | Đánh đổi | Kết quả |
|---|---|---|
| 1. Sinh ảnh AI | Trông thật, nhanh; hay vẽ sai tay, khó giữ một phong cách, lệch tông | Bỏ |
| 2. Hình vector phẳng dựng trong Figma | Đúng từng chi tiết, hợp tông, Vinh dùng lại được; kém "ảnh thật" | **Chọn** |
| 3. Cách 2 + Smart Animate | Có chuyển động gần hoạt hình; tốn thêm | **Chọn cho riêng thẻ ép tim** |

Han chọn cách 2, kèm chuyển động ở thẻ ép tim (15/11).

## Đã quyết

### Các hình

| # | Màn | Hình phải cho thấy |
|---|---|---|
| H1 | A1.2 thẻ kỹ năng "Ép đúng nhịp" (CPR) | Người tập quỳ cạnh nạn nhân nằm ngửa; gót bàn tay đặt giữa ngực, nửa dưới xương ức; tay kia chồng lên, các ngón đan nhau và nhấc khỏi ngực; hai khuỷu thẳng; vai thẳng phía trên hai tay. **Có chuyển động** |
| H2 | A1.2 thẻ kỹ năng "Đặt tay đúng chỗ" (CPR) | Cận ngực: vị trí đặt tay giữa ngực trên đường nối hai núm vú, gót bàn tay, ngón đan |
| H3 | A1.2 thẻ kỹ năng "Ép bằng lòng bàn tay" (Cầm máu) | Người ngồi cạnh bàn; khăn che dấu "vết thương" trên cẳng tay; hai lòng bàn tay chồng lên khăn, ép thẳng xuống |
| H4 | B2 Đặt máy (CPR) | Nhìn từ trên xuống: người tập, búp bê/gối, điện thoại ngang trên chân máy, chéo 45° phía bên người tập, cách khoảng 2 m, cao ngang thắt lưng; khung camera thấy trọn người tập và búp bê |
| H5 | B1 Chọn đạo cụ | 4 hình nhỏ cùng nét: manikin, gối, thú bông, khăn |

### Chuyển động thẻ ép tim (H1)

- 2 khung: tay ở trên (ngực nở hết) và tay ép xuống (ngực lún, có mũi tên xuống).
- Smart Animate, tự chuyển sau thời gian chờ, lặp liên tục. Một chu kỳ khoảng 0,55 giây, tức khoảng 110 lần/phút, giữa khoảng 100–120.
- Dưới hình có nhịp chữ "110 lần/phút".

### Cách làm và kiểm

- Bản đầu sinh bằng công cụ hình vector của Figma, sau đó sửa tay các chi tiết trong bảng trên. Mỗi hình là một thành phần trong trang "Design system" (`Illustration/...`) rồi đặt vào màn bằng instance.
- Mỗi hình được đối chiếu với cột "phải cho thấy" trước khi đặt vào màn; Han duyệt bằng ảnh chụp; ghi nhãn "chờ cố vấn y tế" trong ghi chú cạnh khung (ngoài khung).

## Để người làm tự quyết

- Bố cục hình trong thẻ, cỡ hình, độ dày nét.
- Màu da và trang phục trung tính, trong các biến có sẵn. *(đề xuất của Claude)*
- H4 vẽ cho người thuận tay phải; bản tay trái để sau. *(đề xuất của Claude)*

## Thực tế khi dựng (15/11)

- Thành phần trên trang Design system: `Illustration/Ép tim` (110:53, hai biến thể `pha=lên`/`pha=xuống`, tự đổi sau 0,275 s bằng Smart Animate), `Illustration/Đặt tay` (110:921), `Illustration/Cầm máu` (110:922), `Illustration/Đặt máy CPR` (110:923), `Illustration/Đạo cụ` (111:1054, `kind=manikin|gối|thú bông|khăn|áo`).
- Thêm hai biến màu cho hình: `color/illustration/skin` #E8C4A8 và `color/illustration/prop` #D9DDE3. Bộ biến cũ không có màu da và màu đạo cụ.
- Hai khung mới: `A1.2 CPR · Đặt tay đúng chỗ` (111:818) và `A1.2 Cầm máu · Đặt khăn đúng chỗ` (111:905). Hàng tương ứng ở A1.1 CPR và A1.1 Cầm máu giờ mở hai khung này; nút "Tập kỹ năng này" của thẻ cầm máu sang B1 Cầm máu.
- H3 vẽ **một** lòng bàn tay ép lên khăn. Phụ lục ghi "hai tay chồng lên khăn", nhưng vết thương ở trên cẳng tay của chính người tập nên chỉ còn một tay rảnh. Han chốt 15/11: ép **một tay**; đã sửa Phụ lục spec MVP và chữ ở A1.1, B7 Cầm máu (còn chờ cố vấn y tế).
- B2 Cầm máu giữ hình nét cũ (spec chỉ yêu cầu H4 cho CPR).
- H3 bản sinh đầu bị lỗi (cẳng tay cong thành vòng, bàn tay ép lơ lửng). Đã vẽ lại tay, khăn và mũi tên bằng hình khối đơn giản: cẳng tay nằm thẳng trên bàn, khăn trên cẳng tay, một lòng bàn tay áp lên khăn. Người, ghế, bàn giữ từ bản sinh.
- Các instance hình trong màn dùng `rescale` (co cả độ dày nét) thay vì `resize`.

### Lần làm lại (15/11, theo Han: "sai quá nhiều, giữ một phong cách")

- Sinh lại H1–H4 bằng AI, mọi lệnh dùng chung một đoạn phong cách: nét viền graphite #1F2933 đều 3 px, mảng màu phẳng, không bóng đổ, người không vẽ mặt, tóc ngắn sẫm, áo cộc tay graphite, da #E8C4A8, đạo cụ và đồ đạc xám nhạt #D9DDE3, nhấn cobalt #1F5FD1, nền trong suốt, không chữ.
- Mỗi hình sinh 2 bản, chấm theo bảng "phải cho thấy", giữ bản đạt; H2 sinh thêm 2 bản vì cả hai bản đầu vẽ tay dựng đứng như chắp tay. Bỏ phần vẽ tay của lần trước để hình chỉ còn một phong cách.
- Hình mới thay vào đúng các thành phần cũ (giữ ID), nên các màn tự cập nhật. H1 vẫn hai pha lặp 0,275 s.
- Cần Han soi: H2 hai bàn tay hơi lệch phải so với chấm giữa ngực; H4 máy ở phía trước bên phải người tập, đối diện qua gối.
- H5 (biểu tượng đạo cụ) giữ nguyên: cùng nét graphite, nền xám nhạt, nhấn cobalt.

### Lần làm lại thứ hai (15/11): tự vẽ SVG, bỏ hình Figma AI

Han: "không dùng figma để vẽ, tự sinh ảnh rồi sửa đến khi cùng phong cách và đúng". Hình H1–H5 giờ là SVG viết tay, nguồn ở `design/illustrations/` (`h1-ep-tim-len.svg`, `h1-ep-tim-xuong.svg`, `h2-dat-tay.svg`, `h3-cam-mau.svg`, `h4-dat-may.svg`, `h5-*.svg`). Hình Figma AI đã bị thay hết.

Quy tắc phong cách chung:
- Chi là "ống" bo tròn: nét viền #1F2933 rộng hơn 6px, nét màu đè lên trên.
- Hình khác viền #1F2933 3px, màu phẳng, không bóng, người không vẽ mặt, tóc tối.
- Màu: da #E8C4A8 (chi phía xa #D3AE92), áo #1F2933, quần #5B636D, đạo cụ #D9DDE3, nhấn #1F5FD1.

Đưa vào Figma bằng `createNodeFromSvg` vào đúng các component cũ (110:8/110:9, 110:921, 110:922, 110:923, 111:1049–111:1053), nên các instance trên màn và chuyển động H1 giữ nguyên. Màu được gắn biến; thêm biến `color/illustration/skin-shade` (117:6). Vùng nhìn camera H4 dùng opacity của node. Sửa SVG thì nhập lại theo cách này, không vẽ trong Figma.

### Lần làm lại thứ ba (15/11): ảnh Codex thay SVG tự vẽ

Han thấy SVG tự vẽ H3 sai tỉ lệ (tay quá dài, bàn ngang mặt ghế), nên tạo lại cả bộ bằng Codex theo một khối prompt phong cách chung. Ảnh gốc đã xử lý ở `design/illustrations/codex/` (PNG nền trong suốt): xoá nền, cắt sát nội dung; H2 dùng bản thứ ba (gót tay nằm trên xương ức) và cắt vùng ngực; H3 cắt bỏ phần chân dưới để vừa thẻ 2:1; H4 lật ngang để điện thoại ở phía trước bên phải người tập, khớp chữ "bên phải bạn". Trong mỗi component, nội dung là một hình chữ nhật "ảnh" tô ảnh kiểu FIT. SVG cũ trong `design/illustrations/` không còn dùng.

H1 có đủ hai pha (`h1-ep-tim-len.png`, `h1-ep-tim-xuong.png`), cắt cùng một khung để hai ảnh khớp nhau khi đổi qua lại. Vì là ảnh bitmap, Smart Animate chỉ đổi mờ giữa hai ảnh chứ không trượt từng phần; ở nhịp 0,275 giây vẫn đọc được là đang ép lên xuống.

## Đợt hai: H6–H18 (Codex)

Đã soát 13 ảnh Codex theo `design/illustrations/codex/prompts.md`, rồi xử lý như đợt đầu (tách nền, cắt sát, rộng tối đa 1100px).

Đã đưa vào Figma 8 ảnh. Mỗi ô "minh hoạ" giờ là một hình chữ nhật "ảnh" (FIT), bên dưới vẫn giữ dòng chú thích:

| Hình | Màn | Ô |
|---|---|---|
| H6 camera xem bạn tập | A0 Chào 1/3 | 76:8 |
| H7 loa đọc lời nhắc | A0 Chào 2/3 | 76:21 |
| H8 video không rời máy | A0 Chào 3/3 | 76:34 |
| H9 camera chỉ nhìn tư thế | A0c Quyền camera | 76:73 |
| H11 chưa có buổi tập | A2 · trống | 77:210 |
| H12 quét QR web giảng viên | A3.4 Mở chế độ trạm | 77:475 |
| H13 đặt máy cầm máu | B2 Đặt máy – Cầm máu | 79:71 |
| H14 xoay ngang | B3 Xoay ngang | 79:115 |

Với H7, đã xoá mũi tên lên cạnh gối. Prompt không yêu cầu mũi tên này, và nó dễ bị đọc nhầm thành "nhấc tay".

H16 (gọi 115) và H18 (đặt thêm khăn) đạt yêu cầu. Hai ảnh đã lưu trong repo nhưng chưa có màn để gắn vào.

Ba hình phải làm lại vì sai về y khoa, nên chưa đưa vào Figma:

- **H10 ngửa đầu nâng cằm:** một ngón tay chọc vào chỗ nối cằm với cổ, không phải hai ngón nâng xương cằm. Đầu manikin cũng chưa ngửa. Ô A1.2 (76:417) vẫn để trống.
- **H15 kiểm tra phản ứng:** bàn tay gần đặt giữa ngực chứ không đặt lên vai. Đường nét đứt lại đi ra từ miệng, trông như đang thổi hơi.
- **H17 thổi ngạt:** bàn tay bên trán che mất mặt manikin, ngón tay đặt trên cổ, không thấy được thao tác bịt mũi và ngậm kín miệng.

### Bản làm lại H10, H15, H17

- **H10:** đạt. Tay đặt phẳng trên trán, hai ngón nâng xương cằm từ dưới lên, cổ để trống, đầu đã ngửa. Ảnh đã gắn vào ô A1.2 (76:417, hình chữ nhật 145:742).
- **H15:** đạt. Hai tay đặt trên hai vai. Đường nhìn nét đứt bắt đầu ở khoảng một phần ba trên của mặt, tức ngang tầm mắt, và kết thúc ở giữa ngực, có ba vạch nhỏ. Chưa có màn nào để gắn.
- **H17:** đạt. Bàn tay trên trán bịt mũi bằng ngón cái và ngón trỏ, hai ngón tay kia nâng cằm từ dưới lên, mặt người tập úp kín miệng manikin, mũi tên chỉ ngực phồng lên. Chưa có màn nào để gắn.

Cả ba ảnh vẫn là bản nháp về y khoa, chờ cố vấn duyệt.

### Màn cho H15–H18

Tạo 4 màn mới bằng cách nhân bản mẫu A1.2 Kỹ năng tự xác nhận (76:413). Các màn nằm ở hàng A3 trong section "A · App học viên", tại các ô trống x = 2940–4350:

| Màn | Node | Hình | Ba điểm chính (bản nháp) |
|---|---|---|---|
| A1.2 CPR · Kiểm tra phản ứng | 149:741 | H15 | Vỗ nhẹ hai vai và gọi to · Nhìn ngực không quá 10 giây · Không đáp, không thở bình thường: gọi 115 |
| A1.2 CPR · Gọi 115 | 149:763 | H16 | Gọi 115 và bật loa ngoài · Nói rõ địa chỉ và tình trạng nạn nhân · Đặt máy cạnh đầu, bắt đầu ép tim ngay |
| A1.2 CPR · Thổi 2 hơi | 149:785 | H17 | Ngửa đầu nâng cằm, bịt mũi nạn nhân · Ngậm kín miệng, thổi đều khoảng 1 giây · Thấy ngực phồng lên là đủ một hơi |
| A1.2 Cầm máu · Đặt thêm khăn | 149:807 | H18 | Không bỏ khăn cũ ra · Đặt khăn mới chồng lên trên · Ép thẳng xuống bằng lòng bàn tay, giữ tiếp |
| A1.2 CPR đuối nước · 5 hơi thổi đầu | 151:753 | H17 | Ngửa đầu nâng cằm, bịt mũi nạn nhân · Thổi 5 hơi, mỗi hơi khoảng 1 giây · Ngực phồng mỗi hơi, xong thì ép tim |

Kỹ năng "5 hơi thổi đầu" chỉ có ở biến thể đuối nước. Màn này nhân bản từ màn "Thổi 2 hơi", dùng chung hình H17, đặt ở (4820, 4360); section A được nới rộng thêm để chứa nó. Lời trong các màn này là bản nháp theo AHA/ILCOR, chờ cố vấn y khoa duyệt.
