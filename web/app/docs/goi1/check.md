# Báo Cáo Kiểm Tra — Gói 1: Chào, Quyền Camera, Trang Chủ & Nút 115 (`ui/home-onboarding`)

Ngày thực hiện: `18/11/2026` · Nhánh: `ui/home-onboarding` · Phạm vi: `docs/agent-tasks/07-goi-1-trang-chu.md` & `docs/agent-tasks/quy-uoc-goi-man.md`.

---

## 1. Bảng Màn Hình × Trạng Thái & Đối Chiếu Node Figma

Toàn bộ 6 mã màn hình (`10` tổ hợp `id × state`) thuộc Gói 1 trong `manifest.js` đều đã dựng hoàn chỉnh, hỗ trợ tham số `?state=` và chụp tự động qua `node web/app/tools/shoot.mjs goi1` đúng kích thước dọc **`390×844`**:

| STT | Mã màn (`id`) | Trạng thái (`?state=`) | Node Figma | Tệp ảnh chụp (`390×844`) | Trạng thái |
|---:|---|---|:---:|---|:---:|
| 1 | `a0-chao-1` | `mac-dinh` | `76:6` | `web/app/docs/goi1/a0-chao-1-mac-dinh.png` | Hoàn thành |
| 2 | `a0-chao-2` | `mac-dinh` | `76:19` | `web/app/docs/goi1/a0-chao-2-mac-dinh.png` | Hoàn thành |
| 3 | `a0-chao-3` | `mac-dinh` | `76:32` | `web/app/docs/goi1/a0-chao-3-mac-dinh.png` | Hoàn thành |
| 4 | `a0-an-toan` | `mac-dinh` | `76:45` | `web/app/docs/goi1/a0-an-toan-mac-dinh.png` | Hoàn thành |
| 5 | `a0c-quyen-camera` | `xin-quyen` | `76:71` | `web/app/docs/goi1/a0c-quyen-camera-xin-quyen.png` | Hoàn thành |
| 6 | `a0c-quyen-camera` | `tu-choi-ios` | `76:84` | `web/app/docs/goi1/a0c-quyen-camera-tu-choi-ios.png` | Hoàn thành |
| 7 | `a0c-quyen-camera` | `tu-choi-android` | `76:99` | `web/app/docs/goi1/a0c-quyen-camera-tu-choi-android.png` | Hoàn thành |
| 8 | `home` | `nguoi-moi` | `76:114` | `web/app/docs/goi1/home-nguoi-moi.png` | Hoàn thành |
| 9 | `home` | `dang-hoc` | `76:146` | `web/app/docs/goi1/home-dang-hoc.png` | Hoàn thành |
| 10 | `home` | `hop-goi-115` | `177:778` | `web/app/docs/goi1/home-hop-goi-115.png` | Hoàn thành |

*(Các màn nhãn **Đ2** gồm `A0b Xếp cấp` `76:60` và `Trang chủ · đến hạn ôn` `76:191` được loại bỏ hoàn toàn theo đúng `AGENTS.md`).*

---

## 2. Điểm Khác Biệt Có Chủ Đích So Với Ảnh Figma Low-Fi & Bản Hi-Fi Chốt

1. **Đối chiếu với bản Hi-Fi chốt (`design/hifi/final/screens/trang-chu-*.html`, `hop-goi-115.html`):**
   - Khớp 100% bố cục, biến màu `tokens.css`, kích thước thẻ chính `.ready-panel`, thẻ `.module-item` kèm Pictogram `48×48`, khay chìm `Sắp có`, khoảng đệm đáy `--space-88` (`88px ≥ 84px`), nút nổi `FAB/Gọi 115` (`64×64`, `right: 16px`, `bottom: 80px`), thanh điều hướng 3 tab cao `64px` và hộp thoại `<dialog class="dialog-115">` mở trên nền tối `60%`.
2. **Các điểm khác biệt có chủ đích so với ảnh Figma low-fi gốc (`E:/Project/First_AIde/design/hifi-ref/lowfi/`):**
   - **Thẻ chính Trang chủ (`76:114`, `76:146`):** Theo quyết định chốt tại `04-hifi-chot.md` và `web/app/DESIGN.md`, tiêu đề thẻ chính dùng tên ngắn `"CPR · Cấp 1"` / `"CPR · Cấp 2"` (tên đầy đủ `"Hồi sinh tim phổi (CPR)"` chỉ dùng ở danh sách Module), đồng thời không đặt *eyebrow/kicker* phía trên tiêu đề mà đưa dòng ngữ cảnh (`"Bắt đầu · Tập từng kỹ năng, khoảng 5 phút"`, `"Tiếp tục · khoảng 6 phút"`) xuống ngay dưới tiêu đề; dòng `"Lần trước chưa đạt: tay rời ngực 4 lần"` có thêm biểu tượng đồng hồ lịch sử `16×16` SVG và đường chia mảnh `1px`.
   - **Hộp xác nhận Gọi 115 (`177:778`):** Nút xác nhận `<a href="tel:115">Gọi 115</a>` dùng màu đỏ cấp cứu `--color-status-danger-solid` (`#C81E1E`, tương phản chữ trắng **5.74:1**) thay cho màu xanh Cobalt trong `lowfi/hop-goi-115.png`, và mở đè trên nền Trang chủ thật thay vì nền xám trống.
   - **Khung minh hoạ và chỉ báo bước trên A0 (`76:6`, `76:19`, `76:32`) & A0c (`76:71`):** Thay khung ảnh nháp và chuỗi ký tự Unicode `"● ○ ○"` trong Figma low-fi bằng component `Pictogram` vector nét `2px` của Gói 0 (`kind = đặt máy | giọng nói | riêng tư | camera`) đặt trong khung `--color-brand-cobalt-subtle` viền `--color-brand-cobalt-border` (**3.53:1**), và chỉ báo tiến độ 3 bước vẽ bằng CSS thuần (viên nang Cobalt cho bước đang xem, chấm tròn viền `#7E868F` **3.44:1** cho bước còn lại — không dùng ký tự glyph Unicode thay icon). Trên các khung `76:6`, `76:19`, `76:32`, Figma chỉ có nút `"Tiếp"` / `"Bắt đầu"` (không có nút `"Bỏ qua"` trên A0, chỉ có `"Để sau"` ở `76:71`), nên giữ nguyên đúng các nút của Figma.
   - **Danh sách ở A0 An toàn (`76:45`) và A0c Bị từ chối (`76:84`, `76:99`):** Chuyển các dòng gạch đầu dòng `"• …"` và bước đánh số `"1. …"` thành thẻ ngữ nghĩa `<ul>` / `<ol>` chuẩn trợ năng, giữ nguyên văn 100% câu chữ từ Figma.
   - **Thứ tự luồng lần đầu mở app:** Thực hiện đúng yêu cầu của `07-goi-1-trang-chu.md` (`A0 Chào 1/3 → 2/3 → 3/3 → A0 An toàn → A0c Quyền camera → Trang chủ`, lưu cờ `onboarded: true` vào `store` để lần sau vào thẳng `Trang chủ`).

---

## 3. Chữ Chưa Có Nguồn Figma Trực Tiếp

- **Trên toàn bộ 10 trạng thái màn hình chụp chuẩn:** **Không có** (100% tiêu đề, nội dung, chú thích minh hoạ, danh sách bước và nhãn nút đều lấy nguyên văn từng chữ từ `mvp-app.json` và `design/hifi/final/screens/*.html`).
- **Chuỗi dự phòng động trong `buildPreviousFailureNote()` (`js/screens/goi1/home.js`):** Khi store thực tế ghi một phiên `outcome === "fail"` mà `handsOffCount === 0`, không có `dangerErrors`, không nhấc tay sớm nhưng nhịp trung bình `> 120` hoặc thiếu chỉ số chi tiết, hàm dự phòng dùng `"Lần trước chưa đạt: ép quá nhanh"` (đối xứng với `"ép quá chậm"` ở `76:405`) hoặc `"Lần trước chưa đạt: cần tập lại bước này"`. Với dữ liệu mẫu chuẩn (`SAMPLE_RESULT_FAIL`), hàm xuất đúng nguyên văn Figma `76:150`: `"Lần trước chưa đạt: tay rời ngực 4 lần"`.

---

## 4. Đề Xuất Cho Gói 0

- **Không có thay đổi chặn:** Toàn bộ tệp của Gói 0 và Gói 0b được giữ nguyên vẹn 100%, không chỉnh sửa.
- **Ghi chú tinh chỉnh nhỏ (tuỳ chọn ở đợt gộp):** Trong `web/app/css/components.css`, lớp `.module-item__meta` đặt `display: inline-flex; gap: var(--space-6);` kết hợp với `card-module.js` truyền `["Cấp ", tnum("2/3"), " · ", tnum("60%")]` làm khoảng cách giữa chữ `"Cấp"` và `"2/3"` rộng thêm `6px` so với bản HTML tĩnh `trang-chu-dang-hoc.html`. Nếu muốn khít tuyệt đối như bản tĩnh, Gói 0 có thể bọc cụm chữ trong một `<span>` hoặc bỏ `gap` khi không có icon đầu dòng.

---

## 5. Kết Quả Kiểm Tra Tự Động, Trợ Năng & `impeccable detect`

- **Kiểm thử tự động (`cd web && npm test && npm run test:app`):**
  - `npm test` (`web/vision`): **14/14 đạt**.
  - `npm run test:app` (`web/app/test/*.test.mjs`, gồm `goi1-home-onboarding.test.mjs`): **18/18 đạt** (kiểm tra luồng lần đầu/lần sau lưu qua storage, chặn qua màn An toàn nếu chưa bấm `"Tôi hiểu"`, chỉ gọi `getUserMedia` khi bấm nút, phân nhánh `tu-choi-ios` / `tu-choi-android` theo `userAgent`, nút 115 chỉ có ở Trang chủ và chỉ nút trong hộp thoại mới gắn `tel:115`, ẩn/hiện dòng `"Lần trước chưa đạt: …"` theo đúng kết quả phiên gần nhất của bài đang học).
- **Vùng chạm & Nhãn trợ năng (đo thực tế trên Chrome Headless `390×844`):**
  - 100% nút bấm và liên kết tương tác trên cả 10 trạng thái có chiều cao `≥ 48px` (`48px – 83px`, vượt ngưỡng `44×44px`), `0` phần tử thiếu tên trợ năng (`unnamed = 0`), `0` lỗi console / mạng.
- **Kết quả `impeccable detect` (`v4.9.1`):**
  - Quét tĩnh mã nguồn Gói 1 (`impeccable.cmd detect --json css/screens/goi1.css js/screens/goi1 js/fixtures/goi1.js`): **`[]`** (`0 errors, 0 warnings, 0 advisories`).
  - Quét kết xuất trình duyệt thực tế (`--viewport 390x844`) trên toàn bộ `10/10` đường dẫn `index.html?frame=0#/<id>?state=<state>` của Gói 1: **`[]`** (`0 errors, 0 warnings, 0 advisories` trên cả 10 trạng thái).
