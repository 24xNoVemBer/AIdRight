# Lộ trình đề xuất

[MVP hiện tại](../README.md) · [Phép thử](TECHNICAL_VALIDATION.md) · [Định hướng thị trường](PRODUCT_STRATEGY.md) · [Phân công](CONTRIBUTIONS.md)

| Ưu tiên | Công việc kế tiếp | Điều kiện để báo cáo tiến bộ |
|---|---|---|
| 1. Độ tin cậy của bản demo | Đo thời gian lên nhịp, đổi cảnh báo và số lần đếm thiếu trên thiết bị. Tách lỗi quyền camera khỏi lỗi tải model. | Có biên bản theo thiết bị, cả lượt thất bại và giới hạn. So sánh cùng tín hiệu trước và sau khi đổi tham số. |
| 2. Phản hồi khi thiếu dữ liệu | Rà soát cùng người phụ trách chuyên môn cách hiển thị kết quả khi thiếu mẫu. Kiểm tra lộ trình cấp 1–3 và cảnh báo trên nhiều góc máy. | Thống nhất tiêu chí chưa đủ bằng chứng, có test hồi quy trước khi sửa quy tắc điểm. |
| 3. Thử lớp nhỏ | Chạy lại Edge, RLS, luồng trạm qua mất mạng, quyền truy cập và việc xóa dữ liệu trên máy dùng chung. | Dùng dữ liệu giả trước, có phê duyệt chuyên môn, đồng ý và cơ chế quản lý dữ liệu trước thí điểm. |
| 4. Đào tạo theo tình huống | Từ tình huống tuyến tính cấp 3, bổ sung lựa chọn hành động rồi chuyển đến bài thực hành tương ứng. | Kịch bản được duyệt, tách điểm quyết định, bước tự xác nhận và tín hiệu quan sát được. |
| 5. Bộ kit cảm biến | Nghiên cứu manikin thương mại, tích hợp cảm biến không phá hủy và đo đại lượng camera chưa đo được. Thử riêng cảm biến và manikin tham chiếu trước khi ghép mốc thời gian với camera. Chỉ triển khai khi có nguồn lực. | Có nguyên mẫu, giao thức, hiệu chuẩn và sai số so với chuẩn độc lập trước khi công bố. |

## Lộ trình module

Bảng trên nói về độ chín của nền tảng. Bảng này nói về thứ tự mở thêm tình huống sơ cứu. Mỗi module phải có ít nhất một việc quan trọng mà máy theo dõi được, bằng camera, màn hình cảm ứng hoặc lựa chọn của người học.

| Module | Trạng thái | Cách theo dõi | Điều kiện trước khi làm tiếp |
|---|---|---|---|
| CPR | Có trong MVP | Camera: nhịp ép, tay rời, nhấc nạn nhân | Thử thêm người, thiết bị và góc máy. |
| Cầm máu | Có trong MVP | Màn hình cảm ứng: thời gian giữ, số lần nhấc tay | Không đo lực ép. |
| **Đột quỵ** | **Module lớn tiếp theo, sau MVP. Chưa có spec và mã nguồn.** | Lựa chọn của người học: nhận ra dấu hiệu, thời gian đến lúc quyết định gọi 115. Không dùng camera, không chẩn đoán người thật. | Cố vấn y tế duyệt nội dung. Cần làm thêm phần rẽ nhánh theo lựa chọn (mục 4 ở bảng trên). |
| Tư thế nằm nghiêng an toàn (gồm co giật), hóc dị vật | Cần thử kỹ thuật trước khi cam kết | Dự kiến dùng camera | Có dữ liệu thử cho thấy đo được, kể cả khi hai người che khuất nhau. |
| CPR nhũ nhi, rắn cắn, tai nạn giao thông | Để sau | Chưa chốt | Cần chuyên gia và nội dung được duyệt. |

Chưa cam kết mốc phát hành, đối tác, bộ dữ liệu mới hoặc phần cứng. [Quyết định cầm máu không dùng camera](adr/0007-cam-mau-khong-dung-ai-d1.md) vẫn áp dụng cho phiên bản này.
