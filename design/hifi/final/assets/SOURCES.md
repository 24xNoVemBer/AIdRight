# Nguồn gốc tài nguyên (Assets & Provenance) — Bản Hi-Fi Chốt (`design/hifi/final/`)

## 1. Kiểu chữ nội bộ (Self-hosted Webfonts)

- **Be Vietnam Pro** (Regular 400, Medium 500, SemiBold 600, Bold 700 — đầy đủ 3 dải `vietnamese`, `latin-ext`, `latin`):
  - Tệp: `assets/fonts/BeVietnamPro-*.woff2` và `assets/fonts/fonts.css` (kế thừa từ `hifi-b`).
  - Nguồn gốc: Google Fonts (`https://fonts.google.com/specimen/Be+Vietnam+Pro`), giấy phép mở SIL Open Font License 1.1 (`OFL-1.1`).
  - Lý do đóng gói nội bộ: đảm bảo 100% hiển thị đủ dấu tiếng Việt ngoại tuyến (`offline` / `file://`) tại trạm lớp học không cần Internet, khớp tuyệt đối giữa HTML và PNG (`MAE = 0.000`).

## 2. Hệ Pictogram kỹ thuật `48×48` (Nét `2px` Than chì + Cobalt)

Được vẽ lại mới hoàn toàn trong `design/hifi/final/assets/` theo quyết định gộp của Han (18/11): giữ bố cục giải phẫu sơ cứu chuẩn xác từ `hifi-a` và `design/illustrations/h1-ep-tim-len.svg` · `h3-cam-mau.svg`, nhưng chuẩn hoá sang nét đơn `stroke-width="2"` đều đặn bằng mực than chì `#0F1720` (`--color-text-primary`) + xanh Cobalt `#1751C5` (`--color-brand-cobalt`), loại bỏ hoàn toàn sắc cam hoạt hình, đồi sóng/confetti kiểu CoSign và rò màu chấm điểm:

| Tệp trong `assets/` | Kích thước | Mô tả chuyên môn & nguồn tham chiếu |
|---|---|---|
| `pictogram-cpr.svg` | `48×48` | Đường sóng nhịp tim Cobalt phía trên + hai cánh tay khoá thẳng khuỷu và bàn tay đan khít đặt chính giữa xương ức búp bê tập CPR (đối chiếu `design/illustrations/h1-ep-tim-len.svg`). |
| `pictogram-bleed.svg` | `48×48` | Đúng giải phẫu sơ cứu cầm máu: một cẳng tay đặt ngang trên mặt phẳng, khăn sạch Cobalt gấp gọn che vết thương, **một** lòng bàn tay từ trên ép thẳng xuống khăn kèm mũi tên lực ép (đối chiếu `design/illustrations/h3-cam-mau.svg`). |
| `pictogram-unlock-level3.svg` | `48×48` | Ba bậc lộ trình Cấp 1 → Cấp 2 → Cấp 3 tăng dần kèm ổ khoá mở nét `2px` nghiêm túc cho thẻ `Đã mở cấp 3` trên B7; tuyệt đối không dùng ruy-băng, huy chương hay biểu tượng giống chứng chỉ. |

## 3. Bộ biểu tượng giao diện (`icon-*.svg`, nét `2px` đồng nhất)

Toàn bộ biểu tượng điều hướng và trạng thái được dựng bằng SVG chuẩn nét `2px`, đầu nét tròn (`stroke-linecap="round"`, `stroke-linejoin="round"`), không dùng emoji hay ký tự Unicode thay icon:
- `icon-fab-115.svg` (`40×40`): Theo đúng quy chuẩn `FAB/Gọi 115` trong `AGENTS.md` và Figma `0R6q7yDNWMyeBdWrxbrrhP` — ống nghe đỏ `#EF4444` tách lớp trắng với bóng thoại viền xám đậm `#64748B` (`4.76:1 ≥ 3:1` trên nền trắng) có chữ thập đỏ `#EF4444`.
- `icon-tab-tap.svg`, `icon-tab-tien-do.svg`, `icon-tab-ca-nhan.svg`: Bộ 3 biểu tượng thanh điều hướng dưới (`Tập · Tiến độ · Cá nhân`).
- `icon-check.svg`, `icon-warning.svg`, `icon-danger.svg`, `icon-pause.svg`, `icon-history.svg`, `icon-chevron-right.svg`, `icon-arrow-right.svg`, `icon-minus.svg`: Biểu tượng trạng thái chấm điểm (`✓`, `▲`, `✕`, `–`), tạm dừng (`‖`), đồng hồ lịch sử buổi trước và điều hướng.

## 4. Nền camera phòng sáng trung tính (`camera-room-neutral.svg`)

- Tệp `assets/camera-room-neutral.svg` (`844×390`): Tự dựng bằng mảng kiến trúc phòng sáng trung tính (tường vôi sáng `#EAE6DE`–`#F8F7F4` hứng nắng cửa sổ ngay sau vùng `✓` và lời nhắc, kệ tủ mờ, sàn phòng, thảm tập và đệm búp bê tập CPR trừu tượng không mặt người), phủ lớp tối bắt buộc `74%` (`rgba(11, 16, 21, 0.74)`) theo đúng `AGENTS.md`. Tuyệt đối không dùng ảnh người thật từ Figma low-fi hay video bên thứ ba.
