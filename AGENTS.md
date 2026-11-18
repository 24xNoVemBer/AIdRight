# AGENTS.md — First AIde

Quy tắc cố định cho mọi agent (Antigravity, Codex, Claude...) làm việc trong repo này.
App huấn luyện sơ cứu (CPR) bằng camera, giao diện tiếng Việt.

## Nguồn sự thật (theo thứ tự ưu tiên)

1. Figma file `0R6q7yDNWMyeBdWrxbrrhP`, chỉ 3 trang:
   - "Design system" (71:2)
   - "MVP – App (A · B · C)" (71:3)
   - "MVP – Web giảng viên" (71:6)
2. `docs/specs/2026-11-14-ui-ux-mvp-design.md` (mục 5 là UI/UX).

- Đọc Figma qua MCP `figma` (đã cấu hình sẵn): `get_file_nodes` để lấy cấu trúc, `get_image` để lấy ảnh màn so sánh. **Chỉ đọc**: không `post_comment`, `delete_comment`, `set_api_key`.
- Bỏ qua các trang Figma có đuôi "– lưu trữ" và file `design/screens.html` (bộ màn cũ 12/11).
- Spec và Figma lệch nhau thì **DỪNG LẠI HỎI**, không tự chọn.

## Phạm vi

- Chỉ làm các màn nhãn **Đ1**. Bỏ mọi thứ ghi **(Đ2)**.
- Thứ tự: design tokens + component (trang Design system) → Trang chủ (2 trạng thái Đ1: người mới, đang học; "đến hạn ôn" là Đ2) → luồng phiên tập B1→B7.

## Quy tắc thiết kế bắt buộc

- **Token:** dùng đúng tên biến Figma (`color/text/primary`, `color/brand/cobalt`, `color/session/bg`, `space/16`, `radius/12`...). Không tự đặt mã màu.
- **Font:** Be Vietnam Pro, đúng kiểu chữ `App/*` và `Session/*`.
- Không màu tím, không emoji, không chuỗi 🔥, không thẻ chia sẻ kết quả.
- **Chữ trên giao diện:**
  - Lấy nguyên văn từ Figma/spec, giữ đủ dấu tiếng Việt.
  - Theo bảng từ ngữ ở mục 5.1 của spec (ví dụ "búp bê tập CPR", không viết "manikin").
- **Nút gọi 115:**
  - Nút tròn nổi 64, nền trắng, logo ống nghe đỏ + bóng thoại xám có chữ thập đỏ.
  - Không có chữ trên nút; nhãn cho trình đọc màn hình là "Gọi 115".
  - Cách mép phải 16, cách thanh tab 16.
  - **Chỉ có ở Trang chủ** (mọi trạng thái).
  - Bấm vào mở hộp xác nhận "Gọi 115 ngay bây giờ?". Chỉ nút trong hộp mới gọi `tel:115`.
  - Danh sách ở Trang chủ chừa khoảng 84 ở đáy để nút không che nội dung.
- **Màn phiên tập** (màn ngang 844×390, nền tối):
  - Thanh trên giữ nguyên.
  - Giữa màn: vòng nhịp + **MỘT** lời nhắc. Biểu tượng ✓/‖ chỉ hiện khi đúng hoặc tạm dừng.
  - **Không** hiện số lần ép, **không** hiện số hơi thổi.
  - **Cảnh báo** (nhịp chậm/nhanh, tay rời ngực, máy nóng):
    - Hiện bằng dải hổ phách ở đáy, nằm trên viền tiến độ.
    - Dải ghi tên lỗi; lời nhắc trắng ở giữa màn ghi cách sửa.
    - Dải **ẩn ngay khi sửa xong**, không có trạng thái "đã sửa" cho cảnh báo.
  - **Viền tiến độ:**
    - Viền 6px toàn chiều ngang ở mép dưới, chia 5 đoạn (xong = trắng, đang làm = xám, chưa làm = xám mờ).
    - Bước 1–4 chia theo bước; bước ép tim chia theo chu kỳ và chỉ cập nhật khi xong một chu kỳ.
    - Không có chữ trên viền.
  - **Lỗi nguy hiểm:** phủ đỏ toàn màn. Trạng thái "đã sửa" chỉ dùng sau lỗi nguy hiểm.
  - **Nền:** luồng camera thật + lớp tối 74%. **KHÔNG** dùng ảnh mẫu trong Figma.
- **Trợ năng:**
  - Vùng chạm tối thiểu 44×44.
  - Tương phản chữ ≥ 4.5:1.
  - Mọi nút/biểu tượng có nhãn cho trình đọc màn hình.

## Không được làm

- Không sửa `web/vision/*`. Chỉ đọc hợp đồng JSON trong `web/vision/README.md`.
- Không đọc, dùng hay đóng gói `kill_test_1/clips*`, `clips_raw`, `clips_timed` (video bên thứ ba).
- Không đưa ảnh nền camera mẫu trong Figma vào app (có mặt người thật).
- Không thêm nội dung y khoa ngoài spec. Phụ lục chuyên môn là bản nháp chờ cố vấn y tế.
- Không commit lên `main`. Làm trên nhánh `ui/<tên-màn>`, mỗi PR một nhóm màn.

## Cách làm việc

- Trước khi code: liệt kê các màn + component sẽ làm và chờ duyệt.
- Mỗi màn làm xong:
  - Chụp ảnh đúng kích thước (390×844 dọc hoặc 844×390 ngang).
  - Đặt cạnh ảnh Figma và ghi lại các điểm lệch.
- Trả lời bằng tiếng Việt.
