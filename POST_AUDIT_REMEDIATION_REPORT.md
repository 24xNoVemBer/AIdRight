# AIdRight — Post-Audit Remediation & Offline Recovery

## Checkpoint P0

- Baseline: `e2c3a8d30add6303a21689698c70dc3b8266202f`. Local HEAD và remote của `backend/final-polish-20261129` trùng nhau. Working tree sạch trước khi lập checkpoint. Stash `0a8d9ba` còn nguyên.
- Bản lưu audit trước: `/workspace/scratch/aidright-recovery-wip.mLuGg1`, SHA-256 của 34 tệp khớp trạng thái baseline. Kho mã gốc và baseline remote được giữ nguyên.
- Supabase local: Docker DB/Edge hoạt động. Ledger có 24 migration đến `20261129001700`. Chưa áp migration mới. Số liệu Neon chỉ là bằng chứng lịch sử.
- Kế hoạch kỹ thuật: viết kiểm thử biên cho BUG-01/02, bổ sung migration bảo vệ danh tính, vòng đời lớp và số trạm, kiểm tra quyền hiệu lực. PWA/CSV kiểm tra độc lập bằng dữ liệu mẫu. F03 thiết kế contract đối soát riêng, ưu tiên xác nhận kết quả đã tồn tại; lượt mới thiếu bằng chứng tiếp tục chờ.
- Trạng thái: IN PROGRESS. Kiểm thử và review candidate chưa chạy.

## P1–P3 — Thiết kế trước migration

- BUG-01: thu hồi quyền sửa trực tiếp `is_temp` của các vai trò ứng dụng. Trigger chặn đổi ngược ngay cả qua SQL đặc quyền. RPC promote khóa lớp sở hữu rồi học viên, cùng thứ tự với merge. Cập nhật caller D4.
- BUG-02/D07/D08: refresh lấy khóa lớp rồi khóa buổi, đọc lại trạng thái trước phát QR. Các hàm đích dùng `search_path=''`; trigger U18 tiếp tục chạy khi thu hồi EXECUTE trực tiếp. Dữ liệu QR legacy sẽ chỉ thống kê.
- D10: chỉ cho đổi loại lớp mở, chưa lưu trữ, chưa có lịch và roster. Giữ nguyên lịch và consent hiện hữu khi chưa có nghiệp vụ chuyển loại. D11: đối chiếu số trạm với cấu hình hiện thời dưới khóa lớp, chặn giảm cấu hình dưới số trạm đang mở, giữ lịch sử.
- D09: xác minh caller snapshot và giữ tương thích của RPC pagination trong khi kiểm tra consumer bên ngoài.

## Kiểm thử RED và bàn giao P1 (giữa kỳ)

- PostgreSQL baseline: 14/18 kiểm tra mới thất bại như dự kiến, gồm PATCH hạ cấp/ghép hai học viên chính thức, refresh trước/sau buổi, mất khả năng xóa nháp, sửa loại lớp đang tập, mở trạm quá cấu hình và quyền EXECUTE thừa. Log `/workspace/scratch/aidright-post-audit-invariant-red.log`.
- Terra High: BUG-06 RED xác nhận ô văn bản đi qua serializer chưa trung hòa. Hai serializer đã có test kiểm tra cả chuỗi và số âm. BUG-03 RED xác nhận lỗi một mirror chặn đường đọc và thiếu cảnh báo D6. Sau sửa, nhóm test mục tiêu 18/18 PASS. Chờ review độc lập và regression cuối.

## P4 — Cổng thiết kế F03

- Lead phê duyệt kỹ thuật phương án C trong phạm vi đối soát chỉ đọc: xác nhận UUID/nội dung đã có trên server, phân loại lượt còn lại, ghi audit fingerprint. Chưa đủ bằng chứng xác nhận thời điểm hoàn thành offline hoàn toàn nên không có nhánh auto-insert hoặc duyệt ghi bằng tay.
- Thiết kế và contract cập nhật tại `docs/architecture/OFFLINE_RECOVERY.md`. Giữ RPC ghi hiện tại, các mirror nguồn, và research gate. Producer khác thiết bị vẫn BLOCKED.
- P1–P3 GREEN 18/18 trên database thử nghiệm tổng hợp, chưa chạy fresh replay cuối. Test instructor API mục tiêu 17/17. Vòng regression đầu chỉ ra 3 fixture theo quyền/hành vi cũ cần cập nhật để tiếp tục đo cùng invariant.
- Terra bàn giao BUG-03/05/06. 19 ca đối soát mục tiêu và 9 ca precache/shell/upgrade qua Linux, checkout `core.autocrlf=true` mô phỏng. Windows thật DEFERRED. Sol reviewer riêng đã nhận P1–P3.

## P4 — Triển khai candidate

- Migration `01900` dùng chung validation O05 cho RPC riêng, đối chiếu provenance ghép và ghi audit. D6 dùng RPC mới khi đối soát bản trên thiết bị gốc. Import legacy giữ hành vi compare-only.
- Review phát hiện retry bình thường có thể gửi một lượt qua trạm thay thế trong cùng buổi. RPC xác nhận UUID và nội dung khớp, đồng thời báo server nhận qua trạm khác. Trạm không xác thực thiết bị vật lý.
- Follow-up review bổ sung xử lý ký tự công thức Unicode và cô lập mirror vượt giới hạn.
- RED: RPC chưa có trên schema trước migration. GREEN đầu tiên: 18/18 kiểm tra F03 DB. Fresh replay và kiểm thử live sau sửa theo review đang chạy.

## Kết quả theo hạng mục

| Hạng mục | Thay đổi và bằng chứng mới | Trạng thái |
|---|---|---|
| BUG-01 · Danh tính | `01750` khóa chiều chính thức → tạm, thu hồi PATCH `is_temp` ở các role ứng dụng, dùng `promote_temp_student` trong D4. Auth/PostgREST xác nhận chủ lớp và từ chối PATCH. pgTAP và hai kết nối kiểm đồng thời promote/merge, retry và giữ provenance. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| BUG-02 · QR | `01800` khóa lớp → buổi, chỉ refresh khi buổi đang chạy. Thời điểm đóng do server lấy sau khi khóa buổi. pgTAP và live HTTP xác nhận mã sai/cũ/hết hạn bị từ chối, gắn đúng buổi, xóa nháp và hai thứ tự refresh/đóng. ZBar giải mã round-trip. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| BUG-03 · Mirror | Từng mirror có kết quả riêng khi JSON lỗi, sai schema hoặc vượt giới hạn. Hai bản khác nhau giữ độc lập. IndexedDB read-only hủy upgrade tạo kho mới. D6 xác minh chủ lớp trước khi đọc. Node và Chromium kiểm một mirror lỗi, bản còn lại dùng được và dữ liệu gốc nguyên vẹn. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| BUG-04 · Hồ sơ | Cập nhật đủ bốn hồ sơ, R01–R13, D8, M08, M09c, ledger, F03 và research gate. Gắn nhãn lịch sử cho Neon và checkpoint cũ. Giữ cột kết quả và quyết định Owner trống. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| BUG-05 · Precache | `.gitattributes` giới hạn LF cho các định dạng text cần đóng gói. Mô phỏng checkout `core.autocrlf=true` trên Git index tạm thấy lỗi hash trước sửa, khớp byte app shell và precache sau sửa. Cache upgrade PASS. Manifest 184 mục, version `e26039b7c5d0`. | Local PASS, Windows thật DEFERRED |
| BUG-06 · CSV | Serializer chung thêm dấu nháy đơn trước chuỗi mở đầu dễ bị diễn giải thành công thức, gồm whitespace/control và ký tự fullwidth. Giữ số âm kiểu numeric, tiếng Việt và escaping của dấu phẩy/nháy. Test cả hai đường CSV. Các ứng dụng bảng tính và thao tác lưu lại có thể diễn giải khác nhau. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| D07 · Search path | `01800` và `01900` dùng `search_path=''` và định danh quan hệ rõ schema. Kiểm tra owner runtime `postgres`, quyền CREATE của role web, quyền gọi thực tế và chạy xuyên qua Auth/PostgREST. Giữ các grant legacy có kiểm tra chủ lớp. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| D08 · Trigger U18 | Thu hồi EXECUTE dư của PUBLIC/anon/authenticated/service_role. pgTAP xác nhận ACL thật và trigger vẫn từ chối tên U18. Phân loại đây là quyền dư, trigger-only. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| D09 · CSV legacy | Client hỗ trợ trong repo dùng snapshot. Hai trang legacy lệch khi có hàng chèn giữa hai lần đọc; snapshot trả đủ 1.251 mã theo quyền và thứ tự. Duy trì RPC legacy đang dùng cho khả năng tương thích và đánh dấu không dùng với consumer mới. | Kiểm kê và kiểm chứng local đạt. Deprecation chờ xác minh consumer ngoài repo. |
| D10 · Loại lớp | `01850` chỉ cho đổi loại lớp mở chưa có lịch, roster hay audit. Baseline RED cho phép đổi sau khi có hoạt động. Candidate chặn ở DB. Điều kiện hẹp bảo toàn lịch và consent cho đến khi có quy tắc chuyển loại lớp nháp. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| D11 · Số trạm | `01850` khóa lớp → buổi, giới hạn theo `station_count`, trigger bảo vệ DML trạm và từ chối cấu hình làm trạm đang mở vượt mức. Giữ số trạm lịch sử đã đóng. Live Edge kiểm HTTP 400 vượt dải, hai thứ tự tranh khóa đều đạt. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |

## F03 — Ma trận kết quả

| Ca | Trạng thái | Kiểm chứng |
|---|---|---|
| UUID, nội dung và định danh khớp, máy chủ đã ghi | `confirmed_existing` | SQL, HTTP/Auth và Chromium sau khi đóng buổi. Không thêm dòng. Có nhánh nhận qua trạm thay thế cùng buổi và legacy thiếu trạm. |
| Lượt mới đến muộn, client khai hoàn thành trong buổi | `pending_review` | SQL và Auth/PostgREST. Giờ thiết bị chưa đủ để tạo hồ sơ. |
| Lượt mới khai hoàn thành ngoài buổi, gồm bắt đầu trước và hoàn thành sau | `pending_review` + `claimed_outside_window` | SQL. Claim giờ client dùng để ưu tiên xác minh. Kết quả có bằng chứng đáng tin cậy ở ngoài cửa sổ sẽ không đủ điều kiện. |
| Buổi, học viên hoặc trạm khai không thuộc quan hệ server tương ứng | `rejected` | SQL. Giữ mục gốc trên thiết bị. |
| Cùng UUID nhưng nội dung/định danh không khớp | `conflict` | SQL và HTTP/Auth. Giữ cả hai bản để đối soát. |
| Bản cũ thiếu timestamp, trạm hoặc cửa sổ đáng tin cậy | `pending_review` kèm lý do | SQL và PWA. Không suy ra dữ liệu thiếu. |
| Recovery đồng thời, kể cả trước/sau ghép | `confirmed_existing` nếu nội dung khớp theo provenance | Harness với hai kết nối. Một bản ghi chính thức. |

Đường đối soát thiết bị gốc **TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE** trong phạm vi đọc và ghi audit. Chấp nhận lượt mới muộn và chuyển thiết bị vẫn **BLOCKED**. Token hết hạn/đóng buổi vẫn bị endpoint ghi thường từ chối. Không có nhánh tự mở lại buổi. D6 giữ nguyên queue, kể cả ACK đã xác nhận. [Thiết kế, trust model và contract F03](docs/architecture/OFFLINE_RECOVERY.md)

## Regression và review

| Bằng chứng candidate | Kết quả |
|---|---|
| Ledger local, fresh PostgreSQL replay | 28/28 migration, tối đa `20261129001900`. DB replay mới từ `template0` với lược đồ và ACL nền Supabase. Zero phiên legacy giữ QR sai trạng thái và zero trạm đang mở vượt cấu hình trong stack local. |
| pgTAP | 382/382 qua 16 file, gồm 18 ca invariant và 20 ca F03 mới. Cả 16 lần chạy file trực tiếp trên DB replay exit 0. |
| Transaction/ACL | 33/33: tạo lớp 3, vòng đời lớp 6, trạm/định danh/F03 17, ghi lượt/consent 7. Có `pg_blocking_pids` ở ca tranh khóa. |
| App/PWA và Edge live | 111/111, 0 skip. Bộ tích hợp Edge chạy với Supabase local. Ca riêng F03 thật đi qua Auth/PostgREST và Edge. |
| Instructor và QR | 37/37, 0 skip, gồm ZBar giải mã độc lập và refresh thay mã. |
| Vision | 14/14 regression phần mềm, source giữ nguyên. |
| Chromium | 3 kiểm tra trình duyệt đạt: một mirror hỏng, UI trạng thái từ RPC thật, cả hai mirror giữ nguyên. Không đo camera hay thiết bị thật. |
| CSV/PostgREST/MVCC | 1.251 dòng duy nhất và đúng quyền/thứ tự; legacy lặp dòng khi chèn giữa trang. MVCC giữ 1.004 dòng trong SELECT đang chạy, câu sau thấy 2 sau rút consent và chèn đồng thời. Research gate test trong transaction tổng hợp rollback, local `false`. |
| Windows thật, reboot/đổi đồng hồ hệ điều hành thật, Owner manual, hosted Staging, iOS/Android, Pilot/Production | DEFERRED hoặc NOT RUN. Giờ client bất thường được kiểm bằng dữ liệu mẫu; reload và lỗi storage được kiểm ở bộ PWA. |

Review độc lập bằng worker native `gpt-6.2-sol` high. Reviewer chạy 40 ca Node riêng và kiểm diff/manifest/log. Review phát hiện mirror vượt giới hạn làm ẩn bản kia, nhãn trạm nhận không tương thích với retry, đường offline thiếu trạm nguồn và dấu công thức fullwidth. Đã sửa và kiểm lại, reviewer xác nhận không còn finding trọng yếu trong phạm vi. Terra `gpt-6.1-terra` high thực hiện BUG-03/05/06 và Luna `gpt-6-luna` high đối chiếu hồ sơ và P5. Lead kiểm tra trực tiếp SQL, Auth/Edge, regression, review và snapshot.

## Chính sách còn mở và phạm vi Neon tiếp theo

- **POL-01** — Chờ căn cứ giữ hồ sơ đào tạo, retention từng loại dữ liệu, consent U18, quyền yêu cầu xóa, xử lý CSV đã tải và cơ chế audit research export. Các mốc 90/180 ngày là đề xuất. Không có job xóa tự động.
- **MED-01** — Chờ chuyên gia duyệt hướng dẫn, video và bằng chứng cho từng nhãn. Tách camera-assessed, self-confirmed, unassessed. Chưa chốt ngưỡng hay chứng nhận và không thay đổi Vision/scoring.
- **F03** — Chờ tiêu chí bằng chứng thủ công, thời hạn, quyền chấp nhận/giải trình và retention queue. Chuyển thiết bị phải có xác thực hai đầu, integrity, privacy, đúng lớp và dữ liệu tối thiểu; chưa có producer.
- **D10/D11** — Đổi loại lớp đã có lịch/roster cần nghiệp vụ chuyển đổi. Ca app/PostgREST đã kiểm ở READ COMMITTED. Client bảo trì SQL dùng isolation khác cần kiểm riêng.
- **Đ6** — Chờ Owner manual, Windows thật, thiết bị/camera thật, Staging cô lập với Auth/SMTP/HTTPS, cổng privacy/y khoa và phê duyệt riêng.
- **Neon delta** — Xác minh manifest/replay mới, test negative trên đường role đặc quyền, sáu thứ tự tranh khóa mới, F03 qua reload/mirror hỏng/ACK và trạm thay thế, Windows clone sau checkout LF, tải CSV trên công cụ bảng tính mục tiêu và nghiên cứu MVCC trong DB thử nghiệm. Đối chiếu finding G01–G09/D01–D20 theo báo cáo Neon đầy đủ khi có. Batch này thực hiện các finding được mô tả cụ thể trong yêu cầu.

## Bàn giao và khả năng phục hồi

- Nhánh `backend/final-polish-20261129`, HEAD `e2c3a8d30add6303a21689698c70dc3b8266202f`. Candidate WIP, 40 tệp, không staged. Stash `0a8d9ba` và backup trước giữ nguyên, không commit/push/deploy.
- Migrations mới: `01750_khoa-trang-thai-hoc-vien`, `01800_vong-doi-qr-va-quyen-ham`, `01850_bao-ve-cau-hinh-lop-tram`, `01900_doi-soat-thoi-diem-hoan-thanh`. Lịch sử qua `01700` giữ nguyên. Khi review cập nhật một hàm của `01900` sau lần áp draft, local cập nhật riêng hàm trong transaction. Fresh replay xác minh lại tệp candidate hoàn chỉnh.
- Source chính: `web/app/js/core/storage.js`, `station-api.js`, `station-remote.js`, `web/instructor/js/api-supabase.js`, `screens/d6-xuat.js`, `csv.js`, `.gitattributes` và precache. Khác biệt tệp đầy đủ nằm trong manifest.
- Latest pointer `/workspace/scratch/aidright-post-audit-latest`. Thư mục được trỏ đến chứa `tracked.patch`, `staged.patch`, `untracked.tar`, `files.sha256`, `artifacts.sha256`, `git-status.txt` và `recovery/`. Thử khôi phục patch/untracked trong thư mục cô lập và so từng byte. Log regression chi tiết ở `/workspace/scratch/aidright-post-audit-regression.WOxieQ` và bản sao `evidence/` của bàn giao.
- Hồ sơ Owner: [Ma trận R01–R13](docs/reports/owner-acceptance/OWNER_ACCEPTANCE_DECISION_MATRIX.md), [Manual](docs/reports/owner-acceptance/OWNER_MANUAL_ACCEPTANCE_TESTS.md), [Evidence](docs/reports/owner-acceptance/BACKEND_ACCEPTANCE_EVIDENCE.md), [Guide](docs/reports/owner-acceptance/OWNER_ACCEPTANCE_GUIDE.md). [Đặc tả privacy/y khoa](docs/specs/P5_PRIVACY_MEDICAL_SAFETY.md) chờ duyệt.
