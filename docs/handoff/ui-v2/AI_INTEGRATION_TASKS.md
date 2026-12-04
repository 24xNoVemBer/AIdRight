# AIdRight · Các việc tích hợp AI và hệ thống

Bắt đầu trên `feature/ai-integration-v2` từ nhánh bàn giao. Han phụ trách producer/evaluation. Phối hợp Owner trước khi chạm đến hợp đồng hoặc hành vi đã freeze. Ưu tiên đọc [hợp đồng và điểm nối](AI_INTEGRATION_HANDOFF.md).

## 1. CPR và tương thích producer

- [ ] Đối chiếu trace observation CPR từ B4 tới B6 với giao thức, timestamp và reset count/meter ở baseline. Đo thời gian tới mẫu đầu tiên, FPS và việc rời/mất/vào lại khung. Dùng dữ liệu thử đã được phê duyệt.
- [ ] Xác minh kết quả ở nhiều thiết bị, góc camera, ánh sáng và đạo cụ được duyệt. Đo sai số đếm/BPM, false positive/negative tay rời và nhấc, gồm trường hợp nhấc thấp và mất khung. Ghi ma trận và giới hạn quan sát. Giữ nhãn chưa đo cho dữ liệu thiếu.
- [ ] Kiểm chứng vòng đời khi quyền bị từ chối, recovery, đổi orientation, Pause/Resume/End và rời phiên. Chạy các test phần mềm liên quan và tách báo cáo AI Evaluation khỏi kết quả fixture.

## 2. Producer BLEED

> **Hủy ở Đ1 (04/12/2026, [ADR-0007](../../adr/0007-cam-mau-khong-dung-ai-d1.md)).** Cầm máu không dùng camera; các mục dưới đây giữ làm tham chiếu nếu Đ2 quay lại hướng AI.

- [ ] Xác định khả năng quan sát vùng vết thương/khăn, tay nhấc và lệch mục tiêu. Thống nhất tiêu chí đánh giá và dữ liệu nội bộ trước khi tích hợp. Tín hiệu áp lực/lực hoặc nội dung y khoa mới cần duyệt riêng.
- [ ] Nối producer vào camera-only handle được B4 bàn giao hoặc nhánh vào trực tiếp B6. Phát `person_found`, `t` và hai cờ BLEED đúng ngữ nghĩa, giữ `null` khi thiếu dữ liệu và không tự phát `false` để qua guard. Giữ ba xác nhận B4 và giao thức hiện tại.
- [ ] Chứng minh một callback/frame, đo được và chưa đo đúng theo thực tế, thiếu frame không tạo tiến độ giả. Kiểm tra mất khung, nhấc/đặt lệch, Pause/Resume/End, giải phóng camera, ba metric `null` khi thiếu quan sát. Kiểm lại Cấp 1–3, scoring, unlock, exact Result ID và cô lập mẫu.

## Baseline Backend và khoảng trống tích hợp

- Đã fetch `backend/final-polish-20261129` ở revision `7e5b360b931439e250e211bc9c5e42df3f217b59`. Revision này là tổ tiên của `0aec7a2`, 41 commit chỉ phía UI và 0 commit chỉ phía Backend giữa hai đầu nhánh lúc preflight.
- Cây [Supabase](../../../supabase/), [shared config](../../../web/shared/) và [Web giảng viên](../../../web/instructor/) trùng byte theo Git tree. [Gói 6](../../../web/app/js/screens/goi6/) cũng không có diff giữa hai revision. Có migrations/RLS/RPC đến `20261129002050`, cấu hình Supabase, Edge `station`, seed và test local. [Chi tiết Backend](../../architecture/BACKEND_ARCHITECTURE.md) · [API](../../architecture/API_CONTRACTS.md).
- Không phát hiện commit thiếu của nhánh Backend trong đối chiếu Git. Phần còn lại là xác minh triển khai/runtime và nối dữ liệu producer. Không có bằng chứng deployment hoặc live E2E từ lượt bàn giao tài liệu này.

## 3. System Integration

- [ ] Với Backend đã được phép chạy, xác nhận revision/schema/Edge triển khai trùng baseline mong đợi. Kiểm smoke PWA → Trạm → Edge → DB/RPC → Web giảng viên bằng dữ liệu QA, quyền của chủ lớp, QR, idempotency, queue/offline và ACK theo hợp đồng hiện hành.
- [ ] Chạy các mức phần mềm được yêu cầu như Edge station local và giải mã QR độc lập. Chạy kiểm thi thiết bị thật, network/HTTPS, cold/warm model, offline, camera và audio trên môi trường được cấp. Ghi rõ môi trường của từng verdict.
- [ ] Kiểm privacy theo luồng thực tế, gồm media cục bộ, dữ liệu lớp dưới 18, consent, xuất/xóa và khóa nghiên cứu. Giữ Backend Feature Freeze. Thay đổi contract/API/migration/RLS cần scope và approval riêng.
- [ ] Bàn giao kết quả integration/AI Evaluation và các lỗi mở cho Owner, cố vấn y tế và nhóm liên quan trước mốc demo/pilot. [Quy tắc Definition of Done](../../engineering/DEFINITION_OF_DONE.md).
