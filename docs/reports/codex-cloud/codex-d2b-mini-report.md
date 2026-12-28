> **Metadata lưu trữ:** Bản lưu báo cáo Codex Cloud do Owner cung cấp ngày 26/11/2026.
> **Trạng thái đối chiếu workspace `668b7ce`:** **`REPORTED — Codex Cloud, chưa có trong workspace và chưa lên GitHub `main`.** Đường dẫn đã căn lại theo cây mã hiện nay. Số dòng gốc chỉ có ý nghĩa lịch sử, xem bản nguyên văn bằng Git tại `3bb3d1f`.

---

# AIdRight — Backend Đ2B-mini

**Trạng thái cuối · DONE — audit và kiểm thử local**

## Mốc 1 · Nguyên nhân và phạm vi ảnh hưởng

- Edge đọc `has_research_consent` trước rồi truyền `p_include_in_research` vào RPC ghi. Hai thao tác dùng hai giao dịch. RPC ghi khóa dòng học viên nhưng dùng cờ đã tính từ trước. RPC rút đồng ý khóa cùng dòng, ghi `withdrawn_at` và xóa các lượt đang có cờ nghiên cứu.
- Khóa hiện tại tuần tự hóa việc ghi và rút đồng ý nhưng chưa bảo vệ lần đọc consent trước khi khóa. Một lượt chờ ghi có thể mang giá trị cũ qua thời điểm rút đồng ý commit. Có thể còn dòng được đánh dấu nghiên cứu sau khi rút. Nếu cấp lại đồng ý, dòng đó có thể đủ điều kiện xuất lại theo bộ lọc hiện tại. [Edge Function](../../../supabase/functions/station/handlers.ts) (mốc cũ L762) · [RPC ghi Đ2A](../../../supabase/migrations/20261126000400_khoa-buoi-khi-ghi-ket-qua.sql)

## Mốc 2 · Kiểm thử trên Supabase local

- Hai kết nối PostgreSQL xác nhận giao dịch ghi thật sự chờ khóa giao dịch rút đồng ý (`pg_blocking_pids`). Rút đồng ý commit trước, `has_research_consent` chuyển sang `false`, nhưng lượt đang chờ vẫn ghi `include_in_research = true`.
- Lượt cũ có cờ `true` bị xóa, lượt cũ có cờ `false` còn. Sau hai commit, RPC xuất nghiên cứu trả 0 dòng vì kiểm tra consent hiện hành. RPC xuất luyện tập vẫn chọn được lượt ghi muộn. Đây là sai lệch cờ và lưu trữ, chưa chứng minh dữ liệu đã lọt vào CSV nghiên cứu.
- Chạy `python3 supabase/tests/station_transaction_checks.py --audit-consent` và tái hiện thành công. Chạy mặc định cùng script để xác nhận hai ca tranh khóa Đ2A đã chuyển vào workspace, đạt 2/2. Script tạo và dọn dữ liệu mẫu riêng. `--audit-consent` là ca mô tả lỗi hiện tại. Khi sửa Đ2B, cần đổi kỳ vọng theo chính sách đã duyệt. [Script kiểm tra](../../../supabase/tests/station_transaction_checks.py)

## Chính sách hiện tại của backend

- `has_research_consent` yêu cầu consent chưa bị rút. Người trưởng thành cần `adult_on`, còn học viên dưới 18 cần cả `school_on` và `parent_on`. Edge chỉ bật cờ nghiên cứu cho lớp thí điểm có consent hợp lệ. [Kiểm tra consent](../../../supabase/migrations/20261126000100_lop-hoc.sql) (mốc cũ L188)
- Luyện tập và nghiên cứu dùng chung bảng `turn_results`. `include_in_research` đánh dấu một lượt có thể dùng cho nghiên cứu, còn `is_test` chỉ phân biệt lượt kiểm tra với lượt tập. Xuất nghiên cứu yêu cầu cờ và consent hiện hành. Xuất luyện tập đọc từ cùng bảng và có thể chọn lượt có cờ nghiên cứu. Rút đồng ý xóa toàn bộ dòng có cờ `true`, nên lịch sử luyện tập cũng mất các dòng ấy. [Rút đồng ý](../../../supabase/migrations/20261126000200_rpc-giang-vien.sql) (mốc cũ L401) · [Xuất luyện tập](../../../supabase/migrations/20261126000200_rpc-giang-vien.sql) (mốc cũ L523) · [Xuất nghiên cứu](../../../supabase/migrations/20261126000200_rpc-giang-vien.sql) (mốc cũ L617)

## Quyết định cần PO chốt

- Khi rút đồng ý, giữ lượt gốc cho hồ sơ luyện tập và loại khỏi nghiên cứu, hay xóa cả lượt gốc. Cần xác định cách xử lý dữ liệu nghiên cứu đã xuất trước đó.
- Mốc hiệu lực áp dụng cho lượt đang gửi hoặc còn offline. Nếu học viên đồng ý lại, cần chốt lượt nào có thể đủ điều kiện nghiên cứu trở lại. Luồng ghi phiếu hiện có thể đặt lại `withdrawn_at` về `null`. [Luồng ghi phiếu](../../../web/instructor/js/api-supabase.js) (mốc cũ L1362)

## Phương án Đ2B chính thức

1. Giữ dòng `students` làm điểm khóa chung, kể cả khi học viên chưa có dòng `consents`. Giữ thứ tự buổi → học viên → trạm của RPC ghi Đ2A. `withdraw_consent` giữ `FOR UPDATE` trên dòng học viên. Các thao tác có thể đổi consent hoặc cấp lại đồng ý cần phối hợp trên cùng khóa trước khi sửa phiếu.
2. Sau khi lấy khóa học viên, đọc lại consent bằng một câu lệnh riêng bên trong RPC ghi tại `READ COMMITTED`, rồi tính điều kiện nghiên cứu và chèn trong cùng giao dịch. Edge lấy cờ từ kết quả RPC thay vì truyền cờ từ lần đọc trước. Nếu rút thắng khóa, lần ghi sau thấy trạng thái đã rút. Nếu ghi thắng khóa, giao dịch rút áp dụng chính sách đã duyệt lên dòng vừa commit.
3. Giữ quyền RPC Đ2A, đối chiếu buổi và học viên, UUID chống trùng và hợp đồng retry. Viết ca cho cả hai thứ tự tranh khóa, lần cấp lại đồng ý nếu được phép, và kết quả xuất theo chính sách PO đã chốt.

## File và tình trạng bàn giao

- Thêm báo cáo `BACKEND_D2B_MINI_CHECKPOINT.md` và [script kiểm tra tái sử dụng](../../../supabase/tests/station_transaction_checks.py).
- Đợt này dùng backend Đ1 và Đ2A hiện có để audit. Migration, logic consent và frontend giữ nguyên. Thay đổi chỉ nằm trong workspace Cloud dưới dạng uncommitted changes.
