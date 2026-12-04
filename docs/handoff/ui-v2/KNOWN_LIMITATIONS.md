# AIdRight · Giới hạn và DEFER

Owner chấp nhận các giới hạn này khi nghiệm thu UI V2 tại `0aec7a2`. Frontend Feature Freeze áp dụng. Các mục sau là đầu vào cho System Integration và AI Evaluation.

| Phạm vi | Giới hạn hiện hành |
| --- | --- |
| Camera/thiết bị | Kiểm UI dùng Chrome headless, camera tổng hợp và viewport/inset mô phỏng. CPR từ Home tới B6 với Pose trên điện thoại, mất/vào lại khung, C07, FPS, nhả camera, safe area phần cứng, VoiceOver/TalkBack, độ tương phản trên thiết bị và đọc từ 2 m chưa được xác minh trong lượt UI. |
| Audio/model/PWA | C10 dùng đầu ra audio giả và ca đối chứng. Chưa kiểm loa/giọng/nhịp thật, tải model lạnh/ấm hoặc PWA offline trên thiết bị thật. B3 QA dùng seed cache hoặc fixture 50%. Nhãn FPS chỉ phản ánh tốc độ khung. |
| CPR | Có heuristic Pose 2D cho BPM, count, tay và nhấc. Chưa lượng hóa trên ma trận thiết bị của app, nhấc thấp còn có thể bỏ sót. Chưa đo độ sâu, lực, độ nhả ngực, hiệu quả thổi, hoặc búp bê độc lập. B18 dùng giao thức `unscored`. |
| Cầm máu | Từ 04/12/2026 không dùng camera ([ADR-0007](../../adr/0007-cam-mau-khong-dung-ai-d1.md)). Giữ ép và nhấc tay đo bằng cảm ứng màn hình; app không đo lực ép hay vị trí khăn, khăn quá dày có thể không nhận chạm. Không suy ra áp lực từ thời gian giữ. |
| Backend và AI | Source Backend có tại `7e5b360`. Preflight Git không chứng minh môi trường đã deploy cùng schema/Edge hay luồng live đã đạt. Edge station local và QR decode độc lập từng bị SKIP. AI Evaluation là phép kiểm riêng có dữ liệu được duyệt, bao gồm false positives/negatives. |

## DEFER UI đã được chấp nhận

- B5 ở hướng dọc khi mở preview. R01 not-found card theo Figma. Hero riêng H04 khi hoàn thành cả hai module, H02, tab indicator, cách mở từng lượt P05, thứ tự khối R03 và bố cục R04. Đồng bộ token ngoài OD-CHIP.
- B05 cards và INT-07 chờ STR. FB-09 chờ MED-01. Caption B2 CPR và A1-2 khác cách trình bày, CTA B2 Cầm máu có thêm “thử loa” so với ảnh Figma. Các ảnh gated đã ẩn. Cỡ tải B3 19 MB, timer C05 và StatusChip 28 px đã xử lý trong FAC.
- Producer BLEED, kiểm chứng trên thiết bị thật, đánh giá AI và các phép thử live thuộc mốc tích hợp. [Báo cáo nghiệm thu](FINAL_UI_REPORT.md) · [Nhiệm vụ tích hợp](AI_INTEGRATION_TASKS.md).

## Cổng y khoa, privacy và nghiên cứu

- MED-01 và ASSET-01 giữ giới hạn nội dung, ảnh kỹ thuật và hành vi C4 cho tới khi được duyệt. Giữ nhắc lỗi nguy hiểm, Cấp 3 và unlock theo hợp đồng. STR quản lý thay đổi câu chữ.
- POL-01 quản lý consent, retention, xóa/xuất và hiệu lực offline. Lớp `under18` chỉ dùng mã, `display_name` là `NULL`. Mã lớp/mã học viên vẫn có khả năng tái định danh khi liên kết ngoài hệ thống. Research Export tiếp tục tắt.
- Xử lý toàn bộ ảnh, video và landmark trên thiết bị. Giới hạn payload 64 KiB là lớp phòng vệ kích thước. Giữ quyền tối thiểu, RLS, quyền chủ lớp và idempotency ở các interface hiện hành. [Luật nghiệp vụ](../../specs/BUSINESS_RULES.md) · [Bảo mật](../../engineering/SECURITY.md) · [Tiêu chí hoàn thành](../../engineering/DEFINITION_OF_DONE.md).
