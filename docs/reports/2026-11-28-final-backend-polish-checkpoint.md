# AIdRight · Final Backend Polish · Progress Checkpoint

**Snapshot đầu đợt:** `handoff/20261127`, HEAD `19797a07b66c3f5df0c565ad9b2f5b4e70664e0e`, cộng working tree Đ1–Đ5 và bốn hồ sơ Owner Acceptance. Stash cũ `0a8d9baa798963f8a776c3d37206ebda4f2d23b8`. Backup trước sửa `/workspace/scratch/aidright-recovery-wip.0YT4LC`, đã diễn tập phục hồi 117 tệp và kiểm SHA-256.

| Đợt | Kiểm tra bắt buộc | Trạng thái |
|---|---|---|
| Fix 1 | QR D4→C1 round-trip, điều kiện mở/đóng. O03 khóa ghép và audit. O04 kiểm dữ liệu cũ, ràng buộc quan hệ ở tầng DB. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| Fix 2 | Rút consent giữ hồ sơ đào tạo, archive/xóa nháp an toàn, đối soát lượt chờ giữ định danh và audit. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| Fix 3 | So khớp nội dung khi retry và giữ khóa yêu cầu qua reload. Snapshot CSV nghiên cứu, đủ dòng và thứ tự ổn định. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| Fix 4 | Regression, replay sạch, review độc lập và cập nhật hồ sơ nghiệm thu. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |

Terra High phụ trách QR và ca round-trip. Sol High phụ trách SQL O03/O04 và test. Hai nhiệm vụ có file ownership riêng. Chi tiết quyết định nghiệp vụ chưa được duyệt tiếp tục được giữ trước Pilot.

## Fix 1 đã kiểm chứng

- R07 D4 mã hóa token thật bằng QR encoder offline có MIT attribution. ZBar giải mã được QR từ SVG và xác nhận token thay đổi sau refresh. API chỉ hiển thị plaintext token còn hạn của đúng buổi. Smoke Edge local đã xác minh token đúng buổi, sai, hết hạn, refresh và đóng buổi.
- O03 migration `20261128001150_hieu-chinh-danh-tinh.sql` khóa hai học viên theo UUID, yêu cầu lý do 1–200 ký tự, lưu audit riêng và nguồn của từng lượt. Retry cùng cặp giữ audit đầu. Cờ nghiên cứu chỉ có thể tiếp tục nếu lượt đã có cờ và cả nguồn lẫn đích còn đủ consent.
- O04 migration `20261128001100_toan-ven-duong-ghi.sql` kiểm tra dữ liệu cũ trước khi thêm FK ghép. Ca dữ liệu lỗi thử riêng bị từ chối, bản ghi gốc và schema giữ nguyên.
- 249/249 pgTAP trên database local cô lập; 7/7 ca khóa Đ3; instructor 25/25; app 95/95 có Edge live; Vision 14/14. Kiểm tra QR trên camera thiết bị thật và browser integration đầy đủ vẫn còn trong Fix 4 hoặc Đ6.
- Review độc lập `polish_fix1_review` dùng cấu hình GPT-6.2 Sol High. Đã sửa việc D4 từng dùng UUID giả làm token. Fix 2 cần bảo vệ provenance khỏi xóa hồ sơ nguồn và tính khi rút consent. Heartbeat/import đặc quyền vẫn có thể tham chiếu hồ sơ nguồn cùng lớp đã ghép; RPC ghi lượt thông thường từ chối nguồn đó.

## Fix 2 đang thực hiện

- O01 RED đã tái hiện ở `station_transaction_checks.py --test-consent`: lượt ghi trước khi rút bị xóa sạch. Hai ca Edge RED xác nhận marker ghi trực tiếp còn thiếu. Bản sửa dùng lại khóa học viên, bỏ cờ nghiên cứu cho hồ sơ hiện tại và nguồn hiệu chỉnh, giữ UUID/nội dung đào tạo. Lượt đồng bộ hoặc thiếu marker chỉ dùng cho luyện tập. D8 đồng bộ câu xác nhận.
- O02 thiết kế kiểm soát xóa lớp nháp và archive qua RPC, FK kết quả chặn mất dữ liệu và giữ nguồn hiệu chỉnh. O05 thiết kế chuyển bản gốc lượt chưa xác nhận và ghi quyết định đối soát có audit. Chấp nhận lượt đến muộn còn chờ Owner duyệt quy tắc.

### Kiểm chứng giữa Fix 2

- Backup Fix 1 đã phục hồi thử 129 tệp tại `/workspace/scratch/aidright-recovery-wip.8NGvfq`.
- O01 `01200` thêm hợp đồng ghi ghi nhận nguồn trực tiếp, giữ tổng hợp dữ liệu đào tạo khi thu hồi consent. Chạy 111 ca pgTAP tập trung, 7 ca tranh khóa Đ2A/Đ2B và 9 ca live Edge trên stack cục bộ. Đã kiểm chỉnh D8/fixture và retry C4 giữ nguyên thời điểm. Nguồn ghi trực tiếp chỉ là tín hiệu từ lần gửi đầu ở thiết bị đang online lúc kết thúc lượt. Tín hiệu này cần đánh giá trước mọi xuất dữ liệu thật. Hai DB local có 0 nguồn ghép cũ thiếu truy vết.
- O02 `01250` bảo vệ vòng đời lớp và provenance. 22/22 pgTAP và 6/6 tình huống tranh khóa trực tiếp trên DB cô lập. D2.1 xác nhận trước khi xóa và cho lưu trữ. Regression 274 ca qua đến 01250; test O05 chưa chạy trên stack này vì 01300 đang được tích hợp.
- O05 `01300` 16/16 pgTAP trên DB clone và một ca hai kết nối xác nhận kiểm tra không giữ khóa lượt. Review phát hiện PIN trạm do thiết bị tự đặt và C6 chưa đủ quyền xuất. Đã chuyển thiết kế sang D6 cùng origin, xác nhận quyền chủ lớp tại RPC trước khi đọc. Đang sửa bảo toàn định danh khi ACK không xác định. Không xác nhận tiếp nhận lượt đến sau đóng.
- Chuẩn bị Fix 3: tái hiện cùng UUID/lượt khác nội dung bị trả duplicate thay vì báo xung đột. Lưu khóa tạo lớp theo từng yêu cầu đang chờ, một khóa cho mỗi lần tạo có chủ ý. Research export lấy snapshot dữ liệu ở một thời điểm; mặc định khóa xuất bên ngoài kiểm thử tổng hợp.

## Safe Resume · 28/11/2026

Snapshot `19797a0` trên `handoff/20261127`, 0 staged, 37 unstaged và 108 untracked. Diễn tập phục hồi và SHA-256 145 tệp tại `/workspace/scratch/aidright-recovery-wip.Dmk6YN`. Stash `0a8d9baa798963f8a776c3d37206ebda4f2d23b8` còn đủ. Supabase local stack chạy. Ledger đang ở `01250`, `01300` mới có trong source và clone kiểm thử. Checkpoint sau sửa C5/D6 cập nhật dưới đây sau khi chạy lại.

| Task | Trạng thái khi phục hồi | Bước tiếp theo |
|---|---|---|
| R07, O03, O04 | TECHNICALLY ACCEPTED | Bao phủ lại trong regression cuối |
| O01, O02 | TECHNICALLY ACCEPTED | Chạy lại các ca tương tác sau 01300 |
| O05 | IMPLEMENTED — VERIFICATION PENDING | Review delta C5/D6, áp 01300 đúng ledger, chạy SQL/Web/App |
| O06 | IN PROGRESS | Có RED live cùng UUID khác payload và RED D3 reload. Source production chưa sửa |
| O07 | NOT STARTED | Chốt và triển khai snapshot theo đề xuất worker, giữ export thật khóa |
| Fix 4 | NOT STARTED | Regression, replay, review và cập nhật hồ sơ |
| O08 | BLOCKED | Staging, Pilot và Production vẫn chờ Owner |

Worker Terra và Sol cũ báo hết usage. Review cũ xác nhận D6 đã bổ sung gate owner; bản C5 bất biến đến sau review và được kiểm lại. Chưa thấy file 01350 hoặc 01400 trong working tree. Các ca test đỏ O06 được chạy riêng sẽ được giữ đến khi bản sửa đạt.

### Fix 2 sau phục hồi và phê duyệt kỹ thuật Fix 3

- Ledger local đi từ 01250 tới 01300 sau khi so khớp nội dung Edge. 292/292 pgTAP, 36/36 ca Web/queue, không reset. O05 giữ nguyên cả hai bản khi khác nhau, D6 kiểm tra quyền trên server và chỉ đọc hàng chờ của lớp được duyệt, C5 live từ chối đổi ID khi ACK không rõ. Payload cũ không xác định được schema đầy đủ tiếp tục giữ nguyên.
- O06 RED đã quan sát `200 !== 409` qua Edge với cùng UUID khác payload. D3 mock đã quan sát `Missing expected rejection` khi sửa nội dung sau khi mất ACK. Sửa O06 bằng khóa gốc theo lần gửi logic, phép so khớp PostgreSQL theo buổi/học viên gốc có provenance, các cột và JSONB, khóa theo thứ tự Đ2A, giữ ACL service-only; từ chối replay khi buổi đóng. Khóa D3 theo yêu cầu đang chờ trong tab và theo tài khoản, không lưu roster. Khóa đã xóa cùng lớp không được giữ dưới dạng tombstone vô hạn.
- O07 duyệt kỹ thuật. Backend tạo snapshot nghiên cứu duy nhất theo owner/consent, gắn thời điểm và phạm vi, cổng private mặc định tắt. Xuất luyện tập tiếp tục đọc trang theo thứ tự code duy nhất trong lớp, SQL chọn lượt đại diện với tie-breaker UUID. Hai agent làm review O05/hồ sơ và SQL O07 theo file ownership riêng.

### Fix 3 triển khai và kiểm chứng bước đầu

- O06 `01350` đã áp local. Cùng UUID chỉ nhận ACK khi khớp buổi, học viên gốc, module, cấp, outcome, timestamp và JSONB. Provenance giúp retry hồ sơ đã ghép; học viên đích và lượt mới của nguồn ghép bị từ chối. Test RED Edge đã chuyển GREEN, 9/9 ca live. D3 lưu khóa yêu cầu trong tab theo tài khoản và cho bỏ yêu cầu sau xác nhận. Test reload/ACK và toàn bộ instructor 31/31.
- O07 `01400` đã áp local. Cả hai RPC nghiên cứu kiểm gate private mặc định tắt, snapshot mới chạy một statement và gồm thời điểm UTC, phạm vi và dữ liệu có consent. CSV luyện tập dùng thứ tự code, D6 chỉ báo thành công sau khi tải đủ. SQL 325/325 gồm 28 ca snapshot. Đang chờ bằng chứng overlap, độc lập review O06/O07 và final regression.
- Review O05 sau phục hồi bởi Luna xác nhận C6 không xuất, C5 giữ danh tính live, D6 xác nhận quyền trước khi đọc và giữ riêng hai bản. TECHNICALLY ACCEPTED cho đối soát kiểm tra trong local. Cùng trình duyệt/origin là điều kiện đọc trực tiếp hàng chờ; đối soát không chấp nhận lượt đến muộn.

## Bàn giao Final Backend Polish · 28/11/2026

**Kết quả kỹ thuật local:** Fix 1–4 TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE. Nhánh `handoff/20261127` vẫn ở HEAD `19797a07b66c3f5df0c565ad9b2f5b4e70664e0e` cộng working tree. O08 BLOCKED theo gate môi trường. Research export ở trạng thái tắt trên stack local sau test. [Ma trận R01–R13](owner-acceptance/OWNER_ACCEPTANCE_DECISION_MATRIX.md) · [Bằng chứng](owner-acceptance/BACKEND_ACCEPTANCE_EVIDENCE.md) · [Manual test guide](owner-acceptance/OWNER_MANUAL_ACCEPTANCE_TESTS.md)

| Task | Trạng thái | Bằng chứng và giới hạn |
|---|---|---|
| Fix 1 · R07 | TECHNICALLY ACCEPTED | QR D4 qua decode ZBar từ SVG và ảnh Chromium. Node kiểm refresh và C1 nhận token đúng. Edge local kiểm QR đúng/sai, hết hạn, refresh và đóng. Camera thiết bị thật chờ Đ6. |
| Fix 2 · O01 | TECHNICALLY ACCEPTED | 01200 giữ hồ sơ đào tạo, gỡ cờ qua học viên hiện tại và provenance nguồn. Hai thứ tự tranh khóa đạt. Unknown/queued mặc định chỉ luyện tập và tái consent không khôi phục cờ cũ. Marker live do PWA báo ở lần đầu và cần chính sách kiểm chứng nguồn trước xuất thật. Không suy diễn provenance cho ghép legacy. |
| Fix 2 · O02 | TECHNICALLY ACCEPTED | 01250 và D2.1. 22 pgTAP, 6 ca hai kết nối về open/archive/delete và activity. DB từ chối xóa lịch sử kể cả khi D2.1 chưa biết consent/audit để ẩn nút. |
| Fix 1 · O03 | TECHNICALLY ACCEPTED | 01150. 29 pgTAP tích hợp ghép, audit, consent và retry, cùng các ca hai kết nối. Ghép chỉ từ nguồn tạm, giữ UUID/nội dung/thời điểm. Hiệu chỉnh giữa hồ sơ chính thức vẫn cần quy trình riêng. |
| Fix 1 · O04 | TECHNICALLY ACCEPTED | 01100. 12 pgTAP và preflight từ chối dòng legacy sai trong DB mẫu mà giữ nguyên dòng/schema. FK bảo vệ đường ghi đặc quyền và các quan hệ. Heartbeat/import cùng lớp vẫn có thể dùng ID nguồn đã ghép, RPC lượt mới từ chối nguồn đó. |
| Fix 2 · O05 | TECHNICALLY ACCEPTED | 01300. 18 pgTAP, 36 ca tập trung UI/queue, review độc lập gate D6 và C5 bất biến. Giữ riêng hai bản, chỉ đọc sau xác thực chủ lớp. Đọc trực tiếp yêu cầu cùng origin/profile. D6 báo pending khi thiếu bản ghi, không tiếp nhận tự động lượt đến muộn. |
| Fix 3 · O06 | TECHNICALLY ACCEPTED | 01350, API/Edge và D3. 201/200 với nội dung trùng, 201/409 với payload khác đồng thời, replay gốc sau ghép, quyền RPC vẫn service-only. Review tái hiện và xác nhận khóa thao tác lưu/bỏ yêu cầu D3. Storage bị chặn dùng bộ nhớ trang. Khóa hết vòng đời khi lớp nháp được xóa, chưa có tombstone. |
| Fix 3 · O07 | TECHNICALLY ACCEPTED | 01400. 28 pgTAP gồm 1.004 dòng. Ca PostgreSQL hai kết nối thấy 1.004 dòng trong snapshot đang chạy và 2 sau commit. Lỗi trang luyện tập dừng download trong D6. Luyện tập dùng pagination của tập ổn định. CSV thật vẫn khóa, nhãn lớp là nội dung giảng viên nhập. |
| Fix 4 · O08 | BLOCKED ngoài local | Replay, regression, review và tài liệu hoàn tất local. Staging, thiết bị thật, Pilot và Production còn chờ điều kiện Đ6. |

### Changelog và kiểm thử

- Migration mới theo thứ tự 01100 quan hệ đặc quyền, 01150 ghép, 01200 consent, 01250 vòng đời lớp, 01300 đối soát, 01350 retry, 01400 snapshot. Cả bảy đã áp dụng vào Supabase local theo ledger.
- Entrypoints thay đổi gồm `supabase/functions/station/{handlers,result-schema}.ts`, Instructor `api-supabase.js` và màn D2.1, D3, D4, D6, D8, PWA C4/C5/C6, `station-api.js`, `station-remote.js`, storage và precache. Changelog chi tiết ở tracked patch và danh sách untracked của gói phục hồi.
- 325/325 pgTAP stack local. Replay từ DB trống, bootstrap schema nền, đủ 20 migration, seed tổng hợp và 325/325 pgTAP. Regression Node 101/101 PWA gồm Edge live, 31/31 Instructor và 14/14 Vision. 23 ca quyền và tranh khóa qua các script PostgreSQL, thêm ca snapshot MVCC hai kết nối riêng. Browser render/đọc QR tổng hợp đạt, camera điện thoại thật NOT RUN.
- Benchmark PostgreSQL cục bộ với 1.202 dòng, 7 mẫu mỗi loại. Median cũ 7,03 ms đọc tập dòng, mới 23,35 ms dựng JSON snapshot đủ dòng. Chưa đo thời gian qua HTTP hay tải nhiều người dùng.
- Review độc lập Fix 1 sửa QR fallback UUID. Fix 2 chuyển đọc queue từ C6 sang D6 có xác thực, khóa chỉnh học viên của lượt live. Fix 3 tuần tự hóa lưu/bỏ yêu cầu D3 và kiểm cổng CSV. Native Sol/Terra/Luna chạy theo phân công. Hai worker cũ hết usage, đã tiếp tục bằng worker mới. Model theo cấu hình orchestration, runtime reviewer không công bố biến thể để tự kiểm chứng.
- Source và log có trong gói `AIdRight-Final-Backend-Polish-2026-11-28.zip`. Gói chứa tracked patch, untracked tar, stash patch, SHA-256 và log đã chọn. Chỉ thao tác local. Owner tự điền kết quả kiểm tra và quyết định cuối.

### Pending Owner Decisions và Đ6

- Chốt cơ sở và thời hạn giữ dữ liệu đào tạo/nghiên cứu, chính sách dưới 18, yêu cầu xóa dữ liệu, cách xử lý CSV đã tải, mốc hiệu lực lịch sử offline và dữ liệu ghép legacy trước khi mở xuất thật.
- Quy định khi nào chấp nhận lượt đến muộn chưa xác nhận, trường hợp ngoại lệ hiệu chỉnh hai hồ sơ chính thức và vòng đời khóa/tombstone sau khi xóa lớp.
- Nghiệm thu local theo R01–R13. Đ6 cần Staging cô lập qua HTTPS, Auth/SMTP, kiểm RLS theo cấu hình hosted, kiểm release/rollback và diễn tập restore DB, test iOS/Android, đồng thuận POL-01 và duyệt MED-01 trước Pilot. [Kế hoạch Đ6](../plans/2026-11-27-backend-d6-staging-pilot.md)
