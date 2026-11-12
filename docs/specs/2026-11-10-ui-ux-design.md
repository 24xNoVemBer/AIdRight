# First AIde – Thiết kế UI/UX (Vòng 1 + khung MVP)

Ngày: 10/11/2026 · Cập nhật v2: 12/11/2026, sửa theo một review độc lập (22 vấn đề, 5 vấn đề chặn) và kết quả kill test 1.

## Bối cảnh và ràng buộc
- Người tập quỳ cạnh ngực búp bê, phía gần máy. Điện thoại nằm ngang trên chân máy, chéo 45° so với búp bê (nhìn từ trên xuống), cao ngang thắt lưng (0,8–1,2 m), cách khoảng 2 m (1,5–2,5 m).
- Vòng 1 (đến 25/11): web chạy trên điện thoại, module Đuối nước làm chắc + demo 1 lỗi Co giật.
- MVP: app di động (cá nhân + lớp học) và web quản lý cho tổ chức.
- Công cụ luyện tập, không dùng khi cấp cứu thật; luôn nhắc gọi 115.
- Video xử lý trên máy, không tải lên; web quản lý chỉ nhận điểm khớp + điểm số.

## Nguyên tắc
1. Đọc được từ 2 m: lời nhắc chữ rất lớn, màu trạng thái phủ toàn màn.
2. Giọng nói là kênh chính, màn hình là phụ. Mỗi câu nói được hiện kèm thành chữ.
3. Rảnh tay trong phiên tập: tự bắt đầu sau đếm ngược, tự kết thúc. Trong phiên không có thao tác nào bắt buộc chạm máy.
4. Lỗi chết người dừng phiên: phủ đỏ + giọng nhắc, chờ sửa mới tiếp.
5. Màn hình ngang khi tập, dọc ở menu.
6. Nói rõ giới hạn (thông báo an toàn ở màn đầu và kết quả).
7. Trạng thái không chỉ dựa vào màu: luôn có ký hiệu (● ▲ ✗ ✓) và chữ đi kèm.

## Ngôn ngữ màu
| Vai trò | Màu |
|---|---|
| Thương hiệu (xanh ngọc) | #0F9D8A |
| Đúng / trong dải | #22C55E |
| Cảnh báo | #F59E0B |
| Lỗi chết người | #EF4444 |
| Nền phiên tập (tối) | #0B1220 |
| Nền menu (sáng) | #F7FAF9 |

Font: Be Vietnam Pro (dự phòng Inter).

Cỡ chữ trong phiên tập (khung 844×390): lời nhắc 52px, số lần ép 72px, số nhịp 48px, thanh trên 20px, chữ phụ ≥ 14px.

## Luồng Vòng 1 (v2)
- F1 Lần đầu mở app: Chào + thông báo an toàn (chỉ lần đầu) → Xin quyền camera (không xin micro). Từ chối → 02b hướng dẫn bật lại → Thử lại. Chọn vai trò và mã lớp chuyển sang MVP.
- F2 Chọn tình huống: Đuối nước (sẵn sàng), Co giật (demo), khác (sắp có). Không có thanh tab ở Vòng 1.
- F3 Chuẩn bị: 04 Đặt máy → chạm "Đã đặt xong · thử loa" (phát tiếng bíp, đồng thời mở khóa âm thanh trên iPhone) → 04b Xoay ngang → 04c Tải bộ nhận diện → 05 Căn chỉnh → 05b Khóa vị trí.
- F4 Kịch bản: thẻ tình huống đọc bằng giọng → đếm ngược 3-2-1.
- F5 Phiên tập: 07a Kiểm tra phản ứng → 07b Gọi 115 → 07c Ngửa đầu nâng cằm → 07d 5 hơi thổi đầu → 07 Chu kỳ 30 ép : 2 thổi × 5. Nhánh: 08 cảnh báo, 08b mất khung, 09 lỗi chết người → 09b đã sửa, 11c phiên đã dừng. Kết thúc: 11a Hoàn thành.
- F6 Kết quả: 11 Chưa đạt / 11b Đạt. Nút "Tập lại" về thẳng căn chỉnh nhanh (bỏ màn 04).
- F7 Demo co giật: 10a chuẩn bị (2 người) → căn chỉnh → phiên → 10 lỗi vật vào miệng → 10b kết quả demo.

## Danh sách màn Vòng 1 (Figma, trang "Vòng 1 – v2 (12/11)")
| Khung | Màn | Hướng |
|---|---|---|
| 01 | Chào và an toàn | Dọc |
| 02 / 02b | Quyền camera / Chưa có quyền camera | Dọc |
| 03 | Chọn tình huống | Dọc |
| 04 / 04b | Đặt búp bê và điện thoại / Xoay ngang | Dọc |
| 04c | Đang tải bộ nhận diện | Ngang |
| 05 / 05b | Căn chỉnh – chưa đạt / đang khóa vị trí | Ngang |
| 06 | Kịch bản và đếm ngược | Ngang |
| 07a–07d | Bước 1–4: phản ứng, gọi 115, ngửa đầu, thổi 5 hơi | Ngang |
| 07 / 08 | Ép tim – đúng nhịp / cảnh báo | Ngang |
| 08b | Mất khung – tạm dừng | Ngang |
| 09 / 09b | Lỗi chết người / Đã sửa | Ngang |
| 10a / 10 / 10b | Co giật: chuẩn bị / lỗi / kết quả demo | Dọc / Ngang / Dọc |
| 11a / 11c | Hoàn thành / Phiên đã dừng | Ngang |
| 11 / 11b | Kết quả chưa đạt / đạt | Dọc |

Khung 00 (bảng màu), 12, 13 (MVP) giữ nguyên ở trang v1.

## Luật hành vi v2
Các số liệu dưới đây là giá trị khởi điểm, chỉnh sau buổi thử 19–20/11.

**Căn chỉnh (05, 05b)**
- Ba điều kiện: thấy vai và nửa người trên (cả hai vai), búp bê nằm trong khung xanh, đủ sáng. Phải thấy vai vì kill test 1 cho thấy quay cận hai tay làm sai số đo nhịp tăng lên 6 lần/phút.
- Điều kiện nào chưa đạt thì nói một câu sửa cụ thể, nhắc lại sau mỗi 6 giây nếu vẫn chưa đạt: "Lùi máy ra một chút, tôi chưa thấy vai bạn" / "Đặt búp bê vào khung xanh" / "Chỗ này hơi tối, bật thêm đèn".
- Đủ cả 3 điều kiện liên tục 2 giây thì khóa vùng búp bê (vùng này dùng để phát hiện nhấc búp bê), nói "Giữ nguyên… Đã khóa vị trí", rồi sang 06.

**Bước trong phiên (07a–07d)**
- Mỗi bước: 10 giây chưa thấy làm thì nhắc lại câu của bước; 20 giây thì ghi "không thấy" vào kết quả và sang bước sau. Không để người tập bị kẹt.
- Gọi 115 (07b): camera không thấy được, nên tự sang bước sau 5 giây đếm ngược, không cần chạm máy. Về sau có thể thay bằng cử chỉ đưa tay lên tai.
- Bộ đếm hơi thổi (07d) dùng chung cho 5 hơi đầu và 2 hơi trong mỗi chu kỳ.

**Ép tim (07, 08)**
- Thang nhịp 80–140: vị trí kim = (nhịp − 80) / 60, kẹp trong 0–100%. Dải xanh 100–120 nằm ở 33,3%–66,7%. Ngoài thang thì ghim kim ở mép và ghi "‹80" hoặc "›140".
- Làm mượt: 5 lần ép đầu hiện "Đang đo…"; sau đó lấy trung vị nhịp của 5 lần ép gần nhất, cập nhật mỗi 1–2 giây.
- Đổi trạng thái có độ trễ: vào "Chậm" khi dưới 100, chỉ về "Tốt" khi trên 103; vào "Nhanh" khi trên 120, chỉ về "Tốt" khi dưới 117.
- Nói nhắc nhịp chỉ khi lệch liên tục quá 3 giây; cùng một lời nhắc cách nhau ít nhất 10 giây.
- Tiếng bíp 110 lần/phút chạy suốt lúc ép, nhỏ lại khi có lời nhắc, dừng trong lúc thổi.
- Kết thúc phiên: đủ 5 chu kỳ 30:2, hoặc sau tối đa 6 phút. Đồng hồ trên thanh trên là "Đã tập" (đếm lên).

**Lỗi và tạm dừng (08b, 09, 09b, 11c)**
- Lỗi chết người được kiểm ở cả 5 bước, không chỉ khi ép tim.
- Phân biệt: búp bê đi lên khỏi sàn quá 0,5 giây là **lỗi chết người** (09). Mất dấu búp bê hoặc người mà không có chuyển động đi lên, quá 2 giây, là **mất khung** (08b). Khi cả hai cùng xảy ra thì lỗi chết người được ưu tiên.
- 09 thoát khi búp bê nằm lại trong vùng đã khóa liên tục 1 giây → 09b hiện khoảng 1,5 giây, nói "Tốt. Tiếp tục [tên bước]" → quay lại đúng bước đang làm. Lỗi vẫn được ghi vào kết quả.
- Câu thứ hai của 09 đổi theo bước: ở bước 1–4 là "Bé cần được thổi ngạt ngay", ở bước 5 là "Bé cần được ép tim ngay".
- 08b: tự chạy tiếp khi thấy lại. Mất quá 10 giây thì mở căn chỉnh nhanh (05 không qua 04). Không thấy người quá 30 giây thì sang 11c "Phiên đã dừng" (Tập tiếp / Thoát).
- Co giật (10): lỗi khi vật ở gần miệng quá 0,5 giây; thoát khi vật rời miệng quá 1 giây.

**Kết quả (11, 11b)**
- Có lỗi chết người (dù đã sửa) thì "Chưa đạt", ghi "Có N lỗi nguy hiểm (thời điểm)".
- Liệt kê đủ các bước với ✓ / ✗ / "không thấy", nhịp trung bình, % thời gian trong dải. Dòng "Độ sâu ép: chưa đo" (app chưa đo độ sâu).
- Dòng thời gian có mốc 0:00 và mốc kết thúc.

**Trên trình duyệt điện thoại**
- Giữ màn hình luôn sáng (Wake Lock) trong suốt phiên.
- Lần chạm "Đã đặt xong · thử loa" dùng để mở khóa âm thanh (bắt buộc trên iOS).
- Dùng file âm thanh ghi sẵn; giọng đọc của trình duyệt chỉ để chạy thử, vì không phải máy nào cũng có giọng tiếng Việt.
- Lần đầu cần mạng để tải bộ nhận diện (~9 MB); lỗi mạng thì hiện nút "Thử lại".

## Khung MVP
- App cá nhân: Trang chủ (tập tiếp, nhắc tập lại sau 2 tuần), Lịch sử, Chứng nhận, thanh tab.
- Chế độ lớp: chọn vai trò, học viên nhập mã lớp; huấn luyện viên tạo lớp, chia trạm.
- Web tổ chức: danh sách lớp, bảng học viên × lỗi (bản đồ nhiệt), trước–sau, cấp chứng nhận, lịch kiểm tra lại.

## Sản phẩm trên Figma
1. FigJam: sơ đồ luồng F1–F7 (v2) + khung MVP: https://www.figma.com/board/OCWGUog4AvmS1hbgvsUYEa
2. Design: trang "Vòng 1 – v2 (12/11)" (26 khung) và trang "v1 (10/11) – lưu trữ" (bảng màu, MVP): https://www.figma.com/design/0R6q7yDNWMyeBdWrxbrrhP
3. Nguồn HTML của các màn: `design/screens.html`.
