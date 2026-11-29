# AIdRight · Final Acceptance Audit & Remediation

## Checkpoint đầu phiên — 29/11/2026

Baseline GitHub đã đối chiếu với local/upstream `backend/final-polish-20261129` tại `cd1f9c99bc84d340e8037887971ed958026e512a`. Working tree sạch lúc bắt đầu. Stash `0a8d9baa798963f8a776c3d37206ebda4f2d23b8` và backup Final Polish đã kiểm checksum. Supabase local trên stack 56321/56322 cần kiểm ledger và bật lại Edge.

| Task | Kế hoạch |
|---|---|
| F02 | Luna đối chiếu bốn hồ sơ Owner Acceptance với source và phân biệt mốc lịch sử. |
| F03–F04 | Terra tái hiện từng lỗi. Chỉ xem xét file đối soát có xác thực chủ lớp trên thiết bị nguồn và đích. Giữ nguyên queue và tách các mirror. |
| F05 | Sol kiểm đường ghi thực tế, khóa và quyền. Áp guard cho tham chiếu vận hành, giữ provenance và replay. |
| F06 | Sol kiểm trust boundary của marker. Giữ export gate tắt và chỉ bảo vệ kỹ thuật trong phạm vi đã duyệt. |
| F08 | Đo việc phân trang và kiểm nhất quán trước khi chọn cách xuất snapshot luyện tập. |

Trạng thái đang thực hiện. Giữ các thay đổi mới ở working tree để Owner kiểm tra.

### Phê duyệt kỹ thuật trước thay đổi

- Ledger local xác nhận đến `01400`, research gate tắt. F05 RED tái hiện 3 đường đặc quyền ghi nguồn đã ghép. Chọn FK cùng lớp chỉ trỏ học viên chưa ghép, khóa học viên trước khi cập nhật trạm trong RPC heartbeat service-only. Giữ FK provenance trên ID lịch sử. Preflight hủy migration nếu dữ liệu cũ vi phạm.
- F06 RED tái hiện 2 ca marker từ client bật quyền nghiên cứu dù không xác minh thời điểm tập. Chọn mặc định false cho lượt mới qua RPC, giữ ACK lịch sử và hợp đồng tham số. Không sửa chính sách consent, export gate hoặc dữ liệu hiện có.
- F03 BLOCKED cho chuyển payload sang thiết bị khác. Các trường văn bản trong result đã lưu chưa có provenance/schema đủ chặt để đóng gói nguyên văn và bảo đảm loại bí mật/media. Dùng import hiện tại qua RPC kiểm owner, giữ dữ liệu trên máy nguồn. F04 RED xác nhận giới hạn toàn mirror và orphan chặn đối soát. Terra đã sửa cách lọc trước giới hạn, giữ hai bản và báo mục bị loại.
- F08 đã chọn RPC snapshot scalar mới, với kiểm owner, metadata lớp và dữ liệu trong cùng statement. Giữ legacy RPC đọc theo trang cho client cũ. Terra phụ trách migration `01650` và client.

## Kết quả và nghiệm thu kỹ thuật

| Task | Finding và bằng chứng | Thay đổi và giới hạn | Trạng thái |
|---|---|---|---|
| F02 · Hồ sơ nghiệm thu | R03/R08/R12 còn trộn hành vi hiện tại với các đoạn baseline. Manual còn ledger cũ và diễn giải QR placeholder. | Đồng bộ bốn tài liệu với 01350, 01150, 01400 và audit đến 01700. Giữ lịch sử tách biệt. Kiểm đủ 13 requirement, hai cột Owner trống. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| F03 · Đối soát khác thiết bị | D6 đọc storage cùng origin/profile. Import chuyển nguyên envelope đến RPC, kiểm quyền chủ lớp và ghi audit. Result có trường văn bản tự do như label, detail và comparisonText. Allowlist key không chứng minh được nội dung tránh secret hoặc media. | Giữ import đã có và đối soát cùng thiết bị. Chưa mở thêm đường tạo gói từ dữ liệu chưa thể xác minh. Cần producer xác thực owner ở nguồn và đích, schema xem được và cấm media/bí mật mà vẫn giữ nguyên định danh và payload. | BLOCKED cho chuyển thiết bị |
| F04 · Hạn mức và queue legacy | RED với 150 mục lớp khác, orphan làm hỏng mirror, dữ liệu IndexedDB ngoài JSON và route trả lớp fallback. | Lọc đúng lớp trước hạn mức. Giữ nguyên từng mirror, loại mục không xác minh được khỏi request và thông báo theo mirror. D6 từ chối lớp không khớp route trước khi đọc. Giới hạn 100 mục/512 KiB mỗi bản request vẫn áp dụng. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| F05 · Học viên đã ghép | RED với service-role gán trạm, import hoặc cập nhật lượt về nguồn đã ghép. Review phát hiện rủi ro đổi đích sau provenance. RED xác nhận đường ghi này có thể làm mất ACK gốc. | 01550 chặn tham chiếu nguồn đã ghép và chuyển heartbeat sang một RPC service-only. 01700 chặn đổi đích hoặc buổi của lượt đã có provenance. Hai thứ tự tranh khóa đạt. Giữ retry gốc, UUID và audit. Preflight báo dữ liệu cũ vi phạm, không tự sửa. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |
| F06 · Marker consent | RED với marker client bật cờ dù không thể chứng minh thời điểm tập. `received_at` do DB đặt, còn `recorded_at` là thời điểm thiết bị báo. | 01600 giữ hợp đồng và luôn ghi cờ false cho lượt mới từ RPC trạm. Lượt cũ giữ cờ đã lưu khi retry khớp. Cơ chế rút và cấp lại phiếu còn được kiểm. Research gate vẫn tắt và cờ lịch sử chưa được chứng thực. DML nội bộ đặc quyền vẫn có thể gán cờ rõ ràng. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE cho luồng ghi. BLOCKED cho nghiên cứu thật |
| F08 · CSV luyện tập | PostgREST live tái hiện trùng mã khi thêm học viên giữa hai trang cũ. | 01650 đọc metadata lớp và toàn bộ dòng trong một snapshot, đúng chủ lớp. Giữ code duy nhất và UUID phân xử lượt đồng hạng. Client từ chối phản hồi lỗi, sai lớp, sai schema hoặc mã trùng. Live kiểm 1.251 dòng duy nhất. Ca MVCC kiểm ghi đồng thời, ghép, thêm học viên và lưu trữ lớp. Chưa benchmark dữ liệu lớn hơn mẫu. | TECHNICALLY ACCEPTED — PENDING OWNER ACCEPTANCE |

Các finding cần tái hiện đều có bằng chứng trong bảng. F03 là giới hạn thiết kế và chính sách dữ liệu, được xác nhận bằng source và kiểm thử import hiện có.

## Kiểm thử và review

- **PostgreSQL và replay** — 343/343 pgTAP trên Supabase local. Replay sạch 24 migration từ database trống, nạp fixture tổng hợp và chạy lại 343/343. Tám bảng domain bật RLS. Heartbeat và ghi lượt chỉ cấp EXECUTE cho service role trong nhóm API. Snapshot luyện tập chỉ cấp authenticated, kiểm owner trong DB. Gate nghiên cứu là false và API role không có quyền cập nhật.
- **Node và Edge** — 106/106 PWA gồm Edge/PostgREST live, 34/34 Instructor và 14/14 Vision read-only, 0 skip. Kiểm thử route, import và storage dùng fixture/mock. Thiết bị thật chưa chạy.
- **Giao dịch** — 26 ca khóa/quyền. Heartbeat/ghép chạy cả hai thứ tự, direct DML báo bận khi học viên đang khóa. Ca MVCC luyện tập giữ kết quả cũ trong statement đang chạy và đọc trạng thái sau commit ở lượt xuất tiếp theo. Preflight từ chối một trạm legacy sai và không đổi dòng dữ liệu hoặc schema.
- **Đo local F08** — 7 lần với 1.251 dòng ổn định. Median hai request legacy 17,4 ms. Median RPC mới cộng dựng CSV client 20,1 ms. Chi phí client giữa hai phép đo khác nhau. Chưa đo tải đồng thời hoặc giới hạn hosted.
- **Independent review** — Agent Sol riêng cho F05/F06 kiểm khóa, provenance, ACL, gate và đề nghị chặn đổi đích sau hiệu chỉnh. Migration 01700 đã qua delta review. Agent Sol riêng cho F03/F04/F08 tái hiện lỗi fallback và IndexedDB, sau đó chạy lại 33/33 ca scoped qua bản sửa. Lead thêm guard mảng thưa và chạy regression cuối. Luna bàn giao chỉnh sửa lịch sử/hiện tại, Terra bàn giao F04/F08. Các model được chọn bằng cấu hình orchestration. Nghiệm thu cuối dành cho Owner.

Log và script thử nghiệm runtime lưu tại `/workspace/scratch/aidright-acceptance-audit.cQ1d5B`, gồm `final-*.log`, `fresh-replay.log`, `fresh-summary.log`, `effective-acl.log`, `preflight-f05.log` và `practice-*.{log,py,mjs}`.

## Migration và trạng thái bàn giao

Ledger local đã áp `01550` → `01600` → `01650` → `01700`. Bản GitHub baseline vẫn là `cd1f9c99bc84d340e8037887971ed958026e512a`. Toàn bộ audit ở working tree, 0 staged. Sử dụng bản backup SHA-256 đã lưu cùng con trỏ `/workspace/scratch/aidright-final-acceptance-audit-latest` và `/workspace/scratch/aidright-acceptance-audit-backup-latest`.

### Tệp thay đổi

- `FINAL_ACCEPTANCE_AUDIT_REPORT.md`
- `docs/BACKLOG.md`
- `docs/CURRENT_STATE.md`
- `docs/adr/0002-rls-and-authorization-boundaries.md`
- `docs/adr/0006-offline-queue-strategy.md`
- `docs/architecture/API_CONTRACTS.md`
- `docs/architecture/DATABASE_SCHEMA.md`
- `docs/reports/owner-acceptance/BACKEND_ACCEPTANCE_EVIDENCE.md`
- `docs/reports/owner-acceptance/OWNER_ACCEPTANCE_DECISION_MATRIX.md`
- `docs/reports/owner-acceptance/OWNER_ACCEPTANCE_GUIDE.md`
- `docs/reports/owner-acceptance/OWNER_MANUAL_ACCEPTANCE_TESTS.md`
- `docs/specs/BUSINESS_RULES.md`
- `supabase/functions/station/handlers.ts`
- `supabase/functions/station/result-schema.ts`
- `supabase/migrations/20261129001550_tham-chieu-hoc-vien-dang-dung.sql`
- `supabase/migrations/20261129001600_ghi-luot-chua-xac-minh-nghien-cuu.sql`
- `supabase/migrations/20261129001650_practice_snapshot.sql`
- `supabase/migrations/20261129001700_bao-toan-dinh-danh-luot-da-ghep.sql`
- `supabase/tests/02_rpc-giang-vien.test.sql`
- `supabase/tests/08_toan-ven-duong-ghi.test.sql`
- `supabase/tests/09_hieu-chinh-danh-tinh.test.sql`
- `supabase/tests/14_practice_snapshot.test.sql`
- `supabase/tests/station_identity_transaction_checks.py`
- `supabase/tests/station_transaction_checks.py`
- `web/app/js/core/storage.js`
- `web/app/js/screens/goi6/station-remote.js`
- `web/app/precache.json`
- `web/app/test/be-station-function.test.mjs`
- `web/app/test/be-station-handlers.test.mjs`
- `web/app/test/o05-reconciliation-export.test.mjs`
- `web/instructor/js/api-supabase.js`
- `web/instructor/js/screens/d6-xuat.js`
- `web/instructor/test/be-api-supabase.test.mjs`
- `web/instructor/test/d6-reconciliation.test.mjs`

## Điều kiện còn lại trước Đ6

- F03 cần phê duyệt producer và kênh chuyển an toàn. Xác minh chủ lớp trên cả thiết bị nguồn và đích, thử quyền khác lớp, payload chứa secret/media, dữ liệu legacy và hash của UUID, học viên, buổi và nội dung có thể chứng minh. Chỉ dùng hợp đồng so sánh và audit hiện có.
- POL-01 cần chốt cơ sở, thời hạn giữ dữ liệu và xử lý xóa, học viên dưới 18, các lượt lịch sử, CSV đã tải và tiêu chuẩn chứng minh consent tại lúc tập. Giữ gate nghiên cứu tắt. Quy tắc lượt đến muộn và hiệu chỉnh giữa hai hồ sơ chính thức vẫn chờ phê duyệt.
- Kiểm preflight trên dữ liệu được phép trước migration F05. Dữ liệu vi phạm cần quy trình xử lý riêng. Kiểm release theo thứ tự DB → Edge → Web/PWA, môi trường Staging HTTPS, Auth/SMTP, RLS hosted, rollback và khôi phục. Kiểm thiết bị thật, MED-01 và các điều kiện Pilot cùng Owner.

## Bàn giao kiểm chứng độc lập cho Anti

Sau khi Owner duyệt commit/push snapshot audit, xác minh SHA được bàn giao và đối chiếu diff với baseline `cd1f9c9` cùng manifest. Chuẩn bị Supabase local cô lập có fixture tổng hợp. Replay đến `01700` trên database trống, kiểm research gate vẫn false. Trong repo chạy:

```bash
npx --offline supabase@3.4.0 test db
(cd web && npm run test:app && npm run test:instructor && npm test)
python3 supabase/tests/station_transaction_checks.py --all --dsn "$AUDIT_LOCAL_DSN"
python3 supabase/tests/class_creation_transaction_checks.py --dsn "$AUDIT_LOCAL_DSN"
python3 supabase/tests/station_identity_transaction_checks.py --dsn "$AUDIT_LOCAL_DSN"
python3 supabase/tests/class_lifecycle_transaction_checks.py --dsn "$AUDIT_LOCAL_DSN"
```

Đặt `SUPABASE_LOCAL_URL`, `SUPABASE_LOCAL_DB_DSN` và service key của stack tổng hợp khi chạy Edge live. Đối chiếu migration mới và log RED/GREEN. Thử hơn 1.000 dòng, thêm mã đứng đầu giữa hai trang legacy rồi đối chiếu số mã duy nhất qua snapshot mới. Kiểm lại D6 từ chối lớp sai, giữ các mirror, import chỉ so sánh. Ghi kết quả tự kiểm riêng và để Owner điền quyết định cuối.
