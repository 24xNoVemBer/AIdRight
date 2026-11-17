---
name: "First AIde — Hệ Thiết Kế Hi-Fi Chốt (MVP Đ1)"
description: "Hệ thiết kế huấn luyện sơ cứu chuẩn lâm sàng: nền ấm gần gũi khi cầm tay, HUD quang học 2 m chuẩn thiết bị đo khi quỳ tập dưới sàn, tự chủ ngoại tuyến 100%."
colors:
  bg-app: "#F8F7F4"
  bg-card: "#FFFFFF"
  bg-subtle: "#ECEAE4"
  bg-scrim: "rgba(15, 23, 32, 0.60)"
  text-primary: "#0F1720"
  text-secondary: "#3E4C59"
  text-muted: "#4A5562"
  on-brand: "#FFFFFF"
  brand-cobalt: "#1751C5"
  brand-cobalt-hover: "#12409E"
  brand-cobalt-deep: "#0E3582"
  brand-on-cobalt-subtle: "#EBF2FF"
  brand-on-cobalt-border: "rgba(255, 255, 255, 0.36)"
  brand-on-cobalt-divider: "rgba(255, 255, 255, 0.22)"
  brand-cobalt-subtle: "#E7F0FE"
  brand-cobalt-border: "#5D82CE"
  brand-cobalt-ink: "#0F3A8D"
  border-default: "#7E868F"
  border-strong: "#64748B"
  border-divider: "#E2DFD7"
  session-bg: "#0B1015"
  session-scrim: "rgba(11, 16, 21, 0.74)"
  session-topbar: "rgba(11, 16, 21, 0.82)"
  session-topbar-danger: "rgba(11, 16, 21, 0.44)"
  session-surface: "rgba(11, 16, 21, 0.68)"
  session-control-bg: "rgba(255, 255, 255, 0.08)"
  session-control-hover: "rgba(255, 255, 255, 0.16)"
  session-border: "rgba(255, 255, 255, 0.48)"
  session-divider: "rgba(255, 255, 255, 0.16)"
  session-text: "#FFFFFF"
  session-text-secondary: "#E2E8F0"
  session-seg-done: "#FFFFFF"
  session-seg-active: "#A3B1C2"
  session-seg-todo: "rgba(255, 255, 255, 0.36)"
  session-danger-bg: "rgba(185, 28, 28, 0.94)"
  session-danger-subtle: "#FFF1F2"
  session-danger-badge-bg: "rgba(11, 16, 21, 0.36)"
  session-danger-badge-border: "rgba(255, 255, 255, 0.42)"
  session-selection: "rgba(34, 197, 94, 0.30)"
  status-correct: "#22C55E"
  status-correct-ring-border: "rgba(34, 197, 94, 0.44)"
  status-correct-subtle: "#DCFCE7"
  status-correct-border: "#228B4E"
  status-correct-ink: "#14532D"
  status-warning: "#F59E0B"
  status-danger: "#EF4444"
  status-danger-solid: "#C81E1E"
  status-danger-hover: "#A61919"
typography:
  session-rate:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "62px"
    fontWeight: 700
    lineHeight: 1.0
    letterSpacing: "-0.03em"
  session-prompt:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "54px"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  session-band:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "48px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "0.01em"
  app-display:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: "-0.02em"
  session-subprompt:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  session-bar:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  app-title:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.26
    letterSpacing: "-0.015em"
  app-heading:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  app-label:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0em"
  app-body:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  app-caption:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  2: "2px"
  6: "6px"
  8: "8px"
  10: "10px"
  12: "12px"
  16: "16px"
  full: "9999px"
spacing:
  4: "4px"
  6: "6px"
  8: "8px"
  10: "10px"
  12: "12px"
  14: "14px"
  16: "16px"
  20: "20px"
  24: "24px"
  28: "28px"
  32: "32px"
  34: "34px"
  40: "40px"
  88: "88px"
components:
  button-primary:
    backgroundColor: "{colors.brand-cobalt}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.12}"
    height: "48px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.brand-cobalt-hover}"
  button-inverse:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.brand-cobalt-ink}"
    rounded: "{rounded.12}"
    height: "48px"
    padding: "0 20px"
  button-secondary:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.12}"
    height: "48px"
    padding: "0 20px"
  button-danger:
    backgroundColor: "{colors.status-danger-solid}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.12}"
    height: "48px"
    padding: "0 20px"
  button-danger-hover:
    backgroundColor: "{colors.status-danger-hover}"
  card-ready-panel:
    backgroundColor: "{colors.brand-cobalt}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.16}"
    padding: "20px"
  card-surface:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.16}"
    padding: "14px 16px"
  fab-115:
    backgroundColor: "{colors.bg-card}"
    rounded: "{rounded.full}"
    size: "64px"
---

# Design System: First AIde — Hệ Thiết Kế Hi-Fi Chốt (MVP Đ1)

> Tài liệu chuẩn duy nhất (Single Source of Truth) cho toàn bộ màn hình Đợt 1 của ứng dụng huấn luyện sơ cứu First AIde (duyệt chốt ngày 18/11).

## Overview

**Creative North Star: "Thiết bị Huấn luyện Sơ cứu Điềm tĩnh & Gần gũi" (*Warm-Tactile Clinical Trainer*)**

Hệ thiết kế chốt kết hợp khung kiến trúc chuẩn thiết bị đo lâm sàng của Hướng B (một họ chữ `Be Vietnam Pro` `.woff2` nội bộ chạy ngoại tuyến 100%, HUD phiên tập B6 đọc rõ từ 2 m với độ giật vị trí `CLS = 0.0px`, bản ghi luyện tập B7 trung thực y khoa) với 4 yếu tố thân thiện và an toàn từ Hướng A: bề mặt giấy ấm `#F8F7F4` đi cùng thẻ chính xanh Cobalt thương hiệu `#1751C5`, bộ Pictogram kỹ thuật sơ cứu `48×48` nét đơn `2px` than chì + Cobalt, nút xác nhận gọi `115` tách sang đỏ cấp cứu `#C81E1E` để chặn phản xạ bấm nhầm, và nền kiểm thử camera phòng sáng trung tính.

Hệ thống loại bỏ triệt để mọi yếu tố trò chơi hoá hay công thức thị giác sao chép dự án khác: không màu tím, không emoji, không chuỗi lửa, không đồi sóng/pháo giấy, không huy chương chứng chỉ và không có dòng nhãn *eyebrow/kicker* nằm trên tiêu đề.

**Key Characteristics:**
- **Hai chế độ quang học theo cự ly thật:** Chế độ **Cầm tay (`390×844`)** dùng nền ấm `#F8F7F4` và mặt thẻ trắng `#FFFFFF` có viền đạt chuẩn phi văn bản `≥ 3.44:1`; chế độ **Đặt sàn 1–2 m (`844×390`)** dùng luồng camera thật phủ lớp tối `74%` kèm đĩa đệm quang học dưới vòng nhịp và biểu tượng `✓`.
- **100% biến CSS khớp nhánh chuẩn Figma (`AGENTS.md`):** Không còn bất kỳ mã màu hex/rgb gán cứng nào trong file màn hình hay file component CSS.
- **Đạt chuẩn trợ năng nghiêm ngặt:** 100% văn bản đạt `5.74:1 – 19.11:1` (`≥ 4.5:1`), 100% thành phần điều khiển phi văn bản đạt `3.07:1 – 19.11:1` (`≥ 3.0:1`), 100% vùng chạm `≥ 44×44px`.

## Colors

Bảng màu tách bạch rõ ba lớp chức năng: bề mặt giấy ấm cầm tay, màu nhấn hành động Cobalt thương hiệu và ba màu chấm điểm thao tác y khoa cố định theo Spec mục 3.

### Primary
- **Brand Cobalt** (`--color-brand-cobalt` / `color/brand/cobalt`: `#1751C5`, hover `#12409E`, rãnh sâu `#0E3582`): Dùng cho nền thẻ chính `.ready-panel` trên Trang chủ, nút hành động chính (`Về module`), thanh tiến độ module, tab đang chọn và nét nhấn kỹ thuật trong Pictogram. Chữ trắng `#FFFFFF` trên `#1751C5` đạt **6.95:1**; chữ phụ `#EBF2FF` (`--color-brand-on-cobalt-subtle`) đạt **6.19:1**.
- **Cobalt Subtle Tint** (`--color-brand-cobalt-subtle` / `color/brand/cobalt-subtle`: `#E7F0FE`, viền `#5D82CE`, chữ `#0F3A8D`): Dùng cho thẻ mở khoá cấp mới (`Đã mở cấp 3`), ô nền Pictogram module `48×48` và vùng bôi chọn chữ. `#0F3A8D` trên `#E7F0FE` đạt **9.10:1**; viền `#5D82CE` đạt **3.53:1** trên `#F8F7F4` và **3.30:1** trên `#E7F0FE`.

### Secondary
- **Status Correct** (`--color-status-correct` / `color/status/correct`: `#22C55E`; nền chip sáng `#DCFCE7`, viền `#228B4E`, chữ `#14532D`): Chỉ dùng khi chấm thao tác đúng nhịp trên B6 và bước đạt chuẩn trên B7. Trên đĩa tối quang học B6 đạt **6.87:1 – 8.15:1** (kể cả trên tường trắng); trên `status-chip` sáng đạt **8.30:1**.
- **Status Warning** (`--color-status-warning` / `color/status/warning`: `#F59E0B` đi với chữ `#0F1720`): Chỉ dùng cho dải cảnh báo kỹ thuật không dừng phiên ở đáy B6 (`TAY RỜI NGỰC`). Tương phản `#0F1720` trên `#F59E0B` đạt **8.40:1**.
- **Status Danger & Emergency 115** (`--color-status-danger` / `color/status/danger`: `#EF4444`; nút đặc `--color-status-danger-solid`: `#C81E1E`; phủ màn B6 `--color-session-danger-bg`: `rgba(185, 28, 28, 0.94)`): `#EF4444` dùng cho biểu tượng ống nghe & chữ thập trong `FAB/Gọi 115` (**3.76:1** phi văn bản trên `#FFFFFF`); `#C81E1E` dùng riêng cho nút gọi thật `<a href="tel:115">` trong hộp xác nhận `115` (**5.74:1** với chữ trắng `#FFFFFF`); lớp phủ đỏ `rgba(185, 28, 28, 0.94)` dùng cho màn dừng phiên `b6-loi-nguy-hiem` (**6.74:1** với chữ trắng `#FFFFFF` trên tường trắng phủ tối 74%).

### Neutral
- **Warm App Paper** (`--color-bg-app` / `color/bg/app`: `#F8F7F4`): Nền ấm tiêu chuẩn cho toàn bộ màn dọc cầm tay.
- **Card Pure White & Sunken Stone** (`--color-bg-card` `#FFFFFF`, `--color-bg-subtle` `#ECEAE4`): Mặt thẻ tương tác, bảng lâm sàng B7, khay chìm `Sắp có` và nhãn `Chưa chấm`.
- **Graphite Slate Inks** (`--color-text-primary` `#0F1720`, `--color-text-secondary` `#3E4C59`, `--color-text-muted` `#4A5562`): Đạt lần lượt **16.84:1**, **8.23:1** và **7.08:1** trên `#F8F7F4` (và **6.31:1+** trên `#ECEAE4`).
- **Accessible Structural Borders** (`--color-border-default` `#7E868F`, `--color-border-strong` `#64748B`, `--color-border-divider` `#E2DFD7`): Viền thẻ `#7E868F` đạt **3.44:1** trên `#F8F7F4` và **3.69:1** trên `#FFFFFF`; viền nút phụ & nét bóng thoại FAB 115 `#64748B` đạt **4.76:1** trên `#FFFFFF`.
- **Session Optical Chassis** (`--color-session-bg` `#0B1015`, lớp tối camera `--color-session-scrim` `rgba(11, 16, 21, 0.74)`, chữ chính `#FFFFFF`, chữ phụ `#E2E8F0`).

### Named Rules
**The Clinical Color Quarantine Rule.** Ba màu `#22C55E`, `#F59E0B`, `#EF4444`/`#C81E1E` bị khoá chặt cho trạng thái chấm điểm phiên tập và luồng gọi cấp cứu `115`; tuyệt đối không xuất hiện trên minh hoạ trang trí, thông báo lịch sử tĩnh hay nút điều hướng thường. Không có bất kỳ mã màu tím/violet nào trong hệ thống.

## Typography

**Display & Body Font:** `Be Vietnam Pro` (đóng gói `.woff2` nội bộ các trọng lượng `400`, `500`, `600`, `700` với đầy đủ dải ký tự `vietnamese`, `latin-ext`, `latin`).

**Character:** Một họ chữ duy nhất xuyên suốt cả chế độ cầm tay lẫn HUD phiên tập để đảm bảo tính chuẩn mực y khoa, dấu tiếng Việt tách bạch rõ ở khoảng cách 2 m và hoạt động ngoại tuyến 100% không cần mạng.

### Hierarchy
- **`Session/Rate`** (`700`, `62px`, line-height `1.0`, tracking `-0.03em`): Số nhịp ép BPM chính giữa vòng nhịp `164px` trên B6 (`112`).
- **`Session/Prompt`** (`700`, `54px`, line-height `1.12`, tracking `-0.02em`): Lời nhắc hành động duy nhất trên B6 (`Tốt, giữ nhịp`, `Giữ tay trên ngực`) và mệnh lệnh khẩn trên lớp phủ đỏ (`Đặt nạn nhân nằm xuống!`).
- **`Session/Band`** (`700`, `48px`, line-height `1.05`, tracking `+0.01em`): Tên lỗi in hoa trên dải cảnh báo hổ phách đáy B6 (`TAY RỜI NGỰC`).
- **`Session/Subprompt`** (`600`, `24px`, line-height `1.25`, tracking `-0.01em`): Dòng giải thích nguyên nhân theo bước trên lớp phủ lỗi nguy hiểm (`Bé cần được ép tim ngay`).
- **`Session/Bar`** (`600` / `500`, `20px`, line-height `1.25`): Thanh trên B6 (`CPR · Cấp 2 · Ép tim`, `Đã tập 1:24`), đơn vị `lần/phút`, nhãn huy hiệu `LỖI NGUY HIỂM` và chú thích dừng phiên.
- **`App/Display`** (`700`, `28px`, line-height `1.18`, tracking `-0.02em`): Lời chào Trang chủ (`Chào bạn`, `Chào Lan`) và kết luận B7 (`Đạt`).
- **`App/Title`** (`700`, `20px`, line-height `1.26`, tracking `-0.015em`): Tiêu đề thẻ chính (`Hồi sinh tim phổi (CPR) · Cấp 1`, `CPR · Cấp 2`) và tiêu đề hộp thoại xác nhận (`Gọi 115 ngay bây giờ?`).
- **`App/Heading`** (`700`, `16px`, line-height `1.3`, tracking `-0.01em`): Tiêu đề khu vực `Module` và tiêu đề các bảng kết quả trên B7 (`Từng bước`, `Chỉ số`, `So với lần trước`).
- **`App/Label`** (`600` / `400`, `15px`, line-height `1.35`–`1.5`): Tên module trong danh sách, chữ trên nút bấm (`48px`), câu dẫn dưới lời chào và nội dung hộp thoại `115`.
- **`App/Body`** (`400` / `500` / `600`, `14px`, line-height `1.4`–`1.45`): Dòng phụ dưới tiêu đề thẻ chính, dòng bước & chỉ số trên B7, tiêu đề thẻ `Đã mở cấp 3` và `Sắp có`.
- **`App/Caption`** (`400` / `500` / `600`, `13px`, line-height `1.35`–`1.45`): Trạng thái module, `status-chip` (`Chưa chấm`, `Đúng`), dòng lịch sử buổi trước, nhãn 3 tab dưới và dòng miễn trừ cuối B7.

### Named Rules
**The Scoped Tabular Numerals Rule.** Chỉ gắn lớp `.tnum` (`font-variant-numeric: tabular-nums lining-nums`) trên các con số đo đếm động, đồng hồ, tỷ lệ và chỉ số (`112`, `1:24`, `60%`, `2/3`, `30 : 2`, `86%`, `71%`, `4`, `0`); tuyệt đối không bọc `.tnum` lên chữ số nằm trong tiêu đề hoặc câu văn xuôi (`Cấp 1`, `Cấp 2`, `cấp 3`, `Gọi 115`, `5 phút`, `6 phút`).

**The No-Eyebrow Rule.** Không bao giờ đặt nhãn phụ (*eyebrow/kicker*) phía trên tiêu đề thẻ; tiêu đề bài tập luôn đứng đầu thẻ chính và dòng ngữ cảnh (`Bắt đầu · …`, `Tiếp tục · khoảng 6 phút`) đặt ngay bên dưới tiêu đề.

## Layout

- **Hệ lưới `4px` (`space/*`):** Toàn bộ khoảng đệm và khe hở dùng thang `4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 34, 40, 88px`. Khoảng cách phía trên tiêu đề phân mục (`margin-top: 24px`) luôn lớn hơn khoảng cách xuống nội dung của nó (`margin-bottom: 10px`).
- **Màn dọc có thanh tab & FAB (`390×844` — Trang chủ):** Khung `.app-frame` cố định thanh điều hướng `64px` ở đáy; vùng cuộn `.app-scroll--with-fab` đặt `padding: 40px 20px 88px` (`88px ≥ 84px` bắt buộc theo `AGENTS.md`) để nút tròn nổi `FAB/Gọi 115` (`64×64`, `right: 16px`, `bottom: 80px`) không bao giờ che khuất mục cuối cùng.
- **Màn dọc nội dung dài (`390×844+` — B7 Kết quả):** Dùng khung `.app-frame--scroll` (`min-height: 844px`, `padding: 28px 20px 34px`), cho phép màn dọc cuộn tự nhiên với vùng đệm đáy `34px` bảo vệ thanh gạt Home Indicator thay vì nén chật nội dung.
- **Quy tắc toạ độ màn phiên tập ngang B6 (`844×390`):**
  1. **Thanh trên (`.session-topbar`):** Cao cố định `56px` (`padding: 0 24px`), giữ nguyên ở mọi trạng thái (đúng nhịp, cảnh báo, lỗi nguy hiểm).
  2. **Sân khấu trung tâm (`.session-stage`):** Cao cố định `254px` (`padding: 12px 40px 0`, `gap: 40px`), khoá cứng tâm vòng nhịp `164px` và dòng lời nhắc `54px` tại cùng một toạ độ dọc (`CLS = 0.0px`) khi dải cảnh báo đáy bật/tắt tức thời.
  3. **Dải cảnh báo hổ phách (`.session-warning-band`):** Đặt tuyệt đối tại `bottom: 6px`, cao `76px`, có vạch ngăn đặc `border-bottom: 2px solid var(--color-session-bg)` (`#0B1015`) tách dứt khoát quầng sáng vàng `#F59E0B` khỏi viền tiến độ `6px`.
  4. **Viền tiến độ 5 đoạn (`.session-progress`):** Đặt sát mép dưới `bottom: 0`, cao đúng `6px` toàn chiều ngang `844px`, chia 5 đoạn cách nhau `5px` trên nền `#0B1015` (xong `#FFFFFF` **19.11:1** · đang làm `#A3B1C2` **8.76:1** · chưa làm `rgba(255,255,255,0.36)` **3.31:1 ≥ 3.0:1**), không có chữ trên viền.

## Elevation & Depth

Hệ thống kết hợp phân lớp sắc độ bề mặt ấm (`#ECEAE4` khay chìm → `#F8F7F4` nền app → `#FFFFFF` mặt thẻ có viền `#7E868F`) với bóng đổ có độ lệch dọc tự nhiên cho các lớp nổi thực sự; không dùng hào quang phát sáng 0-offset.

### Shadow Vocabulary
- **Card Rest (`--shadow-card`):** `0 1px 2px rgba(15, 23, 32, 0.06)` — nâng nhẹ thẻ module và bảng kết quả B7 khỏi nền `#F8F7F4`.
- **Hero Presence (`--shadow-hero`):** `0 10px 24px -8px rgba(23, 81, 197, 0.28), 0 2px 6px -1px rgba(15, 23, 32, 0.10)` — xác lập trọng tâm hành động cho thẻ chính Cobalt trên Trang chủ.
- **Floating 115 FAB (`--shadow-fab`):** `0 8px 22px -4px rgba(15, 23, 32, 0.18), 0 2px 6px rgba(15, 23, 32, 0.09)` — tách nút khẩn cấp `64×64` khỏi danh sách cuộn bên dưới.
- **Modal Dialog (`--shadow-dialog`):** `0 20px 44px -8px rgba(15, 23, 32, 0.32)` — lớp hộp thoại xác nhận `.dialog-115__panel` trên màn chắn tối `60%`.

## Shapes

- **`16px` (`--radius-16` / `radius/16`):** Thẻ chính `.ready-panel`, thẻ `.module-item`, khay `.module-upcoming`, bảng `.clinical-panel`, thẻ `.unlock-callout` và khung `.dialog-115__panel`.
- **`12px` (`--radius-12` / `radius/12`):** Toàn bộ nút bấm `.btn` (`48px`), ô nền Pictogram `48×48` và huy hiệu kiểm đầu màn B7 (đồng tâm với thẻ cha `16px`).
- **`8px` (`--radius-8` / `radius/8`):** Nút tạm dừng `44×44` trên thanh trên màn B6.
- **`9999px` (`--radius-full` / `radius/full`):** Nút tròn nổi `FAB/Gọi 115` (`64×64`), vòng nhịp `164px`, đĩa huy hiệu `✓` (`52×52`), thanh tiến độ và `status-chip`.

## Components

### 1. Hệ Icon & Pictogram SVG (`assets/*.svg`)
- **Icon giao diện (`icon-*.svg`):** Vẽ vector thuần khiết nét `2px`, đầu nét tròn (`round`), không dùng emoji hay ký tự Unicode thay biểu tượng. Riêng `icon-fab-115.svg` (`40×40`) dùng ống nghe đỏ `#EF4444` tách viền trắng với bóng thoại viền xám đậm `#64748B` (**4.76:1**) có chữ thập đỏ `#EF4444`.
- **Pictogram kỹ thuật `48×48` (`pictogram-cpr.svg`, `pictogram-bleed.svg`, `pictogram-unlock-level3.svg`):** Khung bo `12px` viền `#5D82CE`, vẽ bằng nét chuẩn `2px` mực than chì `#0F1720` + xanh Cobalt `#1751C5` trên mảng trắng `#FFFFFF` và xanh nhạt `#E7F0FE`. Đảm bảo đúng giải phẫu sơ cứu (hai tay đan ép thẳng giữa ngực búp bê tập CPR; **một** lòng bàn tay ép thẳng lên khăn gấp trên cẳng tay kia; bậc lộ trình 1–2–3 kèm ổ khoá mở không giống chứng chỉ).

### 2. Buttons (`.btn`)
- **Kích thước & ngữ nghĩa:** Dùng `<button type="button">` cho hành động trên màn (và `<a href="tel:115">` cho nút gọi thật trong hộp 115), cao tối thiểu `48px` (`≥ 44×44px`), bo góc `12px`, chữ `15px` SemiBold.
- **Biến thể & trạng thái:**
  - `btn--primary`: Nền `#1751C5`, chữ `#FFFFFF` (**6.95:1**); `:hover` `#12409E`; `:active` `scale(0.99)`; `:focus-visible` viền `2px solid #1751C5` cách `2px`; `:disabled` giảm `opacity: 0.56`.
  - `btn--inverse`: Nền `#FFFFFF`, chữ `#0F3A8D` (**10.45:1**), dùng trong thẻ chính Cobalt; `:hover` `#E7F0FE`; `:focus-visible` viền trắng `2px`.
  - `btn--secondary`: Nền `#FFFFFF`, chữ `#0F1720` (**18.05:1**), viền `1px solid #64748B` (**4.76:1**); `:hover` `#ECEAE4`.
  - `btn--danger`: Nền đỏ cấp cứu `#C81E1E`, chữ `#FFFFFF` (**5.74:1**), chỉ dùng cho nút xác nhận `Gọi 115`; `:hover` `#A61919`.

### 3. Ready Panel (`.ready-panel` — Thẻ chính Trang chủ)
- **Trạng thái `Người mới`:** Tiêu đề `Hồi sinh tim phổi (CPR) · Cấp 1`, dòng phụ bên dưới `Bắt đầu · Tập từng kỹ năng, khoảng 5 phút`, nút trắng `Tập ngay`.
- **Trạng thái `Đang tập dở`:** Tiêu đề ngắn `CPR · Cấp 2`, dòng phụ `Tiếp tục · khoảng 6 phút`, nhãn + thanh tiến độ `role="progressbar"` (rãnh `#0E3582` viền sáng `rgba(255,255,255,0.36)`), dòng lịch sử buổi trước `Lần trước chưa đạt: tay rời ngực 4 lần` kèm icon đồng hồ lịch sử `16×16` nằm trực tiếp trên nền thẻ (chỉ ngăn bằng đường kẻ mảnh `1px`, **không** đóng khung giả nút bấm, **không** dùng màu vàng cảnh báo, **không** gắn `role="status"`), và nút `Tập ngay`.

### 4. Module Item & Upcoming Card (`.module-item`, `.module-upcoming`)
- **Module đang mở (`new` / `progress`):** Thẻ `<a>` nền `#FFFFFF`, viền `1px solid #7E868F` (**3.44:1** trên `#F8F7F4`), gồm Pictogram `48×48` bên trái, tên module đầy đủ (`Hồi sinh tim phổi (CPR)`, `Cầm máu bằng ép trực tiếp`), dòng trạng thái và mũi tên phải `20×20`; `:hover` chuyển nền `#F8F7F4` và viền `#64748B`. Thanh tiến độ con bên trong thẻ đánh dấu `aria-hidden="true"` để không vi phạm quy tắc *Presentational Children* và không đọc lặp với chữ `Cấp 2/3 · 60%`.
- **Khay `Sắp có` (`soon`):** Thẻ `<section>` tĩnh nền `#ECEAE4`, viền `#7E868F`, không có mũi tên điều hướng.

### 5. FAB Gọi 115 & Hộp xác nhận (`.fab-115`, `.dialog-115`)
- **Nút nổi `.fab-115`:** Tròn `64×64`, nền `#FFFFFF`, viền `#7E868F`, cách phải `16px`, cách thanh tab `16px` (`bottom: 80px`), `aria-label="Gọi 115"`, không có chữ trên nút, **chỉ xuất hiện ở Trang chủ**.
- **Hộp xác nhận `<dialog class="dialog-115">`:** Bản thân thẻ `<dialog>` đặt `padding: 0; border: 0; background: transparent;` và xử lý `if (event.target === this) this.close()`; toàn bộ nền trắng, viền `#7E868F` và `padding: 24px` nằm trên thẻ con `.dialog-115__panel` để bấm ra ngoài vùng tối thì đóng mượt mà bấm vào mép trắng bên trong không bao giờ đóng nhầm.

### 6. Quy tắc & Trạng thái Màn Phiên tập B6 (`.session-*`)
- **Nền bắt buộc:** Luồng camera thật (khi thiết kế dùng cảnh phòng sáng trung tính `camera-room-neutral.svg` không mặt người thật) phủ lớp tối `rgba(11, 16, 21, 0.74)` đúng `74%`.
- **Vòng nhịp (`.rate-gauge`):** Đường kính `164px`, đĩa nền tối quang học `r="80"` (`rgba(11, 16, 21, 0.68)`) lót trọn dưới vành tròn `12px` `#22C55E` và con số BPM `62px`, đảm bảo vành xanh luôn đạt **≥ 6.87:1** ngay cả khi camera chĩa thẳng vào tường trắng. Gắn `role="group" aria-label="..."` ở khung ngoài và `aria-hidden="true"` cho chữ con để trình đọc màn hình không đọc lặp hai lần.
- **4 trạng thái hiển thị cốt lõi trên B6:**
  1. **Đúng nhịp (`b6-dung-nhip`):** Giữa màn hiện vòng nhịp + huy hiệu tròn tối `52×52` chứa dấu `✓` `#22C55E` (**≥ 6.87:1** trên tường sáng) + lời nhắc `Tốt, giữ nhịp`. Không có dải đáy; chỉ có viền tiến độ `6px`.
  2. **Cảnh báo kỹ thuật (`b6-tay-roi-nguc`):** Ẩn dấu `✓`; lời nhắc trắng `54px` ở giữa màn đổi sang **cách sửa** (`Giữ tay trên ngực`); đáy màn bật dải hổ phách `#F59E0B` cao `76px` ghi **tên lỗi** `48px` Bold kèm icon tam giác (`TAY RỜI NGỰC`), ngăn với viền tiến độ `6px` bằng vạch tối `2px solid #0B1015`. Sửa xong dải ẩn ngay lập tức, **không** có màn "đã sửa" cho cảnh báo.
  3. **Lỗi nguy hiểm (`b6-loi-nguy-hiem`):** Phủ đỏ toàn màn `rgba(185, 28, 28, 0.94)` dưới thanh trên, dừng phiên tập, hiển thị huy hiệu `✕ LỖI NGUY HIỂM`, mệnh lệnh `54px` `Đặt nạn nhân nằm xuống!`, lý do theo bước `24px` `Bé cần được ép tim ngay` và chú thích `20px` `Phiên tạm dừng cho đến khi sửa xong` (tất cả đạt **6.13:1 – 10.87:1**). Chỉ sau lỗi nguy hiểm mới chuyển qua trạng thái "đã sửa" (`1.5 giây`) trước khi tiếp tục.
  4. **Tạm dừng / Mất khung:** Giữ cấu trúc sân khấu trung tâm, thay `✓` bằng biểu tượng `‖` SVG cùng hệ nét.
- **Điều phối âm thanh & ARIA Live Region:** Trong phiên tập thực tế có phát file âm thanh hướng dẫn thu sẵn, ứng dụng chỉ dùng tối đa **một** vùng `aria-live="polite"` cho cảnh báo đáy (hoặc `assertive` khi dừng phiên do lỗi nguy hiểm) và tự chuyển `aria-live="off"` trong lúc đang phát file thoại thu sẵn để giọng đọc hệ điều hành không đè lên lời nhắc chính.

### 7. Bản ghi Kết quả B7 (`.clinical-panel`, `.status-chip`, `.unlock-callout`)
- **Phân cấp bảng:** Tiêu đề thẻ `16px` Bold tách biệt rõ với dòng dữ liệu `14px`; tách riêng 3 thẻ `.clinical-panel` (`Từng bước`, `Chỉ số`, `So với lần trước`) và thẻ `.unlock-callout` (`Đã mở cấp 3` kèm `pictogram-unlock-level3.svg` `48×48`).
- **Status Chips (`.status-chip`):** Luôn đi kèm ký hiệu vẽ SVG + chữ (`– Chưa chấm` trên nền `#ECEAE4` viền `#7E868F` chữ `#3E4C59` **7.33:1**; `✓ Đúng` trên nền `#DCFCE7` viền `#228B4E` chữ `#14532D` **8.30:1**).

## Do's and Don'ts

### Do:
- **Do** dùng 100% biến CSS từ `tokens.css` theo đúng nhánh tên Figma (`--color-text-primary`, `--color-brand-cobalt`, `--space-16`, `--radius-12`...) trên mọi màn hình mới.
- **Do** giữ nguyên văn chữ tiếng Việt đủ dấu từ Figma/Spec mục 5.1 (viết tắt `"CPR · Cấp 2"` trên thẻ tiếp tục và B7, tên đầy đủ `"Hồi sinh tim phổi (CPR)"` ở danh sách Module và thẻ người mới).
- **Do** kiểm tra mọi thành phần viền thẻ, rãnh thanh tiến độ và viền tiến độ `6px` đạt tương phản phi văn bản `≥ 3.0:1` và mọi văn bản đạt `≥ 4.5:1`.

### Don't:
- **Don't** hiện số lần ép hay số hơi thổi trên màn B6, không tạo trạng thái "đã sửa" cho cảnh báo vàng, và không để vòng nhịp nhảy toạ độ dọc khi dải cảnh báo bật/tắt.
- **Don't** đặt nhãn *eyebrow/kicker* trên tiêu đề, không đóng khung giả nút cho dòng lịch sử lỗi buổi trước, và không đặt `FAB/Gọi 115` ở bất kỳ màn nào ngoài Trang chủ.
- **Don't** nạp font từ CDN mạng ngoài, không dùng ảnh người thật trong Figma low-fi làm nền camera, và không dùng màu tím, emoji hay huy chương chứng chỉ.
