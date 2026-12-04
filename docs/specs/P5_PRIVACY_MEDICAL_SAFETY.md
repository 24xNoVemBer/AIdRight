# P5 · Đặc tả quyền riêng tư và an toàn y khoa

**Trạng thái: DRAFT · CHƯA ĐƯỢC OWNER/PO/nhóm nghiên cứu/cố vấn y tế phê duyệt · CHƯA IMPLEMENTED.**

Tài liệu này ghi yêu cầu cần quyết định trước Pilot. Đây không phải thông báo quyền riêng tư, chấp thuận tham gia nghiên cứu, tư vấn pháp lý/y khoa, hay bằng chứng tuân thủ. Không dùng nội dung này để bật export nghiên cứu, thu thập dữ liệu mới hoặc thay đổi hành vi sản phẩm. Mọi mốc giữ/xóa và quy trình dưới đây là đề xuất cần được Owner, nhóm nghiên cứu, người phụ trách bảo vệ trẻ em và chuyên gia phù hợp rà soát trước khi triển khai.

## 1. Phạm vi và nguyên tắc tách mục đích

Thiết kế phải phân biệt ba mục đích độc lập:

1. **Vận hành lớp/trạm:** tạo lớp, roster tối thiểu, mở trạm, ghép lượt vào đúng buổi và xử lý hàng đợi. Chỉ thu trường cần để thực hiện luồng đã chọn.
2. **Luyện tập:** lưu kết quả và trạng thái cần để học viên/giảng viên xem lại tiến độ. Không bắt buộc phải đồng ý nghiên cứu mới được tham gia luyện tập.
3. **Nghiên cứu:** dùng dữ liệu đủ điều kiện cho protocol nghiên cứu cụ thể. Cần thông tin nghiên cứu riêng, cơ sở tham gia độc lập, consent/assent phù hợp với nhóm đối tượng, phê duyệt protocol và kiểm soát export riêng.

Không gộp ba mục đích vào một checkbox hoặc suy diễn consent vận hành/luyện tập thành consent nghiên cứu. Luồng vận hành/luyện tập cần được đánh giá trên một cơ sở độc lập với consent nghiên cứu, giới hạn ở dữ liệu cần cho đào tạo và vận hành; Owner cùng cố vấn phù hợp phải xác định và phê duyệt trước khi triển khai. Đây là yêu cầu thiết kế, không phải kết luận hoặc tư vấn pháp lý.

## 2. Lựa chọn, rút lui và tái đồng ý

- Người học có thể từ chối nghiên cứu mà vẫn dùng luồng luyện tập trong phạm vi được Owner phê duyệt.
- Khi rút đồng ý nghiên cứu, ngừng đưa dữ liệu tương lai vào nghiên cứu, thu hồi quyền export theo phạm vi đã chốt và đánh dấu việc rút cùng actor/thời điểm/audit cần thiết. Không xóa hoặc thay đổi hồ sơ luyện tập chỉ vì rút nghiên cứu, trừ khi có yêu cầu xóa được xác minh và quy trình được duyệt.
- Tái đồng ý chỉ áp dụng cho dữ liệu tương lai kể từ thời điểm hiệu lực mới. Không tự bật lại cờ hoặc đưa lịch sử đã bị loại khỏi nghiên cứu vào snapshot mới.
- Cần định nghĩa xử lý queue offline, lượt ghi trước/sau thời điểm rút, bản CSV đã tải xuống, bản sao lưu và các bản export đã được chia sẻ theo study protocol.
- Các hành vi này cần kiểm thử thứ tự giao dịch, retry, export, offline và audit trước khi được xem là khả dụng.

## 3. Trẻ em và giảm thiểu dữ liệu

- Mặc định không đưa trẻ em vào nghiên cứu; chỉ xem xét khi có protocol, phê duyệt đạo đức/chuyên môn, assent và sự cho phép phù hợp được xác định bởi người có thẩm quyền.
- Với luồng vận hành/luyện tập U18, chỉ lưu mã học viên cần thiết; tên hiển thị và tên trong export phải bị loại. Mã lớp, trường, ngày và lịch sử vẫn có thể làm tăng khả năng nhận diện khi kết hợp, nên không mô tả mã là dữ liệu ẩn danh.
- Không thu ngày sinh, địa chỉ, ảnh khuôn mặt, giọng nói hoặc định danh thiết bị nếu không có nhu cầu đã nêu, căn cứ được chấp thuận và thời hạn cụ thể.
- Không bật video/ghi hình mặc định. Nếu xử lý camera, mặc định xử lý tại thiết bị, không lưu khung hình/clip và không gửi media lên server. Bất kỳ ngoại lệ nào cần đánh giá riêng, thông tin rõ ràng và Owner approval trước khi xây dựng.

## 4. Thời hạn đề xuất và xử lý xóa

Các con số sau chỉ là **đề xuất chưa được phê duyệt**:

| Loại dữ liệu | Đề xuất retention | Điều kiện cần quyết định |
|---|---:|---|
| Kết quả luyện tập gắn hồ sơ lớp | Trong khóa học, sau đó tối đa 90 ngày | Owner xác định ngày bắt đầu tính, ngoại lệ hỗ trợ/đối soát và quy trình xóa. |
| Nhật ký kiểm toán truy cập/export/thay đổi consent | Tối đa 180 ngày | Owner xác định trường cần thiết, chống sửa và cách xóa sau kỳ hạn. |
| Dữ liệu nghiên cứu | Theo study protocol riêng | Chưa có thời hạn mặc định; protocol phải ghi mục đích, tập trường, người truy cập, export, kết thúc nghiên cứu và xóa. |
| Hàng đợi offline và tệp export | Tối thiểu cần cho retry/đối soát; xóa sau khi xác nhận hoặc hết hạn được duyệt | Cần thiết kế cho thiết bị mất, ACK mơ hồ, export đã tải và chuyển thiết bị. |
| Backup | Tách quy trình và lịch riêng | Nêu chu kỳ, quyền truy cập, phục hồi, thời hạn hết vòng quay và cách đáp ứng yêu cầu xóa trong backup. |

Quy trình yêu cầu xóa cần nhận diện người yêu cầu bằng kênh phù hợp, xác định phạm vi và lớp, đánh giá ảnh hưởng lên audit/backup/export, thực hiện bởi vai trò được phép, ghi kết quả audit tối thiểu và báo trạng thái. Chưa có API, giao diện, SLA hay cơ chế xóa nào được xác nhận bởi đặc tả này.

Mọi lần export cần audit actor, mục đích, phạm vi lớp/study, thời gian, loại file, số dòng và định danh request. Không ghi nội dung CSV, credentials, token QR/PIN hay media vào log. Chỉ ghi metadata cần thiết; thời hạn audit tuân theo quyết định được phê duyệt.

## 5. Nghiên cứu và công tắc export

Mỗi study cần protocol riêng nêu câu hỏi, population, các trường thu thập, consent/assent, quyền truy cập, mã hóa/pseudonymization, retention, phân tích, chia sẻ, xử lý rút lui và kết thúc study. Pseudonymized ID không tự động đồng nghĩa anonymous.

Migration `20261128001400_xuat-nghien-cuu-snapshot.sql` tạo công tắc `private.research_export_settings.enabled` mặc định `false` và chặn RPC snapshot khi chưa bật. Source/cấu trúc này không phải phê duyệt nghiên cứu hoặc xác nhận công tắc production vẫn tắt trong một DB tùy ý. Trước khi cho phép sử dụng, xác minh trạng thái thật của DB mục tiêu, phân quyền, study protocol, audit export, rollback và phê duyệt Owner. Trong giai đoạn draft, giữ research gate đóng và không bật bằng tay để demo.

## 6. An toàn nội dung sơ cứu

- Nội dung hướng dẫn phải được chuyên gia y tế đủ năng lực rà soát và phê duyệt trước Pilot. Ghi người rà soát, phiên bản nguồn tham khảo, ngày rà soát và phạm vi thiết bị/đối tượng.
- Không đưa tuyên bố về độ sâu ép tim, chất lượng lâm sàng hoặc ngưỡng an toàn nếu chưa có nguồn y khoa được chấp nhận và kiểm chứng thiết bị phù hợp. Đặc biệt, không suy ra độ sâu từ camera nếu hệ thống không có cảm biến/hiệu chuẩn đã được chuyên gia xác nhận.
- Phân biệt rõ ba trạng thái: **camera-assessed** (tín hiệu camera đã đánh giá trong giới hạn kỹ thuật được tài liệu hóa), **self-confirmed** (người học tự xác nhận) và **unassessed** (không đủ tín hiệu/không đánh giá). Không hiển thị tự xác nhận hoặc không đánh giá như kết quả camera.
- Điểm số là phản hồi luyện tập theo tiêu chí đã mô tả; không phải chứng nhận năng lực, chẩn đoán hoặc xác nhận người học có thể ứng cứu độc lập. Hiển thị giới hạn này ở nơi kết quả được xem.
- Nội dung không thay thế hướng dẫn khẩn cấp, 115, huấn luyện thực hành có giám sát hoặc đánh giá chuyên môn. Quy trình khẩn cấp cần chuyên gia duyệt, không tự suy diễn thêm từ spec này.

## 7. Phạm vi hiện tại và việc cần làm sau phê duyệt

- **Chưa được phê duyệt:** cơ sở riêng cho training/research/operation; retention 90/180 ngày; nghiên cứu U18; quy trình deletion; audit export; backup; nội dung y khoa.
- **Chưa IMPLEMENTED bởi tài liệu này:** UI lựa chọn mục đích; withdrawal/tái-consent theo chính sách mới; deletion workflow; backup purge; audit export hoàn chỉnh; transfer package F03; thay đổi scoring hoặc Vision.
- Migration 01200 hiện tại tách cờ nghiên cứu khỏi bản ghi luyện tập khi rút; D8 `submit_consent` dùng RPC được bảo vệ. Đây là source kỹ thuật hiện có, không chứng minh chính sách P5 đã được phê duyệt và không thay thế tư vấn pháp lý hoặc y khoa.
- Research export snapshot tại 01400 được bảo vệ bởi gate mặc định tắt trong migration source; output vẫn cần đúng protocol, audit và phê duyệt trước khi bật.
- F03 chuyển lượt chờ giữa thiết bị vẫn BLOCKED cho đến khi Owner phê duyệt contract format, nguồn tin cậy, mã hóa, chống replay, xung đột, quyền, deletion và audit. Chỉ sau đó mới hoàn thiện manual F03 test guide.
- Không đổi scoring/Vision trong phạm vi P5. Không sửa `web/vision/*` hay thêm tuyên bố camera/y khoa mới trước review chuyên môn.

## 8. Cổng duyệt

Trước khi implementation, Owner cần ghi quyết định cho: (1) chủ thể/quyền chọn và mục đích, (2) nghiên cứu và protocol, (3) U18, (4) mốc lưu/xóa cho dữ liệu, log, queue, export và backup, (5) cơ chế audit và quyền thao tác, (6) nội dung sơ cứu/các nhãn đánh giá cần cố vấn y tế duyệt, (7) tiêu chí kiểm thử, và (8) điều kiện bật/tắt research gate. Sau đó cập nhật các tài liệu kiến trúc, security, data flow, backlog và test plan liên quan; viết test trước khi đổi policy hoặc source.
