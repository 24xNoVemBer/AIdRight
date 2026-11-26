# Việc 04 — Gộp thành bản hi-fi chốt (5 màn chính + hệ thiết kế)

- Người giao: Claude (điều phối).
- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High).
- Đọc `AGENTS.md` trước.

## Đầu vào (chỉ đọc)

| Nguồn | Đường dẫn |
|---|---|
| Hướng A | `D:/MovedFromC/orca-workspaces/First_AIde/ui-hifi-a/design/hifi/hifi-a/` |
| Hướng B | `D:/MovedFromC/orca-workspaces/First_AIde/ui-hifi-b/design/hifi/hifi-b/` |
| Review | `D:/MovedFromC/orca-workspaces/First_AIde/ui-hifi-review/design/hifi/review/review-03.md` |
| Low-fi gốc | `E:/Project/First_AIde/design/hifi-ref/lowfi/` |

Figma MCP đã có token mới. Được đọc (chỉ đọc) file `0R6q7yDNWMyeBdWrxbrrhP` để đối chiếu chữ.

## Quyết định đã chốt (Han duyệt 18/11)

1. **Gộp theo mục 4.1 của review:**
   - Lấy **B làm khung**: một họ chữ Be Vietnam Pro, file `.woff2` nội bộ; HUD B6; cấu trúc B7; status-chip.
   - Ghép **4 điểm của A**:
     - nền ấm `#F8F7F4` và thẻ chính màu cobalt;
     - pictogram module 48×48 vẽ lại nét 2px, than chì + cobalt;
     - nút "Gọi 115" trong hộp xác nhận màu đỏ cấp cứu;
     - nền camera phòng sáng trung tính cho B6 và thẻ "So với lần trước" tách riêng ở B7.
2. **Tên trên thẻ chính và B7:** giữ ngắn "CPR · Cấp 2". Tên đầy đủ chỉ dùng ở danh sách Module.
3. **Không eyebrow:** "Bắt đầu" / "Tiếp tục · khoảng 6 phút" đặt ở dòng phụ **dưới** tiêu đề.
4. **Nút "Gọi 115" trong hộp xác nhận:** màu đỏ cấp cứu. Chữ trắng phải đạt ≥ 4.5:1.

## Phải sửa (mục 4.2 của review, cả 5 mục)

- B6:
  - viền tiến độ: đoạn chưa làm ≥ 3:1;
  - dải cảnh báo có đường ngăn với viền tiến độ; chữ dải 48px;
  - ✓ vẫn đọc được trên tường sáng.
- Token:
  - đặt tên theo nhánh biến Figma trong AGENTS.md (`--color-text-primary`, `--space-16`…);
  - không còn mã màu gán cứng trong màn hình.
- Trang chủ và hộp 115:
  - viền thẻ ≥ 3:1;
  - sửa `<dialog>`;
  - bỏ khung giả nút ở dòng "Lần trước chưa đạt".
- B7: tiêu đề bảng 16px; màn cuộn được; dùng `<button>`.
- ARIA và `tabular-nums` theo mục 5 của review.

Không sửa mục 6 của review: đã chốt ở phần "Quyết định đã chốt" bên trên.

## Đầu ra: `design/hifi/final/`

- `DESIGN.md`: hệ thiết kế chốt.
  - Token, chữ, khoảng cách, bo góc, bóng, icon, pictogram.
  - Component kèm các trạng thái.
  - Quy tắc B6.
  - Đây là tài liệu nguồn cho mọi màn sau.
- `assets/`: `tokens.css`, `components.css`, fonts, icon và pictogram SVG, `SOURCES.md`.
- `screens/`: 5 màn (HTML + PNG đúng kích thước), cùng tên file như việc 02.
- Thêm 2 màn để chứng minh hệ thống mở rộng được:
  - `b6-loi-nguy-hiem` (844×390, phủ đỏ; chữ đạt ≥ 4.5:1);
  - `hop-goi-115` (390×844).
- `check.md`:
  - bảng đo tương phản thật cho mọi cặp màu;
  - tự chạy `impeccable detect` (nếu có) và ghi kết quả.

Commit lên nhánh `ui/hifi-final`, thông điệp "Hi-fi chốt: hệ thiết kế + 7 màn". Không push.
Trả lời ngắn bằng tiếng Việt: đã gộp gì từ đâu, và còn gì chưa chắc.
