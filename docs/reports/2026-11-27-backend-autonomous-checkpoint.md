# Engineering Progress Checkpoint · Đ3A đến Đ5

- **Ngày** 2026-11-27. **Owner Acceptance** chờ nghiệm thu cuối.
- **Baseline và HEAD** `19797a07b66c3f5df0c565ad9b2f5b4e70664e0e` trên `handoff/20261127`. Remote thực tế là `24xNoVemBer/AIdRight`, tên sản phẩm trước đây là First AIde.
- **Phạm vi** Chủ dự án ủy quyền nghiệm thu kỹ thuật. Consent, retention, hồ sơ dưới 18 tuổi, chuyển kết quả đã đồng bộ, y khoa và hạ tầng thật giữ cổng quyết định của Owner.
- **Kết quả** `TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE` cho phạm vi kỹ thuật đến Đ5. Mức kiểm chứng `Local Verified`.
- **Bản sao trước batch 1** `/workspace/scratch/aidright-autonomous-backup.rpjXg7`. Đã diễn tập khôi phục 87 tệp bằng patch và tar trên thư mục riêng, so byte và kiểm tra manifest SHA-256. Stash gốc còn nguyên, mã object có trong manifest. Bản sao này nằm trong Cloud workspace.

## Kế hoạch và trạng thái

| Batch | Phạm vi | Trạng thái |
|---|---|---|
| 1 · Đ3A | Dựng từ DB sạch đến `00600` và đối chiếu review đã có | TECHNICALLY ACCEPTED · PENDING OWNER ACCEPTANCE |
| 2 · P0-mini | Migration `00700` qua CLI, pgTAP 167/167, ACL được đối chiếu và review độc lập | TECHNICALLY ACCEPTED · PENDING OWNER ACCEPTANCE |
| 3 · Đ3A-mini | `00800`, Web và kiểm tra hai kết nối đã chạy. Đã sửa phát hiện review về lần gửi chồng khi xác thực chậm | TECHNICALLY ACCEPTED · PENDING OWNER ACCEPTANCE |
| 4 · Đ3B | Mở trạm cùng khóa buổi, chặn ghi vào học viên đã ghép, bảo vệ tên dưới 18, giới hạn cột định danh | TECHNICALLY ACCEPTED · PENDING OWNER ACCEPTANCE |
| 5 · Đ4 | Cách ly từng mục, backoff, storage commit và xử lý đọc lỗi ở luồng C3/C5/C6 | TECHNICALLY ACCEPTED · PENDING OWNER ACCEPTANCE |
| 6 · Đ5 | Một RPC roster, CSV phân trang 1250 dòng, giữ quyền | TECHNICALLY ACCEPTED · PENDING OWNER ACCEPTANCE |
| 7 · Regression và chuẩn bị Đ6 | Phát lại migrations trên DB sạch, Edge live, review và kế hoạch Đ6 | TECHNICALLY ACCEPTED · PENDING OWNER ACCEPTANCE |

## Safe Recovery sau gián đoạn usage

- Nhánh, HEAD và remote đã kiểm tra lại. Index rỗng, thay đổi còn unstaged/untracked. Stash lúc đổi nhánh có object `0a8d9baa798963f8a776c3d37206ebda4f2d23b8`, backup cũ giữ nguyên. Snapshot khôi phục tại `/workspace/scratch/aidright-recovery-wip.WESQSk` đã chạy restore thử, so byte 91 tệp, xác nhận SHA-256, lưu cả staged patch, tên tệp và Git objects. Các bản sao nằm trong Cloud.
- Tại thời điểm recovery, Docker có hai stack cô lập. Lịch sử cả hai đến `00600`. Trên stack 55322, `00700` đã chạy thủ công, quyền `MAINTAIN` của `anon` đã mất. Trên stack 56322, ledger và ACL vẫn đúng baseline `00600`. Cả hai chưa có overload bốn tham số. Tệp `05_tao-lop-chong-trung.test.sql` lên kế hoạch 19 assertion. Chưa có `00800` hoặc script tranh khóa Đ3A-mini.
- Batch 1 dựng sạch thành công qua `00600`. Log `batch1-*` trong `/workspace/scratch/aidright-autonomous-db.5lZMjG` ghi pgTAP 163/163, Python 7/7, Instructor 17/17, Vision 14/14, App 72/72 với Edge live và smoke qua PostgREST. Lượt App đầu lỗi vì bản sao test thiếu tệp CSS nguồn, bổ sung tệp nguồn ở bản sao rồi chạy lại đủ 72/72. Review độc lập Đ3A đã ghi ở [checkpoint P0 và Đ3A](2026-11-27-codex-p0-runtime-checkpoint.md).
- Batch 2 Sol High ghi nhận RED hai lỗi và GREEN 4/4. Stack 56322 chạy `migration up --local` và `test db`, ledger đến `00700`, pgTAP 167/167. Reviewer độc lập đối chiếu cả tám bảng trên PostgreSQL 17.12, `anon/authenticated` giảm từ 8/8 xuống 0/8, RLS và ACL khác giữ nguyên, `service_role` và chủ bảng giữ 8/8. [Migration 00700](../../supabase/migrations/20261126000700_gioi-han-quyen-bao-tri.sql) · [test 04](../../supabase/tests/04_quyen-bao-tri.test.sql)
- Batch 3 Terra High đã chạy API 13/13, Instructor 20/20. Web giữ UUID để thử lại khi chưa có phản hồi xác nhận. Sau reload cần nhập lại cùng payload. Khi sessionStorage bị chặn, chỉ giữ UUID trong bộ nhớ của trang. Web này cần SQL `00800` trước khi dùng live. [Web API](../../web/instructor/js/api-supabase.js) · [test 05](../../supabase/tests/05_tao-lop-chong-trung.test.sql)
- Batch 4 Luna High xác định bản ghi học viên tạm vẫn khớp truy vấn khóa theo ID/lớp sau merge và lượt mới có thể mất khỏi roster/export. Batch 5 Terra High xác định mọi lỗi 4xx đều dừng hàng đợi, một số lượt ghi storage bị bỏ qua và IndexedDB báo thành công trước khi transaction hoàn tất. Đây là kết quả đọc mã, chờ tái hiện.
- Batch 6 đo baseline 80, 320, 1250 học viên tạo 85, 325, 1005 HTTP request đến DB, latency trung vị 57, 219, 856 ms. Trường hợp 1250 chỉ trả 1000 học viên. Script đo có fixture tổng hợp và cleanup cục bộ, log `roster-before.log` ở stack 56322.
- Sol High đã chạy RED test 05 trên stack 55322, 18/19 assertion thất bại do thiếu overload/table. Đang triển khai `00800`. Reviewer độc lập đã duyệt `00700`, đối chiếu RLS 8/8 và ACL khác giữ nguyên. Tích hợp bằng ledger chuẩn trên stack 56322 trước lượt PostgREST Web.

## Điều phối

- Sol High `gpt-6.2-sol` phụ trách thiết kế ACL, transaction và SQL. Terra High `gpt-6.1-terra` rà luồng offline và phụ trách kiểm chứng/triển khai Web theo hợp đồng. Luna High `gpt-6-luna` rà toàn vẹn định danh. Các worker đọc đúng skill và phần Foundation theo nhiệm vụ.

## Quyết định kỹ thuật theo batch

- Batch 2 kiểm tra nguồn của `MAINTAIN` và chỉ thu hồi trên tám bảng nghiệp vụ đối với `PUBLIC`, `anon`, `authenticated`. Giữ quyền của `service_role` và RLS. Test RED và GREEN bằng quyền hiệu lực.
- Batch 3 dự kiến thêm biến thể RPC có `p_request_id uuid` và giữ biến thể ba tham số. Khóa duy nhất theo giảng viên và UUID yêu cầu, fingerprint từ payload ghi thực tế, commit/rollback đồng thời với lớp. Cần kiểm chứng cùng khóa, khác payload, tranh khóa, rollback, cách giữ khóa ở Web và phân quyền.
- Batch 5 · Đ4 kỹ thuật độc lập. Cô lập lỗi vĩnh viễn từng lượt bằng metadata bền trên cùng dòng queue để chuyển trạng thái nguyên tử. Giữ toàn bộ payload và định danh để đối soát, phân biệt lỗi phiên/trạm cần dừng và lỗi tạm thời cần backoff. Xác nhận độ bền qua commit storage và tái hiện lỗi ghi. Phần sửa attribution hoặc đối soát trên UI thuộc Owner.
- Batch 6 · Đ5. CSV dùng các RPC và kiểm tra quyền hiện có, lấy đủ trang theo mức `max_rows = 1000` của PostgREST, dừng toàn bộ nếu một trang lỗi. Giữ thứ tự kết quả từ SQL để chọn kết quả mỗi kỳ nghiên cứu như hiện tại. Roster thay các HTTP request phân tán bằng một RPC riêng của `service_role` kiểm tra token, buổi và trạm, trả cùng JSON; số liệu baseline ở phần Safe Recovery.
- Batch 4 · Đ3B kỹ thuật. Thực hiện RED trên dữ liệu mẫu cho ghi lượt vào học viên tạm đã ghép, mở trạm đồng thời đóng buổi và thực thi quy tắc đã có về tên lớp dưới 18. Giữ ngưỡng mở trạm `1..6` theo API hiện tại, bảo toàn nhánh ghép đã có và không di chuyển, xóa hay chuyển tự động các lượt lịch sử.

## Sau recovery · Các mốc đã ghi nhận

- `00800` đã đi qua CLI trên stack 56322. pgTAP 186/186, Python khóa idempotency 3/3 và smoke Supabase live mô phỏng mất phản hồi sau commit, retry cùng UUID trả cùng ID lớp. Reviewer tái hiện race khi hai lần gửi chồng và xác thực lần sau hoàn tất muộn. Test RED cho thấy hai lớp, GREEN sau khi đăng ký một lượt gửi trước khi chờ xác thực. Instructor 22/22. Đã bổ sung bảo vệ tên dưới 18 ở replay và kiểm tra message Python tương thích các driver. Sẽ dựng final DB sạch từ bản SQL đã review.
- CSV Đ5 RED chỉ 1000/1250. Sau phân trang, cả luyện tập và nghiên cứu export đủ 1250 trên Supabase local; giảng viên khác vẫn nhận `42501`. Lượt đơn trước/sau là 152/366 ms (luyện tập) và 38/65 ms (nghiên cứu), với kết quả sau đầy đủ hơn.
- Roster `00900` chạy qua CLI, pgTAP 8/8, test Edge handler RED/GREEN xác nhận một RPC. Trên 80/320/1250 học viên, HTTP request đến DB giảm từ 85/325/1005 xuống 1/1/1. Trung vị giảm từ 57/219/856 ms xuống 5/6/16 ms và toàn bộ 1250 dòng được trả về. Đo 7 lượt tuần tự sau warm-up, trên cùng stack local, tốc độ chuỗi 17,31/4,49/1,15 lên 176,32/153,8/63,17 lượt/giây. `EXPLAIN ANALYZE` mẫu 1250 dùng index `students_class_code_unique`, 2,931 ms tại DB cho phần đọc, chưa cần index mới. Log `roster-before.log`, `roster-after.log` và `roster-query-plan.log` nằm cùng stack 56322.
- Đ4 Terra tái hiện head-of-line, lỗi đọc thành queue rỗng, lỗi lưu bị bỏ qua và giao dịch IDB abort. Đã sửa, Node tập trung 18/18, Vision 14/14. Cần kiểm chứng full Edge live và review độc lập.
- Review độc lập Đ4 phát hiện thiếu xử lý lỗi đọc ở luồng màn hình, update học viên phải tôn trọng trạng thái cách ly/commit storage, và mục thiếu hoặc sai session có thể cản queue. Terra đã nhận sửa các nhánh này và thêm test.
- Đ3B Sol tái hiện ba nhóm lỗi trên 55322. Thao tác đóng xen giữa đọc buổi và ghi trạm, lượt sau ghép vẫn ghi với học viên tạm, và cập nhật tên/thuộc tính tuổi thiếu khóa chung. `01000` đạt 12/12 pgTAP và 6/6 ca hai kết nối; `01050` có RED 5/10 trước khi thu hẹp quyền INSERT/UPDATE vào cột định danh. Triển khai Web/Edge và SQL theo phiên bản tương thích. Phạm vi ACL giữ thao tác thêm học viên và chuyển trạng thái tên tạm theo đường đã có.
- Đ4 recheck đạt 25/25 test tập trung và 84 test App offline, một Edge integration skip vì lượt đó không cấu hình stack. Mở trạm và ghi lượt online giữ hiệu lực dù đọc queue lỗi. C6 chỉ cho thoát khi người dùng xác nhận rõ nếu chưa biết số lượt, queue không bị thay đổi. Nhịp heartbeat bỏ qua số lượt khi chưa xác định. Backoff chạy ở các điểm flush hiện có.
- Review độc lập Terra High yêu cầu giữ `410 qr_expired` khi QR còn hash nhưng buổi không hoạt động. Test SQL cũ RED 1/12 rồi GREEN khi tách khỏi QR không khớp `404`. Sol High độc lập xác nhận Đ3A-mini, Đ4 và Đ5. Lượt cuối Đ4 tái hiện lỗi dọn mirror có thể chặn lần đọc sau dù đã báo commit. Đã sửa thứ tự lưu. Reviewer chạy 27/27 và kiểm tra ba điểm gián đoạn bằng mock, bản gốc vẫn đọc được.

## Regression cuối trên PostgreSQL 17.12

Docker trả mã 125 khi khởi tạo stack Supabase đầy đủ thứ tư. Các stack cũ được giữ và database riêng `aidright_autonomous_clean` được tạo từ `template0` trong Docker local. Đã dựng lại lược đồ nền `auth`, `extensions` và default ACL, xác nhận zero bảng nghiệp vụ rồi áp đủ 13 migration bằng `psql --single-transaction`. Seed tổng hợp và tám bộ pgTAP đều đạt ở DB này. Edge và PostgREST live chạy trên stack 56321/56322 đã nâng đến `01050`.

| Kiểm thử | Kết quả |
|---|---|
| Phát lại từ DB sạch, `psql` và pgTAP | 13 migration, 216/216 assertion |
| `supabase@3.4.0 test db` trên stack live cô lập | 216/216, 8 tệp |
| `station_transaction_checks.py --all` | 7/7 về Đ2A, Đ2B, quyền và consent |
| `class_creation_transaction_checks.py` | 3/3 về trùng khóa, khác payload và rollback |
| `station_identity_transaction_checks.py` | 6/6 về mở/đóng, ghép/ghi, cập nhật lớp dưới 18 |
| `SUPABASE_LOCAL_URL=http://127.0.0.1:56321 npm --prefix web run test:app` với key local cấp lúc chạy | 95/95, Edge live, 0 skip |
| `npm --prefix web run test:instructor` và `npm --prefix web test` | 22/22 và 14/14, 0 skip |
| Smoke PostgREST local | Mất phản hồi sau commit trả lại cùng ID khi retry. Hai CSV đạt 1250 dòng mỗi loại. Tài khoản khác nhận `42501`. |

Log và lệnh tích hợp nằm trong `/workspace/scratch/aidright-autonomous-db.5lZMjG` dưới các tên `final-*.log`, `clean-schema-replay.log`, `clean-pgtap-summary.log`, `final-tests` và `instructor-retry-csv.mjs`. Log lưu tại Cloud workspace.

## Tệp bàn giao

- Database gồm migrations `00700` đến `01050` của đợt này, pgTAP `04`–`07` và hai script Python tranh khóa mới. Edge thay đường mở trạm và roster. [Migrations](../../supabase/migrations) · [Tests](../../supabase/tests) · [Edge](../../supabase/functions/station/handlers.ts)
- Web giảng viên giữ khóa yêu cầu đang chờ và phân trang CSV. PWA thay queue và storage, giữ trạng thái đọc chưa xác định trong các màn trạm, cập nhật precache. [Web giảng viên](../../web/instructor/js/api-supabase.js) · [PWA](../../web/app/js/screens/goi6/station-remote.js) · [Storage](../../web/app/js/core/storage.js)
- Tài liệu đồng bộ gồm trạng thái, backlog, lược đồ, API, kiến trúc, luồng, testing, security và ADR. [Trạng thái](../CURRENT_STATE.md) · [Backlog](../BACKLOG.md) · [Đ6](../plans/2026-11-27-backend-d6-staging-pilot.md)
- Bản sao bàn giao trong Cloud có patch tracked, tar untracked, manifest và Git objects. Con trỏ `/workspace/scratch/aidright-autonomous-latest-workspace-bundle` trỏ tới bản mới nhất đã khôi phục thử. HEAD và stash cũ được bảo toàn. Source vẫn ở working tree trên nhánh handoff.

## Pending Owner Decisions

- Cách giữ/xóa và sử dụng hồ sơ, đặc biệt khi rút đồng ý nghiên cứu và các quan hệ cascade (`POL-01`, `INV-05`).
- Quy trình sửa danh tính hoặc chuyển kết quả đã đồng bộ, đối soát lượt thuộc buổi đã đóng, và quy tắc sử dụng dữ liệu offline lịch sử. Đ4 được thực hiện trong phạm vi cải thiện kỹ thuật đã giao.
- Khi IndexedDB và localStorage chứa hai bản legacy khác nhau, hệ thống giữ cả hai và chờ đối soát. Backoff chạy trong các lượt flush hiện có. Retry tạo lớp sau reload cần cùng payload trong cùng phiên tab, với sessionStorage khả dụng.
- Đ3B kiểm tra quan hệ trên đường ghi RPC và thu hẹp quyền chỉnh định danh của trình duyệt. Giới hạn ghép lượt lịch sử và xóa dây chuyền còn chờ chính sách. Dữ liệu CSV có thể dịch giữa các trang nếu bị thay đổi trong lúc xuất.
- Đ6 chỉ chuẩn bị kế hoạch. Staging/Pilot và chính sách y khoa có cổng nghiệm thu riêng.
