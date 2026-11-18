# Kiểm Định Định Lượng & Tương Phản — Bản Hi-Fi Chốt (`design/hifi/final/`)

Ngày kiểm định: `18/11/2026` · Trình duyệt kết xuất: `Google Chrome Headless (1x, deviceScaleFactor = 1)` · Công cụ quét thiết kế: `impeccable detect` (`v4.9.1`).

---

## 1. Bảng đo tương phản thực tế chuẩn WCAG 2.1 (Văn bản & Phi văn bản)

Tất cả tỷ lệ dưới đây được tính bằng công thức độ chói tương đối (relative luminance) chuẩn WCAG 2.1 có nhân pha alpha (`alpha compositing`) theo đúng cây DOM trên cả 7 màn hình. Đối với 3 màn phiên tập B6, các lớp bán trong suốt được đo ở **trường hợp khắc nghiệt nhất**: camera quay thẳng vào mảng tường trắng sáng `#FFFFFF` dưới lớp tối bắt buộc `74%` (`rgba(11, 16, 21, 0.74)` → `rgb(74, 78, 82)`).

### 1.1. Tương phản văn bản (Yêu cầu bắt buộc `AGENTS.md`: `≥ 4.5:1`)

| # | Biến màu chữ (`tokens.css`) | Bề mặt nền thực tế (sau pha alpha) | Ngữ cảnh xuất hiện trên 7 màn | Tỷ lệ đo thực | Kết quả |
|---:|---|---|---|---:|:---:|
| 1 | `--color-text-primary` (`#0F1720`) | `--color-bg-app` (`#F8F7F4`) | Tiêu đề `Chào bạn`, `Chào Lan`, `Module`, `Đạt` | **16.84:1** | Đạt |
| 2 | `--color-text-primary` (`#0F1720`) | `--color-bg-card` (`#FFFFFF`) | Tên module, tiêu đề `16px` & chỉ số B7, nút `Huỷ` / `Tập lại`, tiêu đề hộp `115` | **18.05:1** | Đạt |
| 3 | `--color-text-secondary` (`#3E4C59`) | `--color-bg-app` (`#F8F7F4`) | Dòng mời tập dưới lời chào Trang chủ | **8.23:1** | Đạt |
| 4 | `--color-text-secondary` (`#3E4C59`) | `--color-bg-card` (`#FFFFFF`) | Nhãn chỉ số B7, mô tả trong hộp xác nhận `115` | **8.81:1** | Đạt |
| 5 | `--color-text-secondary` (`#3E4C59`) | `--color-bg-subtle` (`#ECEAE4`) | Tiêu đề `Sắp có`, nhãn `status-chip` `– Chưa chấm` | **7.33:1** | Đạt |
| 6 | `--color-text-secondary` (`#3E4C59`) | `--color-brand-cobalt-subtle` (`#E7F0FE`) | Dòng mô tả trong thẻ `Đã mở cấp 3` trên B7 | **7.68:1** | Đạt |
| 7 | `--color-text-muted` (`#4A5562`) | `--color-bg-app` (`#F8F7F4`) | Dòng phụ `CPR · Cấp 2 · Đuối nước · 6 phút` và câu miễn trừ cuối B7 | **7.08:1** | Đạt |
| 8 | `--color-text-muted` (`#4A5562`) | `--color-bg-card` (`#FFFFFF`) | Trạng thái module (`Chưa bắt đầu`, `Cấp 2/3 · 60%`), giá trị `chưa đo`, tab chưa chọn | **7.59:1** | Đạt |
| 9 | `--color-text-muted` (`#4A5562`) | `--color-bg-subtle` (`#ECEAE4`) | Danh sách module dự kiến trong thẻ `Sắp có` | **6.31:1** | Đạt |
| 10 | `--color-on-brand` (`#FFFFFF`) | `--color-brand-cobalt` (`#1751C5`) | Tiêu đề thẻ chính Trang chủ, nút chính `Về module` | **6.95:1** | Đạt |
| 11 | `--color-brand-on-cobalt-subtle` (`#EBF2FF`) | `--color-brand-cobalt` (`#1751C5`) | Dòng phụ dưới tiêu đề thẻ chính, nhãn `%` và dòng lịch sử `Lần trước chưa đạt…` | **6.19:1** | Đạt |
| 12 | `--color-brand-cobalt` (`#1751C5`) | `--color-bg-card` (`#FFFFFF`) | Nhãn & icon tab đang chọn (`Tập`) trên thanh điều hướng dưới | **6.95:1** | Đạt |
| 13 | `--color-brand-cobalt-ink` (`#0F3A8D`) | `--color-bg-card` (`#FFFFFF`) | Chữ nút trắng `Tập ngay` bên trong thẻ chính Cobalt | **10.45:1** | Đạt |
| 14 | `--color-brand-cobalt-ink` (`#0F3A8D`) | `--color-brand-cobalt-subtle` (`#E7F0FE`) | Tiêu đề `Đã mở cấp 3` trên B7 | **9.10:1** | Đạt |
| 15 | `--color-status-correct-ink` (`#14532D`) | `--color-status-correct-subtle` (`#DCFCE7`) | Nhãn `status-chip` `✓ Đúng` và huy hiệu kiểm đầu màn B7 | **8.30:1** | Đạt |
| 16 | `--color-on-brand` (`#FFFFFF`) | `--color-status-danger-solid` (`#C81E1E`) | Nút đỏ cấp cứu `Gọi 115` trong hộp xác nhận (`hop-goi-115`) | **5.74:1** | Đạt |
| 17 | `--color-text-primary` (`#0F1720`) | `--color-status-warning` (`#F59E0B`) | Chữ `48px` `TAY RỜI NGỰC` trên dải cảnh báo đáy B6 | **8.40:1** | Đạt |
| 18 | `--color-session-text` (`#FFFFFF`) | Tường trắng `#FFFFFF` + phủ tối `74%` (`rgb(74,78,82)`) | Lời nhắc trung tâm `54px` (`Tốt, giữ nhịp`, `Giữ tay trên ngực`) ở trường hợp tường chói nhất | **8.37:1** | Đạt |
| 19 | `--color-session-text` (`#FFFFFF`) | `--color-session-bg` (`#0B1015`) | Lời nhắc & số nhịp `112` trên nền phiên tối chuẩn | **19.11:1** | Đạt |
| 20 | `--color-session-text-secondary` (`#E2E8F0`) | Tường trắng `#FFFFFF` + phủ tối `74%` (`rgb(74,78,82)`) | Đơn vị `lần/phút` (`20px`) dưới vòng nhịp trên tường sáng | **6.79:1** | Đạt |
| 21 | `--color-session-text-secondary` (`#E2E8F0`) | Thanh trên `82%` đè trên tường trắng + phủ tối `74%` | Đồng hồ `Đã tập 1:24` trên thanh trên B6 | **14.03:1** | Đạt |
| 22 | `--color-session-text` (`#FFFFFF`) | Phủ đỏ `rgba(185,28,28,0.94)` trên tường trắng + phủ tối `74%` | Mệnh lệnh `Đặt nạn nhân nằm xuống!` (`54px`) & `Bé cần được ép tim ngay` (`24px`) trên `b6-loi-nguy-hiem` | **6.74:1** | Đạt |
| 23 | `--color-session-text` (`#FFFFFF`) | Huy hiệu tối `36%` trên lớp phủ đỏ `b6-loi-nguy-hiem` | Nhãn `✕ LỖI NGUY HIỂM` (`20px` Bold) | **10.87:1** | Đạt |
| 24 | `--color-session-danger-subtle` (`#FFF1F2`) | Phủ đỏ `rgba(185,28,28,0.94)` trên tường trắng + phủ tối `74%` | Chú thích `Phiên tạm dừng cho đến khi sửa xong` (`20px`) trên `b6-loi-nguy-hiem` | **6.13:1** | Đạt |

> **Tổng kết văn bản:** **24/24 cặp đạt 100%** (`5.74:1 – 19.11:1`, vượt xa ngưỡng `4.5:1`). Quét cây DOM thực tế qua Playwright trên toàn bộ 123 nút văn bản hiển thị của 7 màn ghi nhận mức thấp nhất là **`5.74:1`**.

---

### 1.2. Tương phản thành phần phi văn bản & đồ hoạ (WCAG 1.4.11 & `04-hifi-chot.md`: `≥ 3.0:1`)

| # | Thành phần / Biến viền & ký hiệu | Bề mặt kế cận | Vai trò hiển thị | Tỷ lệ đo thực | Kết quả |
|---:|---|---|---|---:|:---:|
| 1 | `--color-border-default` (`#7E868F`) | `--color-bg-app` (`#F8F7F4`) | Viền thẻ `.module-item`, `.module-upcoming`, bảng `.clinical-panel` B7, `FAB 115` | **3.44:1** | Đạt |
| 2 | `--color-border-default` (`#7E868F`) | `--color-bg-card` (`#FFFFFF`) | Viền rãnh thanh tiến độ trên thẻ module, viền `status-chip--unscored`, khung `.dialog-115__panel` | **3.69:1** | Đạt |
| 3 | `--color-border-default` (`#7E868F`) | `--color-bg-subtle` (`#ECEAE4`) | Ranh giới viền trên khay chìm `Sắp có` và rãnh tiến độ sáng | **3.07:1** | Đạt |
| 4 | `--color-border-strong` (`#64748B`) | `--color-bg-card` (`#FFFFFF`) | Viền nút phụ (`Huỷ`, `Tập lại`) và nét bóng thoại trong `icon-fab-115.svg` | **4.76:1** | Đạt |
| 5 | `--color-brand-cobalt-border` (`#5D82CE`) | `--color-bg-app` (`#F8F7F4`) | Viền thẻ `Đã mở cấp 3` trên nền B7 | **3.53:1** | Đạt |
| 6 | `--color-brand-cobalt-border` (`#5D82CE`) | `--color-brand-cobalt-subtle` (`#E7F0FE`) | Viền ô Pictogram `48×48` và mặt trong thẻ `Đã mở cấp 3` | **3.30:1** | Đạt |
| 7 | `--color-status-correct-border` (`#228B4E`) | `--color-bg-card` (`#FFFFFF`) | Viền `status-chip` `✓ Đúng` trên mặt bảng trắng B7 | **4.31:1** | Đạt |
| 8 | `--color-status-correct-border` (`#228B4E`) | `--color-status-correct-subtle` (`#DCFCE7`) | Viền huy hiệu kiểm đầu màn B7 & mặt trong `status-chip` `✓ Đúng` | **3.93:1** | Đạt |
| 9 | `--color-status-danger` (`#EF4444`) | `--color-bg-card` (`#FFFFFF`) | Ống nghe đỏ & chữ thập đỏ trong nút nổi `FAB/Gọi 115` | **3.76:1** | Đạt |
| 10 | `--color-status-correct` (`#22C55E`) | Đĩa đệm tối `68%` trên tường trắng `#FFFFFF` + phủ tối `74%` | Dấu `✓` và vành vòng nhịp `164px` trên B6 khi nền sau là tường sáng trắng | **6.87:1** | Đạt |
| 11 | `--color-session-seg-done` (`#FFFFFF`) | `--color-session-bg` (`#0B1015`) | Đoạn tiến độ đã xong trên viền `6px` đáy B6 | **19.11:1** | Đạt |
| 12 | `--color-session-seg-active` (`#A3B1C2`) | `--color-session-bg` (`#0B1015`) | Đoạn tiến độ đang làm trên viền `6px` đáy B6 | **8.76:1** | Đạt |
| 13 | `--color-session-seg-todo` (`rgba(255,255,255,0.36)`) | `--color-session-bg` (`#0B1015`) | Đoạn tiến độ chưa làm trên viền `6px` đáy B6 (nhìn xa 2 m) | **3.31:1** | Đạt |
| 14 | `--color-session-border` (`rgba(255,255,255,0.48)`) | Thanh trên B6 đè trên tường trắng + phủ tối `74%` | Viền nút tạm dừng `44×44` trên thanh trên B6 | **4.89:1** | Đạt |

> **Tổng kết phi văn bản:** **14/14 thành phần đạt 100%** (`3.07:1 – 19.11:1 ≥ 3.0:1`).

---

## 2. Kết quả chạy `impeccable detect`

Đã chạy bộ dò cơ học của skill `impeccable` ở **cả 2 chế độ** (phân tích tĩnh HTML/CSS + kết xuất trình duyệt thật theo đúng kích thước khung `390×844` / `844×390`) với `DESIGN.md` tại `design/hifi/final/DESIGN.md`:

```text
# 1. Quét tĩnh toàn thư mục màn hình
> impeccable.cmd detect --json screens
[]
Exit code: 0 (0 errors, 0 warnings, 0 advisories)

# 2. Quét kết xuất trình duyệt (URL mode) trên từng màn hình ở đúng viewport
URL trang-chu-nguoi-moi (390x844) -> EXIT=0 OUT=[]
URL trang-chu-dang-hoc  (390x844) -> EXIT=0 OUT=[]
URL b6-dung-nhip        (844x390) -> EXIT=0 OUT=[]
URL b6-tay-roi-nguc     (844x390) -> EXIT=0 OUT=[]
URL b7-ket-qua-dat      (390x844) -> EXIT=0 OUT=[]
URL b6-loi-nguy-hiem    (844x390) -> EXIT=0 OUT=[]
URL hop-goi-115         (390x844) -> EXIT=0 OUT=[]
```

---

## 3. Kiểm chứng kỹ thuật, kích thước PNG & đối chiếu Figma low-fi

| Hạng mục kiểm chứng | Kết quả đo tự động trên 7 màn |
|---|---|
| **Kích thước PNG chụp bằng Chrome Headless (`1x`)** | Đúng 100%: 4 màn dọc (`trang-chu-nguoi-moi`, `trang-chu-dang-hoc`, `b7-ket-qua-dat`, `hop-goi-115`) = **`390×844`**; 3 màn ngang (`b6-dung-nhip`, `b6-tay-roi-nguc`, `b6-loi-nguy-hiem`) = **`844×390`**. |
| **Độ khớp HTML vs PNG khi mất mạng (`offline` / `file://`)** | **`MAE = 0.0` trên cả 7/7 màn** nhờ đóng gói nội bộ 12 tệp `.woff2` `Be Vietnam Pro` và toàn bộ SVG cục bộ. |
| **Mã màu gán cứng ngoài `tokens.css`** | **`0`** trên toàn bộ `screens/*.html` và `assets/components.css`. |
| **Vùng chạm nhỏ nhất (`AGENTS.md`: `≥ 44×44px`)** | Đạt 100%: nhỏ nhất là nút tạm dừng B6 **`44×44px`**, toàn bộ `.btn` **`48px`**, thanh tab **`130×63px`**, `FAB/Gọi 115` **`64×64px`**, thẻ module **`350×78px+`**. |
| **Độ dịch chuyển dọc trên B6 khi bật/tắt cảnh báo (`CLS`)** | **`0.0px`** (`.rate-gauge__dial` cố định tại `top = 90.5px`, `.session-prompt__text` cố định tại `top = 146.77px`, `.session-progress` cố định tại `top = 384px, height = 6px`). |
| **Hành vi hộp thoại `<dialog>` 115** | Mở từ `FAB/Gọi 115` = `true`; bấm mép `padding` trắng bên trong `.dialog-115__panel` không tự đóng nhầm (`stays_open = true`); bấm ra ngoài vùng tối `backdrop` tự đóng mượt (`closes_on_backdrop = true`). |
| **Khả năng cuộn tự nhiên trên B7** | `docScrollHeight = 926px > 844px` với `padding-bottom: 34px`; ở vị trí đầu trang `390×844`, cả 4 thẻ + 2 nút `<button>` (`Về module`, `Tập lại`) hiển thị trọn vẹn không cắt ngang chữ, cuộn xuống hiện đầy đủ câu miễn trừ cách đáy `34px`. |

### Ghi nhận các điểm khác biệt có chủ đích so với ảnh Figma low-fi gốc (`E:/Project/First_AIde/design/hifi-ref/lowfi/`)

1. **Tên ngắn trên mọi thẻ chính & đưa dòng phụ xuống dưới tiêu đề (`trang-chu-nguoi-moi`, `trang-chu-dang-hoc`):** Đổi tiêu đề thẻ chính người mới thành `"CPR · Cấp 1"` (tên đầy đủ `"Hồi sinh tim phổi (CPR)"` chỉ xuất hiện ở danh sách Module theo quyết định chốt mục 2 của `04-hifi-chot.md`), đồng thời đưa `"Bắt đầu · …"` / `"Tiếp tục · khoảng 6 phút"` xuống ngay dưới tiêu đề theo mục 3 (cấm eyebrow/kicker).
2. **Đổi màu nút `"Gọi 115"` trong hộp xác nhận sang đỏ cấp cứu `#C81E1E` (`hop-goi-115`):** Thay cho màu xanh Cobalt trong `lowfi/hop-goi-115.png` theo quyết định chốt mục 4 của `04-hifi-chot.md` để ngăn bấm nhầm theo thói quen nút xanh luyện tập.
3. **Nền camera trung tính & chữ trắng trên lớp phủ đỏ (`b6-*`):** Thay ảnh mẫu có người thật của bản low-fi bằng `camera-room-neutral.svg` + phủ tối `74%` theo `AGENTS.md`; trên `b6-loi-nguy-hiem`, dùng nền đỏ cấp cứu đậm `rgba(185, 28, 28, 0.94)` với chữ trắng `#FFFFFF` (`6.74:1`) thay vì nền `#EF4444` chữ tối (`4.80:1`) của `design-system.png` để giữ độ đọc vượt trội từ 2 m kể cả với người khiếm sắc đỏ (protanopia).
4. **Bổ sung Pictogram `48×48` nét `2px` ở thẻ Module & thẻ `Đã mở cấp 3`:** Theo quyết định gộp mục 1 của `04-hifi-chot.md` và danh sách thành phần `Pictogram` ở mục 5.4 Spec.
