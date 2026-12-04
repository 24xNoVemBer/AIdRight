# Đ6 · Kế hoạch kiểm chứng Staging và Pilot

Trạng thái `PLANNED`. Áp dụng sau khi Owner nghiệm thu các batch backend local và duyệt mở môi trường Staging. Bằng chứng hiện có nằm ở [Engineering Progress Checkpoint](../reports/2026-11-27-backend-autonomous-checkpoint.md).

| Mốc | Việc cần thực hiện | Điều kiện đạt |
|---|---|---|
| 1 · Bàn giao release | Đối chiếu hash source, manifest PWA, thứ tự migrations và hợp đồng RPC. Chuẩn bị backup, diễn tập restore trên DB thử nghiệm và ghi cách quay lại phiên bản Web/Edge tương thích nếu rollout lỗi. | Có bản restore kiểm chứng và phương án quay lui cho migration tiến. |
| 2 · Staging tách biệt | Theo `OPS-01/02/03`, thiết lập Supabase Staging, HTTPS, quản lý secret phía server, signup theo phạm vi giảng viên và SMTP. Triển khai migration trước Edge và Web/PWA theo thứ tự tương thích. Dùng dữ liệu tổng hợp. | Kiểm tra migration ledger, quyền API, RLS, Edge và Auth qua HTTPS. Khôi phục mật khẩu chạy bằng tài khoản thử. |
| 3 · Kịch bản lớp | Trên iOS Safari và Android Chrome, tạo và retry lớp, mở/đổi QR, ghi kết quả, đóng buổi, ngắt mạng và reload cùng phiên, xem queue chờ, xuất CSV lớn, cấp và rút phiếu theo baseline kiểm thử. | UUID, học viên và buổi gốc được bảo toàn. Phân tách dữ liệu luyện tập/nghiên cứu theo chính sách được duyệt. Lưu kết quả đo và bằng chứng thao tác. |
| 4 · Sẵn sàng thí điểm | Owner và nhóm nghiên cứu chốt `POL-01`, retention, phiếu lớp dưới 18 và đối soát các lượt nằm ngoài phiên đang mở. Cố vấn y tế và Han chốt `MED-01` cùng đánh giá Vision trên thiết bị. | Owner duyệt mở Pilot sau các cổng chuyên môn, quyền riêng tư và kiểm chứng thiết bị. |

Theo dõi lỗi RPC/Edge, tỉ lệ gửi lại, số lượt cần đối soát và thời gian phản hồi roster/CSV bằng số liệu tổng hợp. Hạn chế log ở mã lỗi và ID kỹ thuật cần truy vết. Tài liệu nghiệm thu theo [Definition of Done](../engineering/DEFINITION_OF_DONE.md).

### Điều kiện Final Backend Polish trước Đ6

Dùng [checkpoint hiện hành](../reports/2026-11-28-final-backend-polish-checkpoint.md) và [ma trận nghiệm thu](../reports/owner-acceptance/OWNER_ACCEPTANCE_DECISION_MATRIX.md). Thứ tự release local đã xác minh gồm DB đến `01400`, Edge, Instructor/PWA và precache. Staging cần kiểm rõ rollback khi client/Edge không cùng phiên bản, quyền Supabase và có diễn tập restore dữ liệu tổng hợp. CSV nghiên cứu thật tiếp tục tắt đến khi duyệt POL-01 và quy trình CSV đã tải. Chạy camera thiết bị thật, offline reload cùng origin, audit đối soát, lịch sử archive và quy trình consent dưới 18. Cố vấn y khoa và Han tiếp tục duyệt MED-01/Vision theo cổng Pilot.
