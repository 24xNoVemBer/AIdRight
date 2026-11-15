# Hình hướng dẫn cho prototype – kế hoạch

> Thực hiện inline (Han bảo làm luôn, 15/11).

**Mục tiêu:** 5 hình vector đúng kỹ thuật (H1–H5) trong các màn chính của prototype, H1 có chuyển động.
**Cách làm:** sinh bản đầu bằng `generate_vector_illustration`, đặt lại màu theo biến của bộ chuẩn, sửa tay chi tiết; đóng gói thành thành phần `Illustration/...` trên trang Design system (71:2); đặt instance vào màn trên trang App (71:3).
**Spec:** docs/specs/2026-11-15-hinh-huong-dan-design.md

## Ràng buộc chung

- Màu chỉ lấy từ biến "Màu" (collection 72:2); không dùng biến status (ok/warn/danger) trong hình.
- Khung minh hoạ hiện có: `minh hoạ` 358×180 (A1.2), 358×220 (B2); hình thay instance `hình` 112×112.
- Không ảnh chụp, không tài sản bên thứ ba.
- Ghi chú "Hình chờ cố vấn y tế duyệt" đặt ngoài khung.

## Khung đích (đã tra 15/11)

| Hình | Khung | Ghi chú |
|---|---|---|
| H1 | 76:390 `A1.2 Kỹ năng camera chấm` (Ép đúng nhịp) | thay `hình` 91:692 |
| H2 | khung mới, nhân bản 76:390 → `A1.2 CPR · Đặt tay đúng chỗ` | hàng "Đặt tay đúng chỗ" ở A1.1 CPR trỏ vào đây |
| H3 | khung mới, nhân bản 76:390 → `A1.2 Cầm máu · Ép bằng lòng bàn tay` | hàng tương ứng ở A1.1 Cầm máu (76:357) trỏ vào đây; nút "Tập" → 79:29 |
| H4 | 79:50 `B2 Đặt máy – CPR` | thay `hình` 91:698 |
| H5 | 79:6 `B1 Chọn đạo cụ – CPR`, 79:29 `B1 – Cầm máu` | hình nhỏ trong từng thẻ lựa chọn |

## Việc

1. **H1 + chuyển động.** Thành phần `Illustration/Ép tim` có 2 biến thể `pha=lên` / `pha=xuống`. Trong 76:390 đặt instance; tạo tương tác trên instance: After delay 275 ms → Change to biến thể kia, Smart Animate 275 ms (một chu kỳ 0,55 s ≈ 110 lần/phút); chữ dưới hình "110 lần/phút".
   Kiểm: đọc lại reactions của hai biến thể; ảnh chụp cả hai pha.
2. **H2, H3.** Thành phần `Illustration/Đặt tay`, `Illustration/Cầm máu`; nhân bản thẻ, đổi chữ theo Phụ lục spec MVP; nối lại hàng A1.1.
   Kiểm: không nút chết, không link hỏng trong 3 khung; ảnh chụp.
3. **H4, H5.** `Illustration/Đặt máy CPR` (nhìn từ trên xuống); `Illustration/Đạo cụ` biến thể `kind=manikin|gối|thú bông|khăn|áo`.
   Kiểm: ảnh chụp B1, B2.
4. **Kiểm cuối.** Chạy lại bộ kiểm cũ trên trang App: nút chết, link hỏng, màu chưa gắn biến, chữ tràn. Gửi ảnh chụp cho Han duyệt đúng kỹ thuật.

## Cần soi khi duyệt

- Tay: gót bàn tay trên nửa dưới xương ức, ngón đan và nhấc khỏi ngực, khuỷu thẳng, vai thẳng trên tay.
- Không có hình nào gợi ý ép lên người thật đang tỉnh.
- Cầm máu: hai lòng bàn tay chồng, khăn che hết dấu.
- Đặt máy: máy ở phía bên người tập, không đặt ngay trước mặt hay sau lưng.
