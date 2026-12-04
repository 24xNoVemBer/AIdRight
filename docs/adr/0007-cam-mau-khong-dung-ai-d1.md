# ADR-0007: Cầm máu không dùng AI ở Đ1

- **Status:** `APPROVED` (Owner duyệt trong phiên 04/12/2026) · triển khai trên nhánh `cam-mau/khong-ai`, **chờ Owner nghiệm thu**
- **Date:** 2026-12-04
- **Scope:** `web/app/js/session/{steps,engine,practice-state-map}.js`, `web/app/js/screens/goi3/{b1-dao-cu,b3-xoay-ngang,b5-muc-tieu}.js`, `web/app/js/screens/goi4/session-view.js`, `web/app/js/screens/goi5/{b7-ket-qua,helpers}.js`. Không đổi `web/vision/`, schema hay API contract.
- **Kế hoạch:** [`docs/plans/2026-12-04-cam-mau-khong-ai.md`](../plans/2026-12-04-cam-mau-khong-ai.md)

---

## Context

Spec gốc (Phụ lục Cầm máu) định chấm Cầm máu bằng camera: nhấc tay hoặc mở khăn là lỗi nguy hiểm, ép lệch chỗ quá 5 giây là lỗi nguy hiểm, thời gian giữ đo từ tín hiệu `hand_lifted` / `off_target`.

Khi viết thử producer BLEED và chạy trên video công khai, nhóm thấy:

- Camera 2D không đo được **lực ép**, là thứ quyết định cầm máu có hiệu quả hay không (`BUSINESS_RULES.md` đã ghi đây là chỉ số không đo được ở Đ1).
- "Lệch chỗ" và "nhấc tay" chỉ suy ra được từ vị trí bàn tay so với khăn. Kết quả phụ thuộc nhiều vào góc máy, đạo cụ và ánh sáng. Không có bộ dữ liệu có nhãn để chọn ngưỡng.
- Một chữ "đạt" do máy chấm mà không đo được điều quan trọng nhất sẽ gây hiểu lầm cho người tập.

## Decision

Ở Đ1, Cầm máu **không bật camera và không chấm bằng máy**:

1. Mọi bước là `self-confirm`, trừ bước giữ ép là kiểu mới `timed-hold`: đồng hồ đếm lên tới 60 / 120 / 180 giây (Cấp 1 / 2 / 3). Engine nhận nhịp `source: "clock"` từ `setInterval` thay cho khung camera; nhịp đồng hồ không đi qua bộ theo dõi fps.
2. Hết bước cuối, engine vào trạng thái `tu-danh-gia` và hỏi "Bạn có nhấc tay hay mở khăn ra lần nào không?". "Không" thì `outcome = "pass"`, "Có" thì `"fail"` và gợi ý tập lại bước giữ ép.
3. Kết quả: `holdDurationSec` là thời gian đồng hồ, `liftCount` là cờ tự đánh giá 0/1 (`null` nếu chưa trả lời), `offTargetSec = null`, `score = null`. Các trường này vốn đã nullable nên không cần migration.
4. Luồng chuẩn bị: B1 → B3 (chỉ xoay ngang) → B5 → B6. Bỏ B2 (đặt máy) và B4 (căn chỉnh camera).
5. B7 bỏ dòng "Ép lệch chỗ", thêm dòng "Nhấc tay, mở khăn" (Không / Có / chưa đo) và ghi chú "Tự đánh giá, app không chấm bằng camera".

## Rationale

- **`EVIDENCED`:** quyết định "AI đo không có ý nghĩa, bỏ AI theo hướng (a)" của Owner, 04/12/2026; `BUSINESS_RULES.md` mục Unmeasured Metrics.
- **`INFERRED`:** giữ module dưới dạng bài tập có hướng dẫn vẫn có giá trị luyện thứ tự bước và thói quen giữ ép đủ lâu, mà không đưa ra kết luận máy không chứng minh được.

## Consequences

- Tỉ lệ "đạt" của Cầm máu là tự báo cáo, không so sánh được với CPR. Web giảng viên và dữ liệu nghiên cứu phải hiểu `liftCount` của `cam-mau` là cờ 0/1 tự đánh giá.
- Figma (B2/B4/B6 Cầm máu, `B6 Cầm máu · nhấc tay` 80:384, B7 Cầm máu) chưa cập nhật theo quyết định này.
- Còn sót trong code, chưa dọn: chữ lỗi nguy hiểm Cầm máu trong `SESSION_COPY`, kịch bản `fake-vision` "nhac-tay"/"dang-giu", fixture gallery B6 "nhac-tay", trạng thái `lifted` của `session-hud`, chữ thẻ kỹ năng ở goi2 ("giữ 60 giây không nhấc tay"), và câu B3 "Bạn không cần chạm vào máy nữa" mâu thuẫn với việc phải chạm để tự đánh giá.
- Có thể quay lại hướng AI ở Đ2 nếu có đạo cụ đo lực (ví dụ đệm cảm biến) hoặc bộ dữ liệu có nhãn. Bản thử producer BLEED cũ được lưu ngoài git ở `logs/bleed-ai-backup/` của repo chính.
