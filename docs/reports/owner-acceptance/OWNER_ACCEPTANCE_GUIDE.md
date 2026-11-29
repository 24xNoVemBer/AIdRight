# AIdRight · Hướng dẫn Owner Acceptance

**Hồ sơ cập nhật 29/11/2026 · baseline `backend/final-polish-20261129` · `cd1f9c99bc84d340e8037887971ed958026e512a`**

Đối tượng nghiệm thu là HEAD cộng working tree được khóa bằng `source.manifest.sha256` trong gói bàn giao. P0 đã được Owner nghiệm thu trước đó. Hồ sơ dùng cho quyết định kỹ thuật trên bản local và xác định điều kiện trước Staging/Pilot. Các quyết định mới vẫn do Owner ghi.

**Các cập nhật kỹ thuật cần xem trước khi chọn nghiệm thu.** O01 giữ lượt luyện tập khi rút consent bằng cách hạ cờ nghiên cứu. D4 mã hóa token QR thật; round-trip đã được kiểm tra bằng Chromium/ZBar và kiểm tra camera trên thiết bị thật vẫn còn. Retry R03 hiện so sánh toàn bộ nội dung lượt. R08 có migration 01150 để giới hạn ghép hồ sơ tạm và giữ audit/provenance. R12 có snapshot nghiên cứu nhất quán tại migration 01400; xuất nghiên cứu thật vẫn bị khóa.


Bản Final Backend Polish có migration đến `01400`. [Checkpoint](../2026-11-28-final-backend-polish-checkpoint.md) là bằng chứng lịch sử của đợt kiểm tra local ngày 28/11; [bằng chứng](BACKEND_ACCEPTANCE_EVIDENCE.md) ghi rõ phần nào được bổ sung từ Final Polish và phần nào chỉ là kết quả baseline trước đó. Ma trận và hướng dẫn manual dùng cổng nghiên cứu mặc định tắt. Owner điền kết quả và quyết định sau khi tự kiểm tra.

Audit hiện hành dùng baseline `cd1f9c9` cộng working tree, ledger local đến `01700`. Xem [báo cáo audit](../../../FINAL_ACCEPTANCE_AUDIT_REPORT.md) cho bằng chứng mới và F03 còn BLOCKED.

## Cách dùng hồ sơ

1. Mở ma trận và chọn một mã `R01`–`R13`. Đọc cùng mục ở tài liệu bằng chứng và tìm đoạn **INSUFFICIENT EVIDENCE** nếu có.
2. Yêu cầu reviewer diễn giải assertion, cho biết kết quả nào sẽ bác bỏ yêu cầu, rồi đối chiếu log. Chạy ca thao tác phù hợp và điền kết quả. Yêu cầu về RLS, rollback và tranh khóa cần chuyên gia hoặc bộ test tự động.
3. Ghi quyết định của mình trong ma trận. Với `CONDITIONAL ACCEPT`, ghi điều kiện, người phụ trách và thời hạn. Với `DEFER`, ghi bằng chứng hoặc quyết định nghiệp vụ còn cần để mở lại.

Khi đính kèm bốn Markdown cho ChatGPT, có thể dùng yêu cầu sau.

> Giúp tôi nghiệm thu AIdRight theo từng mã R01–R13. Hãy giải thích cách test chứng minh hành vi, nêu bằng chứng phản bác và đặt câu hỏi nghiệp vụ cho tôi. Phân biệt kết quả local, thao tác manual và thử nghiệm cần chạy thêm. Giữ trống quyết định của Owner cho đến khi tôi chọn.

[Bằng chứng](BACKEND_ACCEPTANCE_EVIDENCE.md) · [Kiểm thử thủ công](OWNER_MANUAL_ACCEPTANCE_TESTS.md) · [Ma trận](OWNER_ACCEPTANCE_DECISION_MATRIX.md)

## Đ1 · Security Hardening — R01, R02

- **Yêu cầu và vấn đề.** Giảng viên chỉ thao tác lớp của mình. Trình duyệt không có quyền bảo trì bảng hay trực tiếp đổi trạng thái buổi. Dữ liệu trạm phải đúng schema và tối đa 64 KiB. Ẩn nút trên UI không thay đổi quyền cấp trong DB.
- **Kiến thức cần biết.** ACL quyết định role được gọi hàm hay làm thao tác gì. RLS quyết định role thấy và sửa dòng nào. RPC là hàm backend được gọi qua API. Hàm `SECURITY DEFINER` dùng quyền người tạo hàm, nên cần kiểm tra chủ lớp. `service_role` thuộc ranh giới server.
- **Giải pháp và lý do.** RLS theo chủ lớp, ACL hạn chế cột và quyền nhạy cảm, helper consent giới hạn role, Edge kiểm schema/kích thước và DB kiểm lại giới hạn JSONB. DB bảo vệ các đường đi qua quyền đã cấp. Kiểm ngay ở Edge cho mã lỗi rõ trước bước ghi.
- **Tiêu chí.** Chấp nhận khi A/B chỉ đọc hoặc ghi lớp của mình, `anon` bị chặn đúng theo ACL/RLS, role trình duyệt thiếu quyền bảo trì và yêu cầu quá giới hạn nhận 413. Từ chối nếu quan sát quyền dư, dữ liệu lớp người khác hoặc payload bị cấm vẫn được ghi.
- **Bằng chứng và cách làm lại.** R01–R02 trích các policy, grants và test quyền. Chạy ca hai tài khoản manual, rồi dùng pgTAP và test Edge để xác minh ranh giới. Test schema và 64 KiB chứng minh hợp đồng payload. Việc xác nhận ảnh/video luôn ở thiết bị cần quan sát mạng trên thiết bị thật.
- **Câu hỏi Owner.** Tôi chấp nhận phạm vi local nào? Gate zero media egress và bảo vệ credentials nào cần bằng chứng thực tế trước Pilot? [R01–R02](BACKEND_ACCEPTANCE_EVIDENCE.md#r01)

## Đ2A · Transaction và Concurrency — R03

- **Yêu cầu và vấn đề.** Đóng buổi phải ngăn lượt mới. Gửi lại một lượt phải giữ đúng buổi và học viên. Nếu kiểm trạng thái và ghi ở hai thao tác tách nhau, thao tác đóng có thể chen giữa.
- **Kiến thức cần biết.** Transaction gom các bước để cùng commit hoặc rollback. Row lock khiến hai thao tác trên cùng dòng chờ nhau. UUID là định danh một lượt. Idempotency giữ hiệu ứng ghi ở mức một lần trong phạm vi thiết kế.
- **Giải pháp và lý do.** `record_station_result` khóa buổi → học viên → trạm và dùng khóa chính UUID. `end_class_session` khóa cùng buổi ở chế độ xung đột. Kiểm trạng thái trong transaction giữ quyết định và ghi dữ liệu cùng nhau.
- **Tiêu chí.** Đóng trước ghi 0 dòng. Ghi trước giữ đúng 1 dòng rồi buổi đóng. Trong buổi mở, cùng UUID/buổi/học viên giữ 1 dòng, lệch buổi hoặc học viên trả 409. Từ chối nếu xuất hiện dòng mới sau đóng, dòng lặp hoặc gắn nhầm.
- **Bằng chứng và cách làm lại.** Kết quả baseline 27/11 kiểm tra hai thứ tự khóa và Edge trả 201/200/409. Final Polish bổ sung migration `01350`: cùng UUID chỉ được ACK nếu buổi, học viên gốc, module, cấp độ, outcome, timestamp và JSONB khớp; payload khác trả 409. Checkpoint ghi 9/9 ca Edge live, gồm replay qua ghép có provenance và kiểm tra đồng thời. Manual xác nhận hiển thị lượt; tranh khóa cần script PostgreSQL.
- **Giới hạn và câu hỏi Owner.** Replay lịch sử qua hồ sơ đã ghép được hỗ trợ khi có provenance. Lượt chưa xác nhận sau đóng cần O05; ghép legacy không có provenance và vòng đời khóa sau khi xóa lớp còn giới hạn riêng. [R03](BACKEND_ACCEPTANCE_EVIDENCE.md#r03)

## Đ2B · Consent Locking — R04

- **Yêu cầu và vấn đề.** Cờ nghiên cứu phải phản ánh thứ tự hoàn tất giữa ghi lượt và rút/nộp phiếu. Tính cờ trước transaction có thể dùng dữ liệu cũ.
- **Kiến thức cần biết.** Khóa học viên cho các thao tác một điểm chờ chung, kể cả khi chưa có dòng phiếu. Ở `READ COMMITTED`, statement mới sau khi có khóa đọc được thay đổi vừa commit.
- **Giải pháp và lý do.** Ghi lượt, nộp phiếu và rút phiếu phối hợp trên khóa học viên. Từ 01600, marker client chưa đủ bằng chứng để bật cờ nghiên cứu cho lượt mới. DB giữ giờ nhận và thời điểm thiết bị báo trong hai trường riêng. Trình duyệt chỉ đổi phiếu qua RPC. Khi rút, migration `01200` giữ lượt đào tạo và đặt `include_in_research=false` cho nguồn cùng các lượt provenance liên quan.
- **Tiêu chí.** Rút trước phải ghi cờ false. Ghi trước rồi rút giữ UUID/lượt nhưng loại khỏi export nghiên cứu mới. Nộp lại phiếu không bật ngược cờ lịch sử theo ca đã test. Từ chối nếu thứ tự nào dùng consent cũ hoặc giảng viên ngoài lớp đổi được phiếu.
- **Bằng chứng và cách làm lại.** Checkpoint 28/11 ghi ca Edge live sau sửa; R04 còn yêu cầu đối chiếu cả CSV luyện tập/nghiên cứu trước và sau rút. CSV đã phát hành, lượt offline và chính sách retention chưa được chốt.
- **Câu hỏi Owner.** Mốc nào áp dụng cho lượt offline và CSV đã xuất? Có chấp nhận cơ chế local với điều kiện chốt `POL-01` trước Pilot không? [R04](BACKEND_ACCEPTANCE_EVIDENCE.md#r04)

## Đ3A · Atomicity và Idempotency — R05, R06

- **Yêu cầu và vấn đề.** Lớp, danh sách học viên và lịch phải xuất hiện đầy đủ cùng nhau. Khi mất phản hồi sau commit, gửi lại có thể tạo thêm lớp.
- **Kiến thức cần biết.** Atomicity xử lý lỗi giữa các bước ghi. Idempotency xử lý lần gửi lại cùng khóa. Khóa duy nhất theo giảng viên và UUID phân phạm vi các yêu cầu. Fingerprint đại diện cho dữ liệu có hiệu lực.
- **Giải pháp và lý do.** `create_class_atomic` ghi ba bảng trong một transaction và lấy chủ lớp từ `auth.uid()`. Overload bốn tham số dùng bảng nội bộ để giữ UUID và fingerprint. Web giữ khóa cho tới khi nhận được ID lớp hợp lệ. DB xử lý đồng thời giữa nhiều kết nối, đồng thời chữ ký cũ vẫn gọi được.
- **Tiêu chí.** Roster/lịch sai để lại 0 lớp hoặc học viên dở. Cùng giảng viên, UUID và dữ liệu hiệu lực trả cùng ID lớp, payload khác trả 23505. Rollback cho phép thử lại. Cùng UUID của giảng viên khác độc lập. Từ chối nếu ghi một phần, tạo lớp trùng trong phạm vi này hoặc lộ roster tài khoản khác.
- **Bằng chứng và cách làm lại.** R05 có pgTAP làm lỗi ở roster/lịch. R06 có hai kết nối, mock xác thực chậm và smoke PostgREST bỏ phản hồi thành công sau commit. Manual kiểm thông tin lớp, lịch và thao tác nhấn gửi. Tình huống mất ACK sau commit cần harness tự động.
- **Giới hạn và câu hỏi Owner.** Retry sau reload cần cùng payload, phiên tab và sessionStorage khả dụng. Sau chỉnh sửa, replay đọc dòng hiện tại. Xóa lớp dọn ánh xạ theo FK. Chữ ký ba tham số giữ tương thích và có bảo đảm atomicity. Tôi có cần chống trùng thêm cho tab mới, thiết bị khác hoặc lớp đã xóa không? [R05–R06](BACKEND_ACCEPTANCE_EVIDENCE.md#r05)

## Đ3B · Student Identity và Data Integrity — R07, R08

- **Yêu cầu và vấn đề.** Mở trạm phải theo trạng thái buổi và hạn QR. Lượt mới phải gắn đúng học viên, buổi, trạm. Chống ghi tên lớp dưới 18 kể cả khi ghi đồng thời.
- **Kiến thức cần biết.** Foreign key riêng lẻ xác nhận ID tồn tại. Quan hệ chéo còn đòi hỏi các ID thuộc cùng lớp và đúng buổi. ACL cột giới hạn thao tác từ trình duyệt. Các khóa phối hợp bảo vệ những đường ghi dùng chung quy tắc.
- **Giải pháp và lý do.** `open_station_atomic` kiểm buổi dưới khóa và lấy thời gian sau khi chờ. RPC ghi kết quả đọc `merged_into` dưới khóa học viên. Trigger dùng khóa lớp để bảo vệ tên dưới 18. Migration `01050` là baseline về ACL cột; migrations `01100` và `01150` bổ sung ràng buộc quan hệ ghi và RPC ghép có audit/provenance. Ghép chỉ nhận hồ sơ tạm chưa ghép sang hồ sơ chính thức chưa ghép cùng lớp; lưu UUID, nội dung và thời điểm lượt.
- **Tiêu chí.** Đóng trước tạo 0 trạm, mở trước thì trạm đó sẽ đóng khi buổi kết thúc. Ca đã đặc tả phải ngăn địa chỉ học viên lệch lớp, lượt mới ghi vào hồ sơ đã ghép và lưu tên lớp dưới 18. Heartbeat và import chỉ tham chiếu học viên chưa ghép cùng lớp. Định danh gốc chỉ dùng cho provenance và xác minh retry. Từ chối nếu lỗi này xuất hiện trên đường đã test.
- **Bằng chứng và cách làm lại.** Baseline R07–R08 có các ca hai kết nối, pgTAP quyền cột và test Edge. Final Polish bổ sung 01100/01150 và kiểm tra ghép, audit, provenance, preflight dữ liệu cũ và FK quan hệ. D4 mã hóa token hiện hành vào QR; Chromium/ZBar round-trip đã đạt. Kiểm tra camera trên thiết bị thật vẫn cần chạy. Chi tiết và phân biệt evidence theo thời điểm ở [R07–R08](BACKEND_ACCEPTANCE_EVIDENCE.md#r07).
- **Giới hạn và câu hỏi Owner.** Hiệu chỉnh giữa hai hồ sơ chính thức và ghép legacy thiếu provenance cần quy trình riêng. 01550 kiểm dữ liệu cũ trước khi thêm ràng buộc. 01700 bảo vệ đích và buổi của lượt đã có provenance. Số trạm hiện kiểm 1–6. Quy tắc xóa hồ sơ được nêu tại O02/O03 trong [ma trận](OWNER_ACCEPTANCE_DECISION_MATRIX.md).

## Đ4 · Offline Reliability — R09, R10

- **Yêu cầu và vấn đề.** Lượt offline phải giữ UUID, buổi và học viên. Một mục lỗi vĩnh viễn không cản mục hợp lệ. Chỉ báo đã lưu khi thực sự ghi bền.
- **Kiến thức cần biết.** ACK là phản hồi xác nhận của server. IndexedDB có transaction, thành công của từng lệnh chưa xác nhận commit. Backoff quy định khoảng chờ thử lại. Cách ly giữ lượt lỗi cho bước đối soát.
- **Giải pháp và lý do.** Chỉ loại mục khi ACK đúng UUID và ghi lại queue thành công. Lỗi riêng của mục gắn metadata trên mục gốc, lỗi toàn phiên dừng gửi, lỗi mạng và lỗi dịch vụ tạm thời có backoff. Khâu lưu chờ commit. Hai bản legacy khác nhau được giữ để tránh chọn nhầm. Với bản giống nhau, commit bản gốc trước khi dọn bản sao.
- **Tiêu chí.** Sau mất mạng vẫn còn đúng định danh. Retry trong đúng buổi và chỉ loại mục sau ACK. Lỗi một mục không cản mục sau. Lỗi đọc, commit hoặc ACK sai giữ dữ liệu gốc và báo trạng thái tương ứng. Từ chối nếu mất, đổi hoặc gửi nhầm lượt.
- **Bằng chứng và cách làm lại.** R09–R10 có mock mạng, lỗi đọc, abort IndexedDB, ACK sai và phục hồi mirror. O05 D6 gọi RPC kiểm chủ lớp trước khi đọc storage; RPC chỉ ghi audit và không đổi lượt. Focused test O05 đạt 6/6. Manual M09b kiểm đường này trên thiết bị tổng hợp trước khi chấp nhận quy trình. Bằng chứng còn thiếu cho eviction, nhiều tab thiếu Web Locks, token mất và buổi đã đóng.
- **Câu hỏi Owner.** Ai đối soát lượt cách ly, đã đóng hoặc có ACK mơ hồ? Với hai bản legacy, ai xác minh bản đúng? Thiết bị và tình huống nào bắt buộc trước Pilot? [R09–R10](BACKEND_ACCEPTANCE_EVIDENCE.md#r09)

## Đ5 · Performance và Scalability — R11, R12

- **Yêu cầu và vấn đề.** Roster phải đủ, đúng quyền và giảm số yêu cầu theo học viên. CSV phải vượt giới hạn 1.000 dòng mỗi lần gọi PostgREST; snapshot nghiên cứu phải nhất quán trong một statement.
- **Kiến thức cần biết.** N+1 là đọc danh sách rồi gọi thêm theo từng dòng. RPC gộp giảm số lượt đi-về đến DB. Phân trang đọc theo nhiều yêu cầu. Mỗi trang có thể thấy snapshot khác khi dữ liệu đang thay đổi.
- **Giải pháp và lý do.** `station_roster_view` trả JSON aggregate sau khi kiểm token và cập nhật heartbeat. Từ 01650, luyện tập dùng một RPC snapshot cho metadata lớp và toàn bộ dòng. D6 xác nhận phản hồi rồi mới tải. Migration `01400` cung cấp snapshot nghiên cứu có timestamp UTC, scope, quyền chủ lớp và consent; cổng xuất thật mặc định tắt.
- **Tiêu chí.** Fixture 1.250 học viên trả đủ qua một RPC và giữ ý nghĩa các cờ, thứ tự, quyền và tên dưới 18. CSV luyện tập phải đủ hơn 1.000 dòng, mã học viên duy nhất và đúng thứ tự. Tài khoản khác bị từ chối. Lỗi RPC hoặc phản hồi sai cấu trúc dừng xuất file.
- **Bằng chứng và cách làm lại.** Evidence R11/R12 phía dưới còn có đoạn baseline lịch sử; phần bổ sung Final Polish ghi rõ 28 ca pgTAP snapshot, 1.004 dòng trong cùng snapshot và ca hai kết nối, cùng lỗi trang hai không tải file một phần. Benchmark local tuần tự không phải tải đồng thời. Audit F08 tái hiện trùng dòng giữa hai trang cũ và kiểm snapshot mới qua PostgREST với 1.251 dòng duy nhất. Ca MVCC kiểm merge, thêm học viên và lưu trữ lớp.
- **Câu hỏi Owner.** Snapshot và quyền đã có kiểm thử local; nghiên cứu thật vẫn khóa do chính sách chưa chốt. Ngưỡng tải và thời gian phản hồi nào bắt buộc trước Pilot? [R11–R12](BACKEND_ACCEPTANCE_EVIDENCE.md#r11)

## Điều kiện chuyển sang Đ6 — R13

Anti hoặc chuyên gia độc lập có thể chạy lại R01, R03, R04, R07 và R08 để xác minh quyền và tranh khóa thật. Thiết bị thật phục vụ R09–R10. Staging HTTPS, SMTP, backup/restore, rollback release và gate nghiệp vụ/y khoa cần kết quả riêng trước Pilot. [R13](BACKEND_ACCEPTANCE_EVIDENCE.md#r13) · [Ma trận quyết định](OWNER_ACCEPTANCE_DECISION_MATRIX.md)
