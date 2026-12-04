# AIdRight: thiết kế UI/UX cho MVP

Ngày: 14/11/2026. Thay cho `docs/specs/2026-11-10-ui-ux-design.md` (bản Vòng 1). Các **luật hành vi trong phiên tập** của bản đó vẫn giữ nguyên, xem mục 6.

Đi kèm: `docs/specs/2026-11-14-huong-c-design.md` (hướng sản phẩm đã duyệt). Bản phác trong trình duyệt nằm ở `.superpowers/brainstorm/` (không commit), bản cuối là `ia-detail-v2.html`.

## 1. Ý định và lý do

Han thấy bộ màn hiện tại (Figma, trang "Vòng 1 – v2 (12/11)") không ổn ở 5 điểm:
- Luồng không rõ ràng.
- Phối màu không phù hợp.
- Làm quá sơ sài.
- Các chức năng chính chưa có gì.
- Không rõ giao diện hoạt động ra sao.

Bộ màn đó được làm cho một app đuối nước có một module. Hướng C (đã duyệt 14/11) đổi thành app sơ cứu nhiều module, mỗi module 3 cấp, có chế độ lớp học và web cho giảng viên.

Vì vậy làm lại từ đầu cho bản MVP:
- Dựng một bộ chuẩn thiết kế (design system) trên Figma.
- Vẽ đủ mọi màn từ bộ chuẩn đó.
- Bàn giao cho Vinh code sau.

Han muốn bản thiết kế chi tiết, không sơ sài: mỗi màn phải ghi rõ có gì, bấm được gì, ở trạng thái nào.

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu**
- Ba kiểu người dùng đều biết mình đang ở đâu và bước tiếp theo là gì:
  - Người tự tập.
  - Học viên ở trạm trong lớp.
  - Giảng viên.
- Vinh code được mà không phải đoán. Mỗi màn có nội dung, trạng thái, hành vi và nhãn đợt code.
- Đợt 1 đủ để chạy đợt thí điểm có nhóm đối chứng vào tháng 3/2027.
- Đọc được từ 2 m khi đang tập. Người lớn tuổi và người chưa biết sơ cứu cũng dùng được.

**Không làm**
- Không vẽ lại luồng Vòng 1 (demo đuối nước trên web cho hồ sơ 25/11). Vinh làm tiếp phần đó theo bản cũ.
- Không cấp chứng chỉ. Chỉ có "bản ghi luyện tập".
- Không đo độ sâu ép tim.

**Phản mục tiêu** (vẽ đẹp nhưng vẫn coi là hỏng)
- App trông như công cụ dùng khi cấp cứu thật.
- Màn kết quả hoặc thẻ chia sẻ đọc lên giống chứng chỉ.
- Bài kiểm tra trong đợt thí điểm lại dạy người làm bài, làm hỏng số liệu.
- Trong phiên tập, người tập phải chạy lại chạm vào máy cách 2 m.
- Giao diện kiểu trò chơi làm giảng viên hay Chữ thập đỏ thấy không nghiêm túc.

## 3. Ràng buộc

- **Thời gian code:** theo spec hướng C, MVP làm từ cuối 12/2026 đến 2/2027, khoảng 10 tuần, gần như một người code (Vinh). Thí điểm tháng 3/2027.
- **Thiết bị:** điện thoại nằm ngang trên chân máy, cách khoảng 2 m. Trong phiên tập, giọng nói là kênh chính.
- **Quyền riêng tư:**
  - Video xử lý trên máy.
  - Ra khỏi máy chỉ có tên hiển thị, mã lớp và kết quả từng lượt (chỉ số).
  - Học sinh dưới 18 tuổi dùng mã số và phải có nhà trường và phụ huynh đồng ý.
- **Âm thanh:** dùng file ghi sẵn. Giọng đọc của trình duyệt hay hệ điều hành chỉ để chạy thử.
- **Màu trạng thái** giữ cố định, không dùng cho việc khác:

  | Trạng thái | Màu |
  |---|---|
  | Đúng | #22C55E |
  | Cảnh báo | #F59E0B |
  | Lỗi nguy hiểm | #EF4444 |

- **Công cụ:**
  - Figma Design `0R6q7yDNWMyeBdWrxbrrhP` và FigJam `OCWGUog4AvmS1hbgvsUYEa`, tài khoản mới từ 12/11.
  - Video, tài liệu của bên thứ ba không đưa vào repo.

## 4. Các cách đã cân nhắc

**Hướng hình ảnh** (Han chọn trên bản phác)

| Hướng | Mô tả | Kết quả |
|---|---|---|
| A · Tin cậy | Xanh dương đậm | Không chọn |
| B · Huấn luyện viên thể thao | Nền tối, tím điện, chuỗi ngày, khoá/mở cấp | Lấy một phần độ năng động |
| C · Ấm áp | Nền kem, tím than, cam đất | Chọn, kèm chút năng động của B |
| C1 / C2 | Hai mức pha C với B | Han thấy **tím không hợp**, cần chuyên nghiệp hơn |
| 1 · Xanh than + cam đất | | Không chọn |
| 2 · Xanh dầu + vàng cát | | Không chọn |
| **3 · Than chì + xanh cobalt** | | **Chọn** |

Phần năng động giữ lại:
- Thẻ "Tiếp tục".
- Lộ trình cấp có khoá/mở.
- Thanh tiến độ.

Bỏ 🔥. Chuỗi tuần tập chỉ còn là một dòng chữ trong tab Tiến độ.

**Cách tổ chức app**

Bản đầu chia 4 tab và có cổng "Giảng viên" ngay màn đầu. Sau khi một agent thiết kế review độc lập, đổi thành:
- 3 tab: Tập · Tiến độ · Cá nhân.
- Màn đầu vào thẳng chế độ tự tập. Chế độ trạm mở bằng cách quét QR.

**Cách làm**

Chỉ có một cách hợp lý là làm trên Figma: đã có file sẵn, và Vinh code từ Figma.
- Dựng bộ chuẩn bằng code lúc này thì chưa ai dùng.
- Phác HTML thì không bàn giao được.

**Phạm vi** (Han chốt)

Vẽ đủ mọi màn, chia hai đợt code:
- **Đợt 1:** xong trước thí điểm.
- **Đợt 2:** vẽ sẵn, code sau thí điểm.

## 5. Những gì đã quyết

### 5.1 Bộ chuẩn thiết kế

**Màu thương hiệu** (phối 3)

| Vai trò | Màu |
|---|---|
| Than chì: chữ chính, khung, nút phụ | #1F2933 |
| Xanh cobalt: nút chính, tiến độ, mục đang chọn | #1F5FD1 |
| Cobalt nhạt (nền nhấn) | #E3ECFB |
| Chữ trên nền cobalt nhạt | #16449A |
| Nền app | #F8F7F4 |
| Thẻ | #FFFFFF |
| Viền | #E1DED7 |
| Chữ phụ (đạt 4.5:1 trên nền trắng) | #5B636D |
| Nền phiên tập | #12171D |

**Màu trạng thái:** như mục 3.

**Chữ:** Be Vietnam Pro (dự phòng Inter). Theo cỡ chữ của hệ điều hành. Trong phiên tập (khung 844×390) dùng cỡ chữ của bản cũ:

| Thành phần | Cỡ chữ |
|---|---|
| Lời nhắc | 52px |
| Số lần ép | 72px |
| Số nhịp | 48px |
| Thanh trên | 20px |
| Chữ phụ | ≥ 14px |

**Nguyên tắc giữ từ bản cũ:**
- Đọc được từ 2 m.
- Giọng nói là kênh chính, mỗi câu nói hiện kèm thành chữ.
- Màn ngang khi tập, dọc ở menu.
- Trạng thái luôn có ký hiệu (● ▲ ✗ ✓) và chữ, không chỉ dựa vào màu.

**Nguyên tắc mới:**
- **Rảnh tay tuyệt đối trong phiên:** không có thao tác bắt buộc chạm máy.
- **Chữ cho người tập:**

  | Không viết | Viết |
  |---|---|
  | "lỗi chết người" | "lỗi nguy hiểm" |
  | "manikin" | "búp bê tập CPR" |
  | "CPR" ở lần đầu xuất hiện | "Hồi sinh tim phổi (CPR)" |
  | "dải 100–120" | "100–120 lần/phút" |

  Không dùng từ nội bộ như "bản chấm", "bộ nhận diện". "Chế độ trạm" chỉ dùng với giảng viên.

**Thành phần cần có trong thư viện Figma:**
- Nút (chính, phụ, chữ, nguy hiểm).
- Thẻ, gồm thẻ chính "Tiếp tục" và thẻ module.
- Lộ trình cấp (xong / đang làm / khoá, có chữ).
- Thanh tiến độ.
- Ô trạng thái (đúng / cảnh báo / lỗi nguy hiểm / chưa chấm / không thấy).
- Danh sách và dòng lịch sử.
- Thanh dưới 3 tab.
- Thanh trên của phiên tập.
- Vòng nhịp.
- Bộ đếm lần ép và hơi thổi.
- Lớp phủ lỗi nguy hiểm.
- Ô điều kiện căn chỉnh.
- Ô tên ở trạm.
- Thẻ trạm trên web.
- Bảng và lưới học viên trên web.
- Ô nhập, ô chọn, hộp thoại xác nhận.

Mỗi thành phần có biến thể theo trạng thái.

### 5.2 Sơ đồ toàn bộ

```
Lần đầu mở app
└─ Chào (3 trang) → Thông báo an toàn → Trang chủ   (xin quyền camera lúc tập lần đầu)
   └─ link nhỏ "Bạn là giảng viên? Mở chế độ trạm"

App học viên — thanh dưới 3 tab
├─ Tập ──── Trang chủ ── Chi tiết module ─┬─ Cấp 1: danh sách kỹ năng ── Thẻ kỹ năng
│                                         ├─ Cấp 2: quy trình có nhắc
│                                         └─ Cấp 3: chọn tình huống
├─ Tiến độ ─ Lịch sử phiên ── Chi tiết phiên · (đợt 2: tổng quan, lỗi hay mắc, lịch ôn)
└─ Cá nhân ─ Cài đặt phiên tập · Quyền riêng tư · Mở chế độ trạm · Trợ giúp & an toàn

Mọi phiên tập (dùng chung, cấu hình theo module)
└─ Chọn đạo cụ → Đặt máy + thử loa → Xoay ngang → (Tải bộ nhận diện) → Căn chỉnh
   → Thẻ mục tiêu/tình huống → Đếm ngược → Phiên tập → Kết quả

Chế độ trạm
└─ Quét QR → Thiết lập trạm → "Ai tập lượt này?" → Lượt tập → Kết quả ngắn / "Đã ghi lại" → màn chờ

Web giảng viên
└─ Đăng nhập → Lớp ── Tạo/sửa lớp · Buổi học · Học viên · Phiếu đồng ý · Xuất
                └─ (đợt 2: Tổng quan · Bản đồ nhiệt · Ôn lại · Tổ chức)
```

### 5.3 Danh sách màn

Nhãn: **Đ1** là đợt 1, **Đ2** là đợt 2. Một gạch đầu dòng có ghi "(Đ2)" là phần đó làm ở đợt 2, dù màn thuộc Đ1.

#### A · App học viên (điện thoại, dọc)

**A0 Chào + an toàn (Đ1)**
- 3 trang: camera xem bạn tập → sửa ngay bằng giọng nói → video không rời máy.
- Thông báo an toàn, bấm "Tôi hiểu" mới qua. Nội dung:
  - Đây là công cụ luyện tập.
  - Cấp cứu thật thì gọi 115.
  - Không ép tim lên người thật.
  - Tập trên gối thì chưa đo được độ sâu.
- Sau đó vào thẳng Trang chủ, kèm link nhỏ "Bạn là giảng viên? Mở chế độ trạm".
- (Đ2) Bài xếp cấp cho người đã học sơ cứu: một tình huống cấp 3, đạt thì mở thẳng cấp 3.

**A0c Quyền camera (Đ1)**
- Giải thích trước khi hỏi, hỏi lúc tập lần đầu.
- Bị từ chối thì hướng dẫn bật lại trong cài đặt máy, có nút "Thử lại".

**Trang chủ, tab Tập (Đ1)**, từ trên xuống:
1. Lời chào và một câu mời tập ngắn.
2. **Thẻ chính.** App tự chọn theo thứ tự ưu tiên:
   1. Đến hạn ôn.
   2. Đang học dở (module + cấp + %).
   3. Người mới: "Bắt đầu với CPR cấp 1".

   Thẻ luôn có thời gian ước tính và nút "Tập ngay". Ở đợt 1 chưa có nhắc ôn, nên chỉ có hai trường hợp sau.
3. **Module:** CPR, Cầm máu, và mục "Sắp có" (Tư thế nằm nghiêng an toàn, Hóc dị vật).
   - Mỗi module hiện % tiến độ và trạng thái bằng chữ.
   - Cầm máu không bị khoá sau CPR.
4. ~~Lần tập gần nhất~~ *(bỏ ngày 17/11)*. Kết quả và lỗi chính của lần tập trước nằm thành một dòng trong thẻ chính khi thẻ là bài đang học dở, ví dụ "Lần trước chưa đạt: tay rời ngực 4 lần". Lần trước đạt, hoặc thẻ là bài khác, thì không hiện dòng này. Xem lại đầy đủ ở tab Tiến độ.

**A1 Chi tiết module (Đ1)**
- Khi nào dùng (một câu).
- Chọn biến thể: người lớn / trẻ em / đuối nước. % tiến độ tính riêng cho từng biến thể.
- Lộ trình 3 cấp, điều kiện mở ghi bằng chữ.
- Mục "Lỗi người Việt hay mắc": dốc ngược, vác chạy, nhét vật vào miệng…
- Đạo cụ cần và đồ thay thế.
- Nguồn quy trình (AHA/ILCOR 2025), cố vấn đã duyệt, ngày duyệt.

**A1.1 Cấp 1: danh sách kỹ năng (Đ1)**
- **Kỹ năng camera chấm** (đặt tay, ép đúng nhịp; cầm máu: giữ ép đủ lâu): hiện số lần đạt liên tiếp, ●●○ là 2/3.
- **Kỹ năng tự xác nhận** (gọi 115, ngửa đầu nâng cằm, thổi ngạt): là thẻ "xem mẫu rồi xác nhận", không tính luật 3 lần liên tiếp.
- Biến thể đuối nước có thêm kỹ năng "5 hơi thổi đầu".

**A1.2 Thẻ kỹ năng (Đ1)**
- Hình minh hoạ tĩnh và lời đọc. (Đ2) Hoạt hình.
- 3 điểm chính và lỗi hay gặp.
- Nút "Tập kỹ năng này", hoặc "Tôi đã làm được" với kỹ năng tự xác nhận.

**A1.3 Cấp 2 / Cấp 3 (Đ1)**
- Cấp 2: các bước của quy trình và lời nhắc sẽ nghe.
- Cấp 3:
  - Chọn tình huống hoặc "Ngẫu nhiên".
  - Có tính điểm, ghi rõ "không có nhắc".
  - Hiện điểm cao nhất đã đạt.

**A2 Tiến độ (Đ1)**
- Lịch sử phiên theo ngày, lọc theo module. Mỗi dòng: module · cấp · đạt / chưa / gián đoạn · số lỗi.
- Bấm vào một dòng thì mở màn kết quả của phiên đó.
- Ghi rõ "chỉ lưu trên máy này".
- Trạng thái trống: "Chưa có buổi tập nào", kèm nút bắt đầu.
- (Đ2) Tổng quan: số buổi, tổng phút, "3 tuần liên tiếp có tập" bằng chữ thường.
- (Đ2) Top 3 lỗi hay mắc, mỗi lỗi có nút tập lại.
- (Đ2) Biểu đồ nhịp và % thời gian trong 100–120 lần/phút.
- (Đ2) Lịch ôn từng module.

**A3.1 Cài đặt phiên tập (Đ1)**
- Âm lượng lời nhắc.
- Tiếng bíp giữ nhịp bật/tắt.
- Khung xương trên camera bật/tắt.
- Tay thuận.
- Tải sẵn bộ nhận diện để tập không cần mạng.
- (Đ2) Nhắc ôn: bật/tắt, giờ nhắc. Chu kỳ cố định 3 tuần.

**A3.2 Quyền riêng tư (Đ1)**
- Video xử lý trên máy.
- Những gì gửi về lớp khi tập ở trạm.
- Xoá toàn bộ lịch sử trên máy.
- Không có ô đồng ý nghiên cứu ở đây. Việc đó quản lý ở D8.

**A3.3 Trợ giúp & an toàn (Đ1)**
- Không còn thẻ "Gặp cấp cứu thật? Gọi 115" trong màn. Gọi 115 chỉ nằm ở nút nổi trên Trang chủ (xem "Nút nổi gọi 115" bên dưới).
- Xem lại thông báo an toàn, hướng dẫn đặt máy, câu hỏi thường gặp.
- Báo lỗi qua email, không gửi video.
- Nguồn quy trình, cố vấn y tế, phiên bản app.

**Nút nổi gọi 115 (Đ1)** *(đổi ngày 17/11, thay thẻ 115 trong A3.3)*
- Nút tròn 64 ở góc dưới bên phải, nền trắng có bóng nhẹ, bên trong là logo gọi cấp cứu: ống nghe đỏ (`status/danger`) cạnh bong bóng xám có chữ thập đỏ. Không có chữ trên nút; tên cho trình đọc màn hình là "Gọi 115".
- Cách mép phải 16, cách thanh tab 16.
- Chỉ có ở Trang chủ (cả 3 trạng thái).
- Không có ở mọi màn khác: Tiến độ, Cá nhân, Trợ giúp & an toàn, phiên tập, căn chỉnh, đặt máy, kết quả, chế độ trạm. Trong phiên đã có bước luyện "Gọi 115", lại đang ép tim nên dễ chạm nhầm.
- Bấm vào thì mở hộp xác nhận "Gọi 115 ngay bây giờ?" (Huỷ / Gọi 115). Chỉ nút trong hộp mới gọi.
- Danh sách cuộn phải chừa khoảng trống dưới cùng (khoảng 84) để nút không che dòng cuối.
- Figma: component `FAB/Gọi 115`, overlay `A3.3 · hộp gọi 115 (overlay)`.

**A3.4 Mở chế độ trạm (Đ1)**
- Quét QR trên web giảng viên, xem C1.

**A4 Vào lớp trên máy riêng (Đ2)**
- Mỗi học viên có mã riêng, không chọn tên từ danh sách.
- Trang chủ có thẻ "Bài của lớp" kèm hạn.

#### B · Phần chung cho mọi phiên tập

Mỗi module có một bộ cấu hình chuẩn bị riêng: đạo cụ, cách đặt máy, điều kiện căn chỉnh.

**B1 Chọn đạo cụ (Đ1)**
- CPR: búp bê tập CPR / gối / thú bông.
- Cầm máu: khăn trên tay mình.
- Nhớ lựa chọn lần trước.
- Ghi rõ cách chấm đổi theo đạo cụ, ví dụ trên gối thì không chấm độ sâu.

**B2 Đặt máy + thử loa (Đ1)**
- Hình minh hoạ theo module và tay thuận. CPR: chéo 45°, cao ngang thắt lưng, khoảng 2 m.
- Nút "Đã đặt xong · thử loa": phát tiếng bíp, mở khoá âm thanh trên iPhone.
- Nhắc khi iPhone đang để im lặng hoặc âm lượng quá nhỏ.
- Nhắc cắm sạc khi pin dưới 30%.

**B3 Xoay ngang + tải bộ nhận diện (Đ1)**
- Lần đầu tải khoảng 9 MB.
- Lỗi mạng thì hiện "Thử lại".

**B4 Căn chỉnh (Đ1)**
- Điều kiện theo module:
  - CPR: thấy vai, đủ sáng. *(sửa 04/12, Owner duyệt: bỏ "đạo cụ trong khung" vì bộ nhận diện chưa nhận ra gối/búp bê)*
  - Cầm máu: thấy hai tay và khăn.
- Mỗi điều kiện có ✓/✗ kèm chữ.
- Câu sửa bằng giọng nói, nhắc lại mỗi 6 giây.
- Đủ điều kiện liên tục 2 giây thì khoá vị trí.

**B5 Thẻ mục tiêu / tình huống (Đ1)**
- Cấp 1: mục tiêu.
- Cấp 2: các bước.
- Cấp 3: câu chuyện tình huống, đọc bằng giọng.
- Đếm ngược: CPR 5-4-3-2-1 rồi "Bắt đầu"; Cầm máu 3-2-1. *(sửa 04/12, Owner duyệt)*

**B6 Phiên tập (Đ1)**, màn ngang, nền tối.
- **Bố cục** *(sửa ngày 17/11)*:
  - Thanh trên: module · cấp · bước, thời gian đã tập.
  - Giữa màn: vòng nhịp bên trái (số nhịp, màu theo trạng thái nhịp) và **một** lời nhắc chữ to bên phải. Khi đúng hoặc tạm dừng, lời nhắc có biểu tượng đứng trước (✓ đúng, ‖ tạm dừng).
  - Cảnh báo (nhịp chậm/nhanh, tay rời ngực, máy nóng): dải màu hổ phách ở đáy màn, ngay trên viền tiến độ, ghi **tên lỗi** ("TAY RỜI NGỰC"). Lời nhắc to phía trên ghi **cách sửa** ("Giữ tay trên ngực"), chữ trắng, không lặp tên lỗi. Người tập sửa xong là dải ẩn ngay, không giữ lại, không có bước "đã sửa" cho cảnh báo; màn trở về trạng thái đúng nhịp. (Màn "đã sửa" chỉ dùng sau lỗi nguy hiểm.)
  - Mép dưới màn: viền tiến độ cao 6, chạy hết chiều ngang, chia 5 đoạn (xong: trắng · đang làm: xám · chưa: xám mờ). Bước 1–4 chia theo bước; bước ép tim chia theo chu kỳ, chỉ cập nhật khi xong một chu kỳ. Không có chữ.
  - Không hiện số lần ép, không đếm hơi thổi. Dải ở đáy chỉ có khi cảnh báo, không dùng cho trạng thái đúng hay đang đo.
  - Lỗi nguy hiểm vẫn dùng lớp phủ đỏ toàn màn (dừng phiên).
- **Theo cấp:**
  - Cấp 1: "đạt liên tiếp 2/3".
  - Cấp 2: danh sách bước.
  - Cấp 3: không nhắc, chỉ dừng khi gặp lỗi nguy hiểm.
- **Bước tự xác nhận trong cấp 2–3:**
  - Đọc lời nhắc, chờ 10 giây rồi tự sang bước sau.
  - Kết quả ghi "chưa chấm".
  - Khi camera chấm được thì thay cách này.
- **Trạng thái:** đúng · cảnh báo · lỗi nguy hiểm (phủ đỏ, dừng) · đã sửa · mất khung.
- **Tạm dừng:**
  - Bước ra khỏi khung quá 2 giây là tạm dừng; quay lại thì tiếp tục.
  - Quá 30 giây thì sang "Phiên đã dừng" (Tập tiếp / Thoát).
  - Nút tạm dừng nhỏ, chỉ dành cho ai đứng gần.

**B6x Phiên bị gián đoạn (Đ1)**
- Có cuộc gọi đến hoặc app chuyển sang chạy nền: ghi "gián đoạn", không tính "chưa đạt".
- Máy nóng hoặc tốc độ khung hình tụt: hiện "Máy đang nóng, tạm dừng một chút".
- Lưu tốc độ khung hình kèm kết quả.

**B7 Kết quả (Đ1)**
- Đạt / chưa đạt; cấp 3 có thêm điểm. Lỗi nguy hiểm đặt lên đầu.
- Từng bước: ✓ / ✗ / không thấy / chưa chấm.
- Chỉ số: nhịp trung bình, % trong 100–120 lần/phút, khoảng dừng dài nhất, số lần tay rời ngực, "độ sâu: chưa đo".
- Dòng thời gian các lỗi, so với lần trước.
- Gợi ý "Tập lại kỹ năng X", báo mở khoá cấp mới.
- Nút: Tập lại · Về module.

#### C · Chế độ trạm (máy dùng chung ở lớp)

**C1 Mở trạm (Đ1)**
- Quét QR trên màn Buổi học (D4), máy vào đúng lớp. QR có hạn dùng; hết hạn thì báo "Xin mã mới từ giảng viên".
- Chọn số trạm. Mỗi trạm tự lấy một tiếng bíp khác nhau, âm lượng mặc định thấp.
- Đặt PIN để thoát trạm.
- Nhắc cắm sạc và bật ghim màn hình.

**C2 Thiết lập trạm (Đ1)**
- Đặt máy và căn chỉnh một lần cho cả buổi, dùng lại B2–B4.

**C3 "Ai tập lượt này?" (Đ1)**
- Đầu màn: số trạm, lớp, bài giao (hoặc "Kiểm tra trước").
- **Lưới tên:**
  - Học sinh dưới 18 tuổi hiện mã số thay cho tên.
  - Có ô tìm.
  - Người đã xong có dấu ✓.
  - Lớp thí điểm có thêm dấu đồng ý nghiên cứu.
  - Người đang tập ở trạm khác thì mờ đi.
- "Tên chưa có": cho nhập tạm, giảng viên ghép sau ở D4.
- Lớp chưa có ai: "Giảng viên chưa thêm học viên".
- Trạng thái mạng và số kết quả chờ gửi.

**C4 Lượt tập (Đ1)**
- Kiểm tra căn chỉnh nhanh 2 giây rồi vào B6.
- Bài giao bỏ qua khoá cấp.
- Không thấy người quá 30 giây thì huỷ lượt, về C3.
- Trạm biết lượt nào là kiểm tra nhờ loại buổi học mà giảng viên đã bắt đầu ở D4 (xem D2.1).
- Bài kiểm tra trước, sau và sau 2 tuần:
  - Không có lời nhắc.
  - Dùng một tình huống cố định do quy trình thí điểm chọn (bản nháp: CPR cấp 3, tình huống đuối nước).
- *(Claude quyết)* Vì mục 7.1 còn chờ cố vấn, Figma vẽ cả hai bản của lỗi nguy hiểm khi kiểm tra: "dừng và sửa" và "chỉ ghi lại, chạy tiếp".

**C5 Kết quả ngắn (Đ1)**
- Lượt tập thường: 3 dòng (đạt chưa · lỗi chính · nên tập lại gì).
- **C5t, lượt kiểm tra:** chỉ hiện "Đã ghi lại. Cảm ơn bạn", không có chỉ số.
- Nút "Không phải tôi" để sửa khi chọn nhầm tên.
- Tự gửi kết quả; mất mạng thì lưu lại, gửi sau.
- Tự về C3 sau 15 giây.

**C6 Thoát trạm (Đ1)**
- Phải nhập PIN.
- Cảnh báo nếu còn kết quả chưa gửi.

#### D · Web giảng viên (máy tính)

Ở đợt 1, tài khoản giảng viên do đội tạo tay cho 2 đơn vị thí điểm.

**D0 Đăng nhập (Đ1)**
- Email và mật khẩu, có quên mật khẩu.
- (Đ2) Đơn vị đào tạo tự đăng ký.

**D2 Danh sách lớp (Đ1)**
- Mỗi lớp: tên, đơn vị, ngày, loại lớp, số học viên, % đạt.
- Lọc: đang mở / đã xong.

**D2.1 Chi tiết lớp (Đ1)** *(Claude thêm theo câu hỏi của agent kiểm tra)*
- Một lớp gồm nhiều **buổi học**. Mỗi buổi có một loại: Tập / Kiểm tra trước / Kiểm tra sau / Kiểm tra sau 2 tuần.
- **Lịch buổi học:**
  - Lớp thường chỉ có buổi Tập.
  - Lớp thí điểm – can thiệp có buổi Kiểm tra trước → các buổi Tập → Kiểm tra sau → Kiểm tra sau 2 tuần.
  - Lớp thí điểm – đối chứng chỉ có ba buổi kiểm tra, không có buổi Tập trên trạm (họ học bằng video hoặc tờ rơi ở ngoài app).
- **Màn này hiện:**
  - Danh sách buổi (ngày, loại, trạng thái).
  - Nút "Bắt đầu buổi" → D4.
  - Tab Học viên → D5.
  - Tab Phiếu đồng ý → D8.
  - Nút Xuất → D6.

**D3 Tạo / sửa lớp (Đ1)**
- Loại lớp: Thường / Thí điểm – can thiệp / Thí điểm – đối chứng.
- Lịch kiểm tra (lớp thí điểm): trước · sau · sau 2 tuần.
- Học viên: nhập tay hoặc dán danh sách. (Đ2) Tải lên từ Excel.
- **Học viên dưới 18 tuổi:**
  - Giảng viên chỉ nhập mã số (ví dụ "HS-07"). Máy chủ không bao giờ lưu tên.
  - Nhà trường tự giữ bảng đối chiếu mã ↔ tên trên giấy hoặc file của trường.
  - Web, trạm và file xuất đều chỉ hiện mã số. *(Đã có trong spec hướng C mục 4.5.)*
- Bài giao: module, cấp, đạo cụ.
- Số trạm.

**D4 Buổi học (Đ1)**
- QR mở trạm.
- Thẻ từng trạm: trực tuyến không, ai đang tập, kết quả chờ gửi. Làm mới mỗi 10 giây.
- Lưới học viên: chưa tập / đang tập / đạt / chưa đạt.
- Ghép "tên tạm" vào đúng học viên.

**D5 Chi tiết học viên (Đ1)**
- Các lượt tập, lỗi, cấp đạt, kết quả trước–sau.
- (Đ2) Ghi chú của giảng viên.

**D6 Xuất (Đ1)**
- Bản ghi luyện tập dạng Excel cho cả lớp, dùng cho hồ sơ Thông tư 19.
- Dữ liệu nghiên cứu đã ẩn danh, chia theo nhóm can thiệp / đối chứng.
- (Đ2) PDF từng người; bản đồ nhiệt học viên × lỗi.

**D8 Phiếu đồng ý (Đ1)** — nơi duy nhất ghi nhận đồng ý.
- Mẫu phiếu cho người lớn. Học sinh cần cả nhà trường và phụ huynh.
- Đánh dấu ai đã nộp. Chưa có phiếu thì trạm không ghi dữ liệu nghiên cứu.
- Rút đồng ý thì xoá dữ liệu nghiên cứu của người đó trên máy chủ.

**D1 Tổng quan, D7 Ôn lại, D9 Tổ chức (Đ2)**
- Tổng quan: việc cần làm (chưa đạt, đến hạn ôn, phiếu còn thiếu).
- Ôn lại: tạo buổi ôn từ lớp cũ.
- Tổ chức: mời giảng viên, danh sách thiết bị, phiên bản quy trình.

#### Không làm
- Thẻ chia sẻ kết quả và PDF tự xuất cho người tự tập: đọc lên giống chứng chỉ.
- Chọn giọng nam/nữ và tốc độ đọc: gấp đôi số file âm thanh phải ghi.
- 🔥 chuỗi tập.
- Thẻ đỏ "Gọi 115" chiếm chỗ trong nội dung Trang chủ. (Chỉ có nút nổi nhỏ, xem "Nút nổi gọi 115".)
- Nút "nhắc cả lớp" trên web.

### 5.4 Cách tổ chức file Figma

- **FigJam:** thêm trang "MVP – luồng (14/11)" với sơ đồ ở mục 5.2. Có một làn cho mỗi kiểu người dùng, đánh dấu Đ1/Đ2.
- **Figma Design, các trang mới:**

  | Trang | Nội dung |
  |---|---|
  | Design system | Biến (variables) và thành phần |
  | MVP – App học viên | Khu A |
  | MVP – Phiên tập | Khu B |
  | MVP – Trạm | Khu C |
  | MVP – Web giảng viên | Khu D |

- **Các trang cũ** đổi tên, thêm "– lưu trữ".
- **Khung (frame):**
  - Đặt tên theo mã màn, ví dụ `A1.1 Cấp 1 – danh sách kỹ năng`.
  - Có nhãn Đ1/Đ2.
  - Các trạng thái của một màn đặt cạnh nhau, ví dụ `B6 · lỗi nguy hiểm`.
- **Kích thước khung:**
  - App dọc 390×844.
  - Phiên tập ngang 844×390.
  - Web 1440×900.
- **Prototype bấm được** (Han yêu cầu 14/11). Các khung được nối bằng tương tác Figma, mỗi luồng có một điểm bắt đầu (flow starting point):
  1. Lần đầu mở app → Trang chủ.
  2. Tự tập CPR cấp 1 → kết quả.
  3. Tự tập Cầm máu cấp 1 → kết quả.
  4. Phiên tập có lỗi nguy hiểm → đã sửa → kết quả chưa đạt.
  5. Trạm: mở trạm → chọn tên → lượt tập → kết quả ngắn → người tiếp theo.
  6. Trạm: lượt kiểm tra → "Đã ghi lại".
  7. Web: đăng nhập → tạo lớp thí điểm → bắt đầu buổi → bảng buổi học → xuất.

  Nút nào trên khung cũng phải dẫn tới đâu đó, hoặc ghi "chưa nối (Đ2)". Các trạng thái trong phiên chạy tự động (sau một khoảng chờ) để xem như đang tập thật.

**Thực tế khi dựng (15/11)**, khác với bảng trang ở trên:
- Ba khu A, B, C nằm chung một trang `MVP – App (A · B · C)`, chia bằng 3 section. Lý do: prototype của Figma không nối được giữa các trang, mà luồng tự tập và luồng trạm đi qua cả ba khu.
- Web giảng viên vẫn ở trang riêng `MVP – Web giảng viên`.
- Thêm khung `C4 Lượt tập · đang ép` (bản sao của `B6 CPR · đúng nhịp`) để luồng trạm có màn phiên tập riêng dẫn về C5.
- B5 (mục tiêu, tình huống, đếm ngược) vẽ ngang, vì đến sau bước xoay ngang máy.
- Màn dọc có nội dung dài thì cao hơn 844 px (cuộn dọc).
- Nút có tác dụng ngay trên màn (Tạo mã mới, Tải Excel, Đánh dấu đã nộp, Nghe lời hướng dẫn) không dẫn đi đâu; lớp của nút mang tên "… · ở lại màn này".

**Sửa sau lần review độc lập cuối (15/11)**
- **Màn trạm vẽ ngang.** Máy ở trạm nằm ngang trên chân máy suốt buổi, nên C3, C4 · huỷ lượt, C5, C5t, C6 đều là 844×390. Chỉ C1 và C2 (giảng viên cầm máy để thiết lập) còn dọc.
- **Dải trạng thái.** Mỗi màn B6 có một dải ở đáy, chữ 48 px kèm ký hiệu vẽ (✓, ▲, ✕, ‖): ĐÚNG NHỊP, CHẬM – ÉP NHANH HƠN, TAY RỜI NGỰC, TẠM DỪNG… Người tập đọc được trạng thái từ 2 m mà không cần phân biệt màu.
- **Kết quả có bản ngang trước.** Thêm `B7 Tóm tắt · đạt (ngang)` và `B7 Tóm tắt · chưa đạt (ngang)`; người tập cầm máy lên mới xem bản chi tiết dọc.
- **Màu chỉ dùng để chấm.** "Chưa đạt" trên web dùng vàng, không dùng đỏ. Trạng thái không phải chấm điểm (đang chạy, đã nộp, trực tuyến) dùng màu trung tính hoặc cobalt.
- **Ghi chú của người vẽ nằm ngoài khung.** Nhãn Đ1/Đ2 và các dòng "bản nháp", "Đ2 thêm…" đặt phía trên khung, không còn trong giao diện.
- **Thao tác xoá có bước xác nhận.** Thêm `A3.2 · xác nhận xoá` và `D8 · xác nhận rút đồng ý`.
- **Khung thêm theo spec:** `C3 · học viên dưới 18` (lưới mã số), `D8 · lớp dưới 18` (hai cột phiếu: nhà trường, phụ huynh), công tắc "Lớp có học viên dưới 18 tuổi" ở D3.
- **Thành phần mới:** `Session/StatusBand`, `Logo`, `Pictogram` (7 hình nét), `QR`; thanh tab có biểu tượng; kiểu chữ `Session/Countdown` 200 px cho số đếm ngược.

### 5.4b Liên kết Figma

**File**
- Bộ chuẩn thiết kế: https://www.figma.com/design/0R6q7yDNWMyeBdWrxbrrhP/?node-id=71-2
- App (A · B · C): https://www.figma.com/design/0R6q7yDNWMyeBdWrxbrrhP/?node-id=71-3
- Web giảng viên: https://www.figma.com/design/0R6q7yDNWMyeBdWrxbrrhP/?node-id=71-6
- Sơ đồ luồng (FigJam): https://www.figma.com/board/OCWGUog4AvmS1hbgvsUYEa

**Prototype bấm được** (mỗi link mở thẳng một luồng)

| Luồng | Bắt đầu ở khung | Link |
|---|---|---|
| 1 Lần đầu mở app | `A0 Chào – 1/3` | https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=76-6&starting-point-node-id=76-6 |
| 2 Tự tập CPR cấp 1 | `Trang chủ · đang học` | https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=76-146&starting-point-node-id=76-146 |
| 3 Tự tập Cầm máu cấp 1 | `A1 Cầm máu` | https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=76-277&starting-point-node-id=76-277 |
| 4 Phiên có lỗi nguy hiểm | `B5 Tình huống cấp 3` | https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=80-148&starting-point-node-id=80-148 |
| 5 Trạm – lượt tập | `A3.4 Mở chế độ trạm` | https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=77-471&starting-point-node-id=77-471 |
| 6 Trạm – lượt kiểm tra | `C3 · lớp thí điểm` | https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=92-725&starting-point-node-id=92-725 |
| 7 Web – lớp thí điểm | `D0 Đăng nhập` | https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=83-6&starting-point-node-id=83-6 |

Cách xem: mở link, bấm vào nút trên màn. Trong phiên tập, các trạng thái tự chuyển sau 1,5–3,5 giây.

### 5.5 Nền tảng

Han bảo "bắt đầu làm" ngày 15/11 mà không chọn khác, nên dùng đề xuất của Claude:
- MVP là **app cài đặt cho Android và iOS**, một bộ giao diện chung.
- Trạm ở lớp dùng **điện thoại**; không vẽ khung máy tính bảng.
- Web giảng viên chạy trên trình duyệt máy tính.

Hệ quả cho thiết kế:
- Thành phần trung tính, không theo riêng iOS hay Android.
- Màn xin quyền có hai bản hướng dẫn bật lại: một cho iOS, một cho Android.
- Quét QR bằng camera ngay trong app.

Vinh tự chọn công nghệ để làm app.

## 6. Luật hành vi giữ nguyên từ bản 10/11

Lấy nguyên mục "Luật hành vi v2" của `2026-11-10-ui-ux-design.md`:
- Căn chỉnh.
- Các bước trong phiên.
- Ép tim: thang nhịp 80–140, làm mượt, độ trễ đổi trạng thái, tiếng bíp 110 lần/phút.
- Lỗi và tạm dừng.
- Kết quả.
- Chạy trên trình duyệt điện thoại.

Có ba chỗ thay đổi:
- Gọi 115 trong phiên vẫn tự sang bước sau 5 giây.
- Bước ra khỏi khung là tạm dừng (theo B6).
- Trên màn người tập thấy, thay chữ "lỗi chết người" bằng "lỗi nguy hiểm". Trong tài liệu kỹ thuật vẫn dùng tên cũ.

## 7. Còn mở

1. **Lỗi nguy hiểm trong bài kiểm tra** (trước, sau, sau 2 tuần): dừng lại sửa như khi tập, hay chỉ ghi lại? Dừng lại thì bài kiểm tra thành buổi học. Cần cố vấn y tế quyết, rồi ghi vào quy trình thí điểm.
2. **Camera có chấm được ngửa đầu nâng cằm và thổi ngạt không?** Phụ thuộc phần thị giác máy tính của Han. Chưa chấm được thì dùng cách "chờ 10 giây, ghi chưa chấm".
3. **Âm thanh khi nhiều trạm chạy cùng phòng:** tiếng bíp riêng và âm lượng thấp đã đủ chưa? Thử ở buổi lớp đầu tiên.
4. **Nội dung chuyên môn ở Phụ lục** (kỹ năng, thứ tự bước, tình huống, ngưỡng đạt, lỗi nguy hiểm của CPR và Cầm máu):
   - Đây là bản nháp để vẽ màn. Cố vấn y tế phải duyệt trước khi code.
   - Han kiểm tra phần nào camera chấm được.
5. ~~Nền tảng~~: đã chốt, xem mục 5.5.

## 8. Để người làm tự quyết

- Bố cục chi tiết, khoảng cách, bo góc, đổ bóng trong khuôn khổ bộ chuẩn.
- Biểu tượng (dùng một bộ có sẵn, giấy phép mở).
- Hình minh hoạ đặt máy và kỹ năng: vẽ đơn giản, không dùng ảnh hay video của bên thứ ba.
- Chữ trong từng màn, theo quy tắc chữ ở mục 5.1.
- Tên biến và thành phần trong Figma.

## Phụ lục: nội dung chuyên môn bản nháp (chờ cố vấn y tế duyệt)

*(Claude soạn theo AHA/ILCOR cho người không chuyên và luồng đuối nước ở bản 10/11. Phần này có để vẽ đủ màn, chưa phải nội dung chính thức. Kỹ năng có dấu \* là camera chấm; còn lại người tập tự xác nhận, xem A1.1.)*

### CPR

**Biến thể:** Người lớn · Trẻ em (từ 1 tuổi đến dậy thì) · Đuối nước (mọi lứa tuổi). Tiến độ và mở khoá tính riêng từng biến thể.

**Cấp 1: kỹ năng**

| Kỹ năng | Người lớn | Trẻ em | Đuối nước | Một lần đạt |
|---|---|---|---|---|
| Kiểm tra phản ứng và nhịp thở | ✓ | ✓ | ✓ | Tự xác nhận |
| Gọi 115 | ✓ | ✓ | ✓ | Tự xác nhận |
| Đặt tay đúng chỗ\* | ✓ | ✓ (một hoặc hai tay) | ✓ | Giữ đúng vị trí 10 giây |
| Ép đúng nhịp\* | ✓ | ✓ | ✓ | 30 lần ép, ≥ 80% lần ép trong 100–120 lần/phút, tay không rời ngực |
| Ngửa đầu nâng cằm | ✓ | ✓ | ✓ | Tự xác nhận |
| Thổi 2 hơi | ✓ | ✓ | ✓ | Tự xác nhận |
| 5 hơi thổi đầu | | | ✓ | Tự xác nhận |

**Mở cấp**
- Cấp 2 mở khi kỹ năng camera chấm đạt 3 lần liên tiếp và kỹ năng tự xác nhận đã xác nhận, tất cả trong cùng biến thể.
- Cấp 3 mở khi đạt cấp 2 một lần.

**Cấp 2: thứ tự bước**

| Biến thể | Thứ tự |
|---|---|
| Người lớn | Kiểm tra phản ứng → Gọi 115 → 30 lần ép : 2 hơi thổi × 5 chu kỳ |
| Trẻ em | Như người lớn. Nếu chỉ có một mình và không thấy bé gục, làm 5 chu kỳ trước rồi mới gọi 115 *(chờ cố vấn)* |
| Đuối nước | Theo bản 10/11: Kiểm tra phản ứng → Gọi 115 → Ngửa đầu nâng cằm → 5 hơi thổi đầu → 30:2 × 5 chu kỳ |

**Cấp 3: tình huống**

| Biến thể | Tình huống |
|---|---|
| Người lớn | "Đồng nghiệp gục xuống ở văn phòng" |
| Trẻ em | "Bé 6 tuổi bất tỉnh ở nhà" |
| Đuối nước | "Bé vừa được vớt lên ở hồ bơi". Có tiếng hối thúc "dốc ngược cho nó ra nước đi!" |

**Chấm cấp 3**
- Thang 100 điểm, trừ theo lỗi.
- **Đạt** khi ≥ 80 điểm và không có lỗi nguy hiểm nào. Có lỗi nguy hiểm thì chưa đạt, dù đã sửa.

**Lỗi nguy hiểm** (dừng phiên, phủ đỏ)

| Lỗi | Áp dụng | Camera |
|---|---|---|
| Nhấc, vác, dốc ngược nạn nhân | Mọi biến thể, nổi bật nhất ở đuối nước | Đã có (`doll_lifted`) |
| Dừng ép quá 10 giây ngoài lúc thổi | Mọi biến thể | Có thể làm từ tín hiệu nhịp |
| Bỏ qua ép tim (không ép sau khi gọi 115) | Mọi biến thể | Có thể làm từ tín hiệu nhịp |

**Cảnh báo** (không dừng phiên)
- Nhịp ngoài 100–120 lần/phút.
- Tay rời ngực (đã có `hands_on_chest`).

### Cầm máu bằng ép trực tiếp

> **Cập nhật 04/12/2026 (Owner duyệt, [ADR-0007](../adr/0007-cam-mau-khong-dung-ai-d1.md)):** ở Đ1, Cầm máu **không dùng camera và không chấm bằng máy**. Camera 2D không đo được lực ép, vị trí vết thương hay khăn. Module là bài tập có hướng dẫn: từng bước tự xác nhận, bước giữ ép là đồng hồ đếm lên, hết giờ người tập trả lời câu hỏi "Bạn có nhấc tay hay mở khăn ra lần nào không?" ("Không" / "Có"). "Không" là đạt và mở cấp tiếp theo. Luồng chuẩn bị: B1 → B3 (chỉ xoay ngang) → B5 → B6, bỏ B2 và B4. B6 nền tối, không camera. B7 ghi "Tự đánh giá, app không chấm bằng camera". Các dòng có dấu ~~gạch~~ bên dưới không còn áp dụng ở Đ1.
>
> **Cập nhật tiếp 04/12/2026 (Owner duyệt, [kế hoạch mục 8](../plans/2026-12-04-cam-mau-khong-ai.md)):** bỏ câu tự đánh giá. Điện thoại nằm ngửa trên bàn, người tập phủ khăn mỏng lên màn hình rồi ép cả lòng bàn tay; app đo thời gian giữ ép và số lần nhấc tay bằng cảm ứng. Luồng B1 → B5 → B6 (bỏ B3). Nhấc tay: lời nhắc "Ép lại ngay, đừng mở khăn!", đồng hồ dừng, kết quả Chưa đạt. Chưa nhận tay sau 10 giây: "Máy chưa nhận tay bạn. Dùng khăn mỏng hơn hoặc ép trực tiếp lên màn hình." B7 ghi "Số lần nhấc tay" và "Đo bằng cảm ứng màn hình, không dùng camera." Các câu nói về "tự đánh giá" và "màn ngang" bên dưới thay bằng nội dung này.

**Bố trí**
- Người tập ngồi cạnh bàn, dán một mẩu băng dính lên cẳng tay làm "vết thương".
- ~~Máy đặt trên bàn hoặc chân máy, cách khoảng 1 m, màn ngang.~~ Máy để màn ngang ở chỗ người tập nhìn thấy đồng hồ.
- ~~Căn chỉnh: thấy hai tay, cẳng tay có dấu, khăn.~~ Không có bước căn chỉnh camera.

**Cấp 1: kỹ năng**

| Kỹ năng | Một lần đạt |
|---|---|
| Gọi 115 | Tự xác nhận |
| Đặt khăn đúng lên vết thương | Tự xác nhận (~~khăn che dấu băng dính, giữ 5 giây~~) |
| Ép bằng cả lòng bàn tay | Tự xác nhận (~~một lòng bàn tay ép thẳng xuống khăn, giữ 5 giây~~) |
| Giữ ép liên tục | Đồng hồ giữ 60 giây, hết giờ tự đánh giá không nhấc tay, không mở khăn (bài tập rút ngắn; ngoài đời ép ít nhất 10 phút) |
| Khăn thấm thì đặt thêm khăn, không bỏ khăn cũ | Tự xác nhận |

**Cấp 2**
- Thứ tự: Gọi 115 → Đặt khăn → Ép một lòng bàn tay → Giữ 2 phút → app báo "khăn đã thấm" → đặt thêm khăn, tiếp tục giữ.

**Cấp 3**
- Tình huống "Đứt tay vì dao trong bếp, máu chảy nhiều", giữ 3 phút.
- Có tiếng hối thúc thử phản xạ: "cho tôi xem vết thương nào!".
- ~~Chấm giống CPR cấp 3.~~ Không có điểm do máy chấm; đạt theo tự đánh giá như Cấp 1.

**Màn phiên tập** (thay cho vòng nhịp)
- Vòng đếm thời gian giữ: "Đã giữ 0:42 / 1:00".
- ~~Trạng thái tay trên khăn.~~
- Hết giờ: hộp tự đánh giá, ẩn nút Tạm dừng.

**Lỗi nguy hiểm**
- ~~Nhấc tay hoặc mở khăn ra xem trước khi hết giờ.~~ Chuyển thành câu tự đánh giá; trả lời "Có" thì chưa đạt.
- ~~Ép sai chỗ quá 5 giây.~~ Không đo.

**Cảnh báo**
- ~~Chỉ ép một tay.~~ Không đo.
