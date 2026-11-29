# F03 — Teacher-approved Late Recovery

## Trạng thái

Candidate Final Backend Closure triển khai qua `02000` và `02050`. Phạm vi duyệt trên thiết bị gốc đã có kiểm chứng local. Manifest và log tại [báo cáo closure](../../FINAL_BACKEND_CLOSURE_REPORT.md). Candidate 40 tệp đến `01900` giữ [bằng chứng Post-Audit lịch sử](../../POST_AUDIT_REMEDIATION_REPORT.md). Chuyển lượt sang thiết bị khác vẫn **BLOCKED**.

## Quyết định

Giữ hai bước tách biệt: `assess_offline_recovery` cung cấp đánh giá cho từng mục queue; giáo viên chủ lớp có thể gửi quyết định riêng qua `review_offline_recovery`. Không tự nhập một lượt muộn. Lượt mới chỉ được nhận khi teacher attests thời gian hoàn thành gốc trong cửa sổ buổi và có loại bằng chứng được chấp nhận. Các lượt đã có trên server được xác nhận như hiện tại, không bị sửa lịch sử hoặc cờ nghiên cứu.

## Nguồn thời gian và điều kiện

- Cửa sổ buổi là `class_sessions.started_at` đến `class_sessions.ended_at` do server ghi. Thời gian hoàn thành gốc trong `p_item` phải thỏa `started_at <= timestamp < ended_at`. Timestamp phải giữ nguyên; không cho phép sửa hay thay bằng giờ review.
- Hạn review của lượt mới là 24 giờ sau `ended_at` theo đồng hồ server. Khi quá hạn, không thể accept lượt mới. `confirmed_existing` luôn có thể được xác nhận, kể cả sau hạn.
- Accept lượt mới cần `teacher_observed` hoặc `supervisor_confirmed` và lý do. Server lưu xác nhận thời gian là `teacher_attested`, đồng thời giữ nguyên timestamp gốc. Reject cần lý do và dùng `teacher_observed`, `supervisor_confirmed` hoặc `insufficient_evidence` làm `evidence_type`.
- Đánh giá/accept không làm lượt được đưa vào nghiên cứu: lượt mới được ghi với `include_in_research=false`. Existing match giữ nguyên kết quả, timestamp, provenance, lịch sử và mọi research flags hiện có.
- Lớp phải thuộc caller và buổi phải đóng, có đủ timestamp. Lớp archive, dữ liệu đã merge/không nhất quán, nguồn đã ghép, sai lớp/buổi/trạm hoặc thiếu thời gian xác minh bị fail closed. Không mở lại buổi, không thay đổi queue/mirror và không đi qua endpoint ghi thường.

## API contract

### Đánh giá theo từng mục

`assess_offline_recovery(p_class_id uuid, p_items jsonb, p_reason text)` tiếp tục dùng JWT giảng viên và kiểm quyền chủ lớp trước thao tác. Giữ nguyên giới hạn payload hiện hành. Phản hồi mỗi mục giữ `index`, `status`, `verification` và cung cấp:

`result_id`, `fingerprint`, `student_code`, `session_kind`, `session_started_at`, `session_ended_at`, `review_deadline`, `can_accept`, `can_reject`, `final_decision`.

`can_accept`/`can_reject` phản ánh điều kiện hiện tại của mục và caller. `final_decision` là boolean cho cùng UUID và fingerprint. `disposition` và `reviewed_at` cung cấp quyết định và thời điểm đã lưu nếu có. `confirmed_existing` tiếp tục biểu thị kết quả server đã khớp UUID, nội dung chuẩn hóa, định danh gốc và quan hệ buổi/trạm tương ứng. Mục chưa có match được đánh giá theo thời gian gốc, trạng thái buổi, deadline và quan hệ nguồn; assessment không tự ghi kết quả.

### Quyết định của chủ lớp

Hàm mới, yêu cầu JWT `authenticated` và chủ sở hữu lớp:

```text
review_offline_recovery(
  p_class_id uuid,
  p_item jsonb,
  p_fingerprint text,
  p_decision text,
  p_evidence_type text,
  p_reason text
)
```

- `p_decision`: `accept` hoặc `reject`.
- `p_evidence_type`: `teacher_observed` hoặc `supervisor_confirmed`; riêng reject cho phép thêm `insufficient_evidence`.
- Accept chỉ hợp lệ khi actor đã đối soát chính envelope, item chưa có kết quả server tương ứng, buổi đã đóng với timestamp hợp lệ, timestamp gốc thuộc `[session_started_at, session_ended_at)`, review chưa quá `review_deadline`, evidence type là `teacher_observed` hoặc `supervisor_confirmed`, và có reason.
- Reject yêu cầu reason. Existing match không được chuyển thành một kết quả mới hoặc ghi đè.
- Quyết định được ổn định theo `result_id` và fingerprint chính xác. Cùng UUID và fingerprint nhận quyết định đầu tiên, kể cả khi lần gọi sau yêu cầu hành động đối nghịch. Nội dung xung đột bị từ chối và quyết định cũ giữ nguyên.
- Server lấy actor từ `auth.uid()`, kiểm JWT giảng viên/chủ lớp, khóa lớp → buổi → học viên → trạm → UUID và đọc lại điều kiện dưới khóa. Việc ghi kết quả chấp nhận cùng audit/receipt diễn ra nguyên tử. Actor, lý do, evidence type, fingerprint, quyết định và thời điểm được audit. Không lưu thêm bản media.

### Trạng thái đánh giá

| Trạng thái | Ý nghĩa |
|---|---|
| `confirmed_existing` | UUID, fingerprint/nội dung và định danh gốc khớp kết quả server. Có thể xác nhận sau deadline; không đổi lịch sử hoặc research flags. |
| `pending_review` | Chưa có kết quả khớp; chờ quyết định có thẩm quyền hoặc thiếu điều kiện. |
| `accepted_late` | Receipt của quyết định chấp nhận với `teacher_attested`. Assessment kế tiếp thấy `confirmed_existing` và trả kèm disposition đã lưu. |
| `rejected` | Quan hệ lớp/buổi/học viên/trạm mâu thuẫn hoặc quyết định reject đã được ghi. |
| `conflict` | UUID tồn tại nhưng fingerprint/nội dung/định danh khác; quyết định không được ghi đè. |

## Bàn giao D6 cho UI/UX V2

- Xác thực giảng viên trước khi đọc mirror hoặc gọi review. Hiển thị mã học viên, loại buổi, giờ gốc được khai, mốc bắt đầu/kết thúc server, hạn duyệt, lý do xác minh và trạng thái. Accept yêu cầu chọn bằng chứng, lý do và xác nhận. `review_window_expired`, `review_not_eligible`, `assessment_required`, `fingerprint_mismatch`, `result_id_conflict` và `not_owner` phải thể hiện rõ.
- Receipt có `result_id`, `fingerprint`, `status`, `verification`, `reviewed_at`. Lưu hold bền trước request. Sau ACK hợp lệ, commit receipt gắn với SHA-256 envelope cục bộ. Mất ACK hoặc lỗi storage giữ hold và nguồn. Đối soát lại cùng profile để hoàn tất. Lượt độc lập vẫn flush nếu storage bình thường.
- D6 giữ hai bản hợp lệ riêng. Hai bản cùng UUID khác dữ liệu, hoặc mirror thật sự không đọc được, chỉ cho đối soát. Mirror chưa từng có không phải lỗi. Quyết định terminal, queue nguồn và mirror không bị xóa theo thao tác duyệt.
- Phiên giảng viên ưu tiên sessionStorage với fallback bộ nhớ. Đăng xuất cục bộ trước khi trả thiết bị dùng chung. Web Locks phối hợp giữa tab khi khả dụng. Fallback khóa cùng tiến trình. Owner Auth vẫn cần trên thiết bị gốc.
- Phạm vi thiết bị gốc được áp dụng trong D6. JWT, fingerprint và bằng chứng được khai không chứng minh thiết bị vật lý; hợp đồng server không nhận media hoặc station token. Import tệp legacy chỉ compare-only. Không có producer cross-device.

`02050` giữ nguyên mốc server của buổi đã đóng, kể cả đường cập nhật đặc quyền. RPC đóng buổi lặp lại với giá trị cũ vẫn hợp lệ. Mốc thiếu của dữ liệu legacy tiếp tục fail closed. Windows, thiết bị thật, Staging và manual của Owner theo cổng riêng.
