# Việc 03 — Review độc lập 2 hướng hi-fi

- Người giao: Claude (điều phối).
- Người làm: agent Antigravity · Gemini 4 Carbon (High). Agent này **không** tham gia thiết kế.
- Đọc `AGENTS.md` và `docs/agent-tasks/02-thiet-ke-hifi.md` trước.

## Đầu vào

| Hướng | Nhánh | Thư mục |
|---|---|---|
| A | `ui/hifi-a` | `D:/MovedFromC/orca-workspaces/First_AIde/ui-hifi-a/design/hifi/hifi-a/` |
| B | `ui/hifi-b` | `D:/MovedFromC/orca-workspaces/First_AIde/ui-hifi-b/design/hifi/hifi-b/` |

- Chỉ đọc, không sửa hai thư mục này.
- Ảnh low-fi gốc để đối chiếu: `E:/Project/First_AIde/design/hifi-ref/lowfi/`.
- Figma MCP đã có token mới, được đọc (chỉ đọc) nếu cần đối chiếu chữ hoặc luồng.

## Cách review

1. Dùng quy trình **critique** của skill `impeccable`, kèm craft floor.
   - Chấm từng hướng **trước**, rồi mới so sánh, để không bị neo vào hướng xem đầu tiên.
2. Kiểm tra từng màn theo quy tắc cứng trong AGENTS.md:
   - **Nút 115:** chỉ ở Trang chủ; tròn 64; không chữ; cách mép 16.
   - **B6:**
     - một lời nhắc;
     - không đếm lần ép, không đếm hơi thổi;
     - dải cảnh báo hổ phách ở đáy, nằm trên viền tiến độ 6px chia 5 đoạn;
     - nền camera thật + lớp tối 74%.
   - Không màu tím, không emoji, không glyph unicode thay icon, không eyebrow/kicker trên tiêu đề.
   - Chữ đúng nguyên văn và đủ dấu. Đúng từ ngữ ở mục 5.1 của spec.
   - Tương phản ≥ 4.5:1: đo thật từ mã màu trong CSS, không ước lượng. Vùng chạm ≥ 44.
3. Riêng màn B6, đánh giá độ đọc từ xa 1–2 m. Điện thoại đặt trên sàn, người tập đang ép tim.
4. Mở HTML bằng trình duyệt headless nếu cần đo. Ghi rõ chỗ nào PNG lệch với HTML.

## Đầu ra

Ghi file `design/hifi/review/review-03.md` trên nhánh `ui/hifi-review`, gồm:
- **Bảng vi phạm quy tắc cứng** cho mỗi hướng: màn, quy tắc, mô tả, mức độ (chặn / nên sửa).
- **Critique** mỗi hướng: 3 điểm mạnh, 5 vấn đề lớn nhất, kèm cách sửa cụ thể.
- **So sánh** theo 5 tiêu chí, chấm 1–5 kèm lý do một câu:
  1. đọc rõ từ xa;
  2. tin cậy / y tế;
  3. thân thiện với người mới;
  4. nhất quán hệ thống;
  5. bản sắc riêng (không giống template AI).
- **Đề xuất**:
  - chọn A, chọn B, hay gộp (lấy phần nào của hướng nào);
  - danh sách việc cần sửa trước khi dựng toàn bộ màn Đ1.

Commit file đó lên `ui/hifi-review`, thông điệp "Review hi-fi A/B". Không push.
Trả lời ngắn bằng tiếng Việt: hướng đề xuất và 3 việc quan trọng nhất phải sửa.
