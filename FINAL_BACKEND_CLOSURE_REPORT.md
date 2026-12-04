# AIdRight — Final Backend Closure

**Teacher-approved Late Recovery, thiết bị gốc — TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE.** Candidate gồm 48 tệp chưa commit trên `backend/final-polish-20261129 @ e2c3a8d30add6303a21689698c70dc3b8266202f`. Remote vẫn trùng HEAD, stash `0a8d9ba` và bản Post-Audit 40 tệp còn nguyên.

## Kết quả và quy tắc triển khai

- Giảng viên sở hữu lớp đăng nhập D6 trên profile chứa queue, đối soát từng mirror, xem mã học viên, buổi và thời gian. Chấp nhận yêu cầu lý do, loại bằng chứng trực tiếp hoặc xác nhận người giám sát, và xác nhận thao tác. Từ chối cũng ghi lý do và loại bằng chứng, có thể chọn thiếu bằng chứng.
- Lượt mới chỉ được duyệt khi giờ hoàn thành khai báo gốc nằm trong `[started_at, ended_at)` và quyết định xảy ra trước `ended_at + interval '24 hours'` theo giờ server. Server ghi là `teacher_attested`. Actor chịu trách nhiệm xác nhận giờ gốc. Fingerprint, token và giờ thiết bị không xác minh thời điểm thực tế.
- Xác nhận `confirmed_existing` dùng UUID, nội dung và provenance gốc (kể cả sau ghép hoặc nhận qua trạm thay thế cùng buổi). Deadline không chặn xác nhận này. Bản ghi và quyền nghiên cứu cũ giữ nguyên.
- Thiếu bằng chứng hoặc mốc phù hợp giữ `pending_review`; sai quan hệ bị `rejected`, UUID khác nội dung bị `conflict`. Lớp archive, nguồn đã ghép và sai trạm không được ghi mới. Quyết định đầu tiên `accepted_late` hoặc `rejected` giữ nguyên khi nhận lại cùng UUID và fingerprint. Duyệt sau thời hạn trả `review_window_expired`.
- Cả record mới và audit accepted được ghi chung transaction. Audit có actor từ JWT, quan hệ gốc, fingerprint, giờ gốc, bằng chứng, lý do, disposition và giờ review. Hồ sơ giữ UUID, payload, học viên, buổi, trạm và giờ nguồn. `received_at` là giờ nhận qua recovery. Mọi lượt mới qua recovery có `include_in_research=false`.

## API, transaction và queue

| Thay đổi | Bằng chứng |
|---|---|
| `02000_duyet-luot-tap-dong-bo-muon` | Mở rộng assessment `01900`; thêm `review_offline_recovery` và `private.late_recovery_reviews`. Chỉ authenticated owner. Role dịch vụ, anon, station token và DML browser bị chặn. Fingerprint phải khớp assessment trước của actor cho quyết định mới. |
| `02050_giu-khung-gio-buoi-da-dong` | Review phát hiện lifecycle cũ có thể mở lại buổi terminal và tính lại hạn 24 giờ khi đóng. RED tái hiện hai ca. Trigger bảo toàn mốc terminal kể cả DML đặc quyền, giữ retry đóng cùng giá trị. |
| Thứ tự khóa | Lớp → buổi → học viên → trạm → UUID. Advisory lock và PK giúp quyết định đầu tiên có hiệu lực, trigger giữ reject khi client cũ gửi lại. Ca audit lỗi chứng minh rollback cả record. |
| Source và receipt | Hold bền trước khi gọi RPC. Giải phóng Web Lock trong lúc chờ mạng. Kiểm ACK UUID, SHA-256, disposition và mốc review. Gắn receipt với digest của chính envelope. Crash hoặc lỗi local giữ hold và bản gốc. Mirror hỏng thật chỉ xem được bản còn lại; không duyệt khi không đủ kiểm tra mâu thuẫn. Mirror chưa từng tồn tại không chặn bản legacy còn đọc được. |
| Frontend | D6 hiển thị thời hạn, giờ khai, kết quả và lý do. Sau reload, nhãn từ chối của giáo viên phân biệt với lỗi định danh. Đăng xuất cục bộ theo Auth, phiên ưu tiên sessionStorage và fallback bộ nhớ. Import tệp legacy chỉ đối chiếu. |

Chi tiết tham số, trạng thái/error codes và handoff UI/UX V2 trong [OFFLINE_RECOVERY.md](docs/architecture/OFFLINE_RECOVERY.md).

## Kiểm thử trên candidate

| Phạm vi | Kết quả thực tế |
|---|---|
| Fresh migration và ledger | **30/30** đến `20261129002050`. Fresh replay dùng PostgreSQL `template0` và lược đồ/default ACL nền Supabase, seed tổng hợp. Stack Supabase đang chạy được nâng qua hai migration và dùng cho Auth/Edge. Fresh Supabase stack đầy đủ chưa được tạo riêng. |
| pgTAP / ACL | **427/427** trên 17 tệp, gồm 45 assertion mới về review, biên thời gian, role, quan hệ, mã định danh và rollback. |
| Transaction / ACL | **41/41**, gồm 8 interleaving F03 mới. Accept/accept, accept/reject hai hướng, merge hai hướng, promote và archive hai hướng. `pg_blocking_pids` xác nhận thực sự chờ khóa. |
| App/PWA và Edge live | **125/125** không skip, gồm lỗi nguồn và receipt, hold, ACK, flush độc lập, precache và Edge thật. Precache 184 mục, version `8dc3f583df41`. |
| Instructor, QR, Vision | **42/42** Instructor gồm QR decode độc lập, **14/14** Vision software regression. Giữ nguyên `web/vision/` và scoring. |
| Auth/PostgREST, Edge, Chromium | **PASS** local. Ghi thường trả `station_closed` sau đóng. Chủ lớp duyệt hợp lệ; drop ACK sau commit, reload lưu receipt, reject và reload hiện đúng, mirror hỏng còn đối soát bản tốt, logout cục bộ. Hai lượt chính thức tổng hợp gồm một lượt Edge ban đầu và một lượt late, không có lượt cho reject. |
| CSV | **PASS** local. Browser API gọi snapshot, practice trả 1.251 dòng duy nhất đúng phạm vi. MVCC kiểm rút consent đồng thời trong giao dịch tổng hợp rồi rollback cờ, research gate vẫn false. CSV formula guard tiếp tục PASS. |
| BUG-01–06, D07/D08/D10/D11 | Các suite vừa nêu giữ pass cho danh tính/privilege, vòng đời QR, mirror, R08/R12, LF và CSV. Windows thật **DEFERRED**; kiểm checkout LF là mô phỏng trên Linux. |

Review native độc lập `gpt-6.2-sol` high rà ACL, thời gian, audit, lock/consent, queue và lifecycle. Sau sửa, chạy lại 83 ca Node mục tiêu. Các finding chặn đã được khép bằng test. Nhãn cuối của D6 được Lead xác minh lại bằng Chromium sau review. Terra `gpt-6.1-terra` high thực hiện front-end và storage. Luna `gpt-6-luna` high đồng bộ hồ sơ. Lead chạy SQL, hai kết nối, Auth/Edge và trình duyệt thật trên local cùng regression cuối.

## Điều kiện còn lại trước Đ6

- **F03 cross-device DEFERRED/BLOCKED.** Thiết bị gốc là giới hạn luồng D6. Server xác minh JWT, owner, assessment và attestation, chưa xác thực thiết bị vật lý. Trình duyệt thiếu Web Locks chỉ tuần tự trong tiến trình. Retention queue và sửa giờ/định danh vẫn chờ chính sách riêng.
- **POL-01 và MED-01 PENDING chuyên môn.** Giữ đặc tả hiện có, cổng xuất nghiên cứu tắt, chưa có job xóa tự động. Không dùng dữ liệu thật.
- **Staging/Pilot NOT READY.** Owner manual M09c, Windows thật, thiết bị thật, kiểm thử hosted Auth/SMTP/HTTPS và các cổng pháp lý/y khoa chưa nghiệm thu. Legacy CSV RPC được giữ cho consumer chưa xác minh. Tại Đ6 kiểm kê consumer bên ngoài trước khi deprecate.
- **Neon Independent Delta Review.** So manifest 48 tệp và snapshot 40 tệp, replay hai migration mới, kiểm ACL và timestamp sau terminal close, lặp các race accept/reject/merge/archive, kiểm lost ACK và storage lỗi trên đúng profile, xác minh checkout Windows và CSV snapshot. Candidate local chờ Owner chạy manual và quyết định chấp nhận. Hai cột Owner còn trống.

## Bàn giao và checkpoint an toàn

- [Ma trận R01–R13](docs/reports/owner-acceptance/OWNER_ACCEPTANCE_DECISION_MATRIX.md) · [Manual](docs/reports/owner-acceptance/OWNER_MANUAL_ACCEPTANCE_TESTS.md) · [Evidence](docs/reports/owner-acceptance/BACKEND_ACCEPTANCE_EVIDENCE.md) · [Guide](docs/reports/owner-acceptance/OWNER_ACCEPTANCE_GUIDE.md)
- Snapshot Post-Audit 40 tệp riêng tại `/workspace/scratch/aidright-post-audit-wip.DfwOQI`; SHA-256 đã kiểm lại trên bản phục hồi. Chứng cứ 01900 giữ lịch sử. POL/MED giữ nguyên.
- Latest closure pointer `/workspace/scratch/aidright-closure-latest`. Thư mục được trỏ đến chứa `tracked.patch`, `staged.patch`, `untracked.tar`, `files.sha256` (inventory), `artifacts.sha256`, `evidence.sha256`, log, danh sách checkpoint và bản `recovery/` đã phục hồi thử. Kiểm checksum trước khi phục hồi vào bản sao sạch của HEAD. Candidate không có tệp staged, chưa commit/push/deploy.
- Các mốc F1–F3 và bàn giao F4–F5 theo nhóm thay đổi. F6, F7 và bàn giao cuối lưu riêng để tiếp tục từ bước tương ứng.

## Nhật ký theo mốc

## Checkpoint F0

- `backend/final-polish-20261129`: HEAD và remote trùng `e2c3a8d30add6303a21689698c70dc3b8266202f`. Stash `0a8d9ba` còn nguyên.
- Đối chiếu SHA-256 của đủ 40 tệp, artifact và bằng chứng tại `/workspace/scratch/aidright-post-audit-wip.DfwOQI`. Working tree khớp candidate trước batch.
- Stack local: ledger 28 migration đến `20261129001900`, research export false.
- Trạng thái IN PROGRESS. Chốt contract trước implementation, sau đó kiểm thử SQL/transaction, D6 qua browser, full regression và independent review.

## F0 — Cổng thiết kế đã duyệt kỹ thuật

- Mở rộng assessment `01900`, thêm RPC quyết định riêng và audit kết thúc theo UUID. Assessment cung cấp UUID, fingerprint, cửa sổ buổi, thời hạn, mã học viên và quyền hành động. Existing match luôn xác nhận được kể cả sau deadline. Giữ nguyên đường import legacy chỉ đối chiếu.
- Actor từ `auth.uid()`, JWT giảng viên và điều kiện sở hữu lớp. Khóa lớp → buổi → học viên → trạm → UUID. Kiểm lại dữ liệu sau khóa. Giữ chuẩn đóng buổi của đường ghi thường. PK kết quả phân xử UUID; ledger quyết định cố định chống accept/reject đè nhau.
- `teacher_observed` hoặc `supervisor_confirmed` và lý do đối với accept. Reject cần lý do và có thể dùng `insufficient_evidence`. Giờ gốc phải trong `started_at <= claimed < ended_at`, buổi đóng và đủ 24 giờ thời gian server. Giáo viên xác nhận giờ gốc bằng chứng phù hợp, server lưu là `teacher_attested`. Không nhận giờ sửa. Fail closed khi nguồn đã ghép, lớp archive, sai trạm, thiếu thời gian hoặc vượt hạn. Ghi payload gốc, UUID, timestamp, recovery receipt và `include_in_research=false` trong cùng giao dịch audit.
- Thiết bị gốc dùng D6 và Auth. So hai mirror theo UUID và nội dung, chặn quyết định khi thấy khác nhau. Tạo dấu giữ bền trước yêu cầu review trên thiết bị để flush không gửi lại trong lúc mất ACK. Ghi receipt theo UUID/fingerprint/disposition và chỉ báo đã xử lý cục bộ sau commit storage. Queue và mirror nguồn giữ nguyên. Đối soát lại sau crash, không phát sinh quyết định mới. Cross-device giữ BLOCKED.
- Điều kiện nghiệm thu: biên thời gian, role, fingerprint, trùng UUID, rollback audit, áp đồng thời với archive/merge, research false, Chromium/D6 và regression.

## F1–F3 — Mốc implementation

- RED: pgTAP trước thay đổi xác nhận RPC review chưa tồn tại. Migration 02000 giữ hợp đồng 01900, bổ sung eligibility và review nguyên tử. Fingerprint buộc khớp một assessment trước của actor đối với quyết định mới. Reviewer chỉ xác nhận giờ gốc, không có tham số thay giờ.
- Lớp → buổi → học viên → trạm → UUID, kết hợp trigger giữ quyết định từ chối khi client cũ gửi lại. Hai quyết định tranh nhau dùng chính sách quyết định đầu tiên. Candidate SQL cần fresh replay, test role, rollback và concurrency trước nghiệm thu.

## F4–F6 — Mốc bàn giao giữa kỳ

- Terra High bàn giao API và D6, dấu giữ bền, xác nhận trước approve, đăng xuất và bảo toàn queue. Test mục tiêu ban đầu đã chạy. Reviewer riêng đang kiểm tra thêm mirror vắng/lỗi và liên kết receipt với nội dung cục bộ; một lượt đã hold vẫn cho flush các lượt độc lập.
- Luna High cập nhật bốn hồ sơ Owner và tài liệu kiến trúc. R08/R12 phân biệt đúng bộ evidence 01900 đã chạy và thứ cần xác minh cho 02000. Giữ cột Owner trống.
- Fresh replay 29 migration và pgTAP 421/421. Harness PostgreSQL 41/41, gồm tám interleaving F03 mới. Stack Supabase local đã áp 02000, research gate false. Một lượt kiểm thử giữa kỳ gặp lỗi fixture và nhánh phân loại future clock bảo toàn nhãn 01900; đã sửa và chạy lại.
- Tiếp theo: hoàn tất vòng review về frontend/queue, chạy Auth/Edge/Browser thật và regression cuối, diễn tập backup.

## F6 — Checkpoint regression độc lập

- Fresh replay 30/30 (template0 và lược đồ nền Supabase). pgTAP 424/424 tại mốc này. Giao dịch 41/41, gồm 8 ca F03 thực sự tranh khóa. Auth/PostgREST/Edge thật và Chromium đạt, gồm mất ACK sau server commit, reload nhận receipt, từ chối và logout.
- App/Edge 125/125, Instructor 42/42, Vision 14/14, không skip. CSV Auth/PostgREST 1.251 unique và research MVCC PASS trên DB tổng hợp. Cổng research local false.
- Review theo dõi 02050, ACK chặt, marker theo nội dung, không khóa queue trong lúc chờ server, mirror vắng và đăng xuất cục bộ. Đã sửa hiển thị sau reload khi giáo viên từ chối và xác minh lại bằng Chromium. Tiếp theo: thêm ba ca negative RPC phục hồi sai định danh, đồng bộ hồ sơ Owner, lưu candidate cuối.

## F7 — Checkpoint đồng bộ hồ sơ

- R08 và R12 trỏ evidence candidate hiện tại. Bốn hồ sơ Owner, trạng thái, backlog, contract, rules, kiến trúc, ADR và manual M09c đã đồng bộ. Giữ nguyên Post-Audit lịch sử và P5.
- Ba ca negative review sai lớp/buổi/học viên/trạm đã chạy thêm trên DB replay. Kết quả pgTAP cuối 427/427. Phase cuối kiểm tra manifest, backup và điều kiện bàn giao.
