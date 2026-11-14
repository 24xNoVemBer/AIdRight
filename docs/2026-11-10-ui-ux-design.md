# First AIde – Thiết kế UI/UX (Vòng 1 + khung MVP)

Ngày: 10/11/2026 · Trạng thái: đã duyệt hướng trong chat, đang dựng trên Figma

## Bối cảnh và ràng buộc
- Người tập quỳ cạnh búp bê; điện thoại đặt trên chân máy, chéo 45°, cao 0,8–1,2 m, cách 1,5–2,5 m.
- Vòng 1 (đến 25/11): web chạy trên điện thoại, module Đuối nước làm chắc + demo 1 lỗi Co giật.
- MVP: app di động (cá nhân + lớp học) và web quản lý cho tổ chức.
- Công cụ luyện tập, không dùng khi cấp cứu thật; luôn nhắc gọi 115.
- Video xử lý trên máy, không tải lên; web quản lý chỉ nhận điểm khớp + điểm số.

## Nguyên tắc
1. Đọc được từ 2 m: lời nhắc chữ rất lớn, màu trạng thái phủ toàn màn.
2. Giọng nói là kênh chính, màn hình là phụ.
3. Rảnh tay trong phiên tập: tự bắt đầu sau đếm ngược, tự kết thúc.
4. Lỗi chết người dừng phiên: phủ đỏ + giọng nhắc, chờ sửa mới tiếp.
5. Màn hình ngang khi tập, dọc ở menu.
6. Nói rõ giới hạn (thông báo an toàn ở màn đầu và kết quả).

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

## Luồng Vòng 1
- F1 Lần đầu mở app: Chào → Thông báo an toàn → Chọn vai trò (Tự luyện / Học viên + mã lớp) → Quyền camera, micro (giải thích xử lý trên máy).
- F2 Chọn tình huống: Đuối nước (sẵn sàng), Co giật (demo), khác (sắp có).
- F3 Chuẩn bị: Sơ đồ đặt máy → Căn chỉnh (camera live, khung xanh đặt búp bê, dấu kiểm: thấy người / thấy búp bê / đủ sáng) → tự chuyển khi đạt.
- F4 Kịch bản: thẻ tình huống đọc bằng giọng → đếm ngược 3-2-1.
- F5 Phiên tập (ngang): thanh bước (Kiểm tra phản ứng → Gọi 115 → Ngửa đầu nâng cằm → 5 hơi thổi → 30:2), lời nhắc lớn, đồng hồ nhịp ép với dải 100–120, đếm hơi thổi. Lỗi chết người → phủ đỏ "ĐẶT XUỐNG! Đừng vác chạy", tạm dừng đến khi sửa.
- F6 Kết quả: Đạt / Chưa đạt (còn lỗi chết người ⇒ Chưa đạt), dòng thời gian lỗi, điểm từng bước, nhịp trung bình + % trong dải, 1–2 lời khuyên, "Tập lại phần sai".
- F7 Demo co giật: như F5, bắt lỗi "vật đưa vào miệng".

## Khung MVP
- App cá nhân: Trang chủ (tập tiếp, nhắc tập lại sau 2 tuần), Lịch sử, Chứng nhận.
- Chế độ lớp: học viên nhập mã lớp; huấn luyện viên tạo lớp, chia trạm.
- Web tổ chức: danh sách lớp, bảng học viên × lỗi (bản đồ nhiệt), trước–sau, cấp chứng nhận, lịch kiểm tra lại.

## Sản phẩm trên Figma
1. FigJam: sơ đồ luồng F1–F7 + khung MVP.
2. Design: màn Căn chỉnh, Phiên tập (bình thường / cảnh báo / lỗi chết người), Kết quả, Bảng quản lý lớp, cùng bảng màu.
