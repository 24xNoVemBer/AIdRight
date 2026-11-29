# Chuẩn Kiểm thử & Xác minh — AIdRight (`TESTING.md`)

Tài liệu này quy định các guardrail an toàn môi trường, danh sách lệnh kiểm thử **thực sự tồn tại** trong repo (theo từng thư mục chạy), phân tách **Software Testing** với **AI Evaluation**, kế hoạch **Concurrency Testing**, và chuẩn ghi nhận kết quả trung thực.

---

## 1. Guardrail An toàn Môi trường & Công cụ (Bắt buộc đọc trước khi chạy)

1. **Ranh giới Local / Staging / Production:**
   - **Tuyệt đối không** sử dụng production credentials, production `SUPABASE_URL`, hay dữ liệu người dùng thật trong môi trường local hoặc khi chạy test tự động.
   - Trước mọi lệnh Supabase CLI hoặc script DB, phải xác minh rõ đích đang trỏ là local (`http://127.0.0.1:54321`, `project_id = "aidright-dev"` trong `supabase/config.jsonc`, không link nhầm project staging/production).
2. **Guardrail bắt buộc cho `db reset`:**
   - `npx supabase@3.4.0 db reset` là lệnh **xóa và dựng lại toàn bộ dữ liệu CSDL**.
   - **Chỉ được phép chạy** trên database local thử nghiệm có thể hủy bỏ (disposable local DB), **sau khi đã xác minh đúng môi trường local** (không trỏ remote/staging/production) **và đã được Owner phê duyệt**.
3. **Cảnh báo `npx` tải package tự động:**
   - Các lệnh dạng `npx supabase@3.4.0 ...` có thể **tự tải package từ npm registry** nếu công cụ chưa có sẵn trong cache máy.
   - Agent **không tự cài đặt hay cho `npx` tải công cụ/dependency mới** khi chưa được Owner cho phép (kiểm tra trước xem công cụ đã tồn tại cục bộ chưa; nếu chưa có và cần tải, dừng hỏi Owner).
4. **Quy tắc về Test bắt buộc bị `SKIPPED` hoặc `NOT RUN`:**
   - Bất kỳ **test bắt buộc (required test)** nào cho phạm vi task mà kết thúc ở trạng thái `SKIPPED`, `NOT RUN` hoặc `BLOCKED` thì **KHÔNG được coi là acceptance criteria đã đạt** và không đạt mức `Local Verified` (`DEFINITION_OF_DONE.md`).

---

## 2. Điều kiện môi trường (Local)

| Thành phần | Yêu cầu | Dùng cho |
|---|---|---|
| **Node.js** | Node 24 (`node:test`) | Chạy 3 bộ test Node trong `web/`, `precache.mjs`, test tích hợp Edge Function |
| **Python** | Python 3 | Chạy static dev server `web/serve.py` (và sau này chạy `station_transaction_checks.py` khi được khôi phục) |
| **Docker + Supabase CLI** | Docker đang chạy + `supabase` CLI (`3.4.0`, kiểm tra đã có sẵn trước khi dùng `npx`) | Chạy Supabase local, `test db` (pgTAP), `functions serve station`, và `db reset` (chỉ khi được duyệt) |
| **File `.env.local`** | Ở thư mục gốc repo (nằm trong `.gitignore`, **không commit**) | Lưu biến cục bộ thử nghiệm: `SERVICE_ROLE_KEY` local (cho `be-station-function.test.mjs`) và tùy chọn `SEED_PASSWORD` local |

---

## 3. Các lệnh kiểm thử thực tế (Phân tách rõ Thư mục chạy — CWD)

### 3.1 Chạy từ thư mục `web/` (không cần Docker)

Định nghĩa trong `web/package.json` (`scripts`, không có `pretest`/`posttest` hook):

```powershell
Set-Location web
npm test                # Chạy: node --test vision/test/*.test.mjs (Software regression tín hiệu Vision — chỉ đọc)
npm run test:app        # Chạy: node --test app/test/*.test.mjs (App PWA + trạm client; suite Edge tự skip nếu chưa đặt SUPABASE_LOCAL_URL)
npm run test:instructor # Chạy: node --test instructor/test/*.test.mjs (Web giảng viên: fixture + Supabase client mock)
```

### 3.2 Chạy từ thư mục gốc repo (`root` — ví dụ `d:\project\First_AIde`)

**A. Cập nhật danh sách ngoại tuyến PWA** (bắt buộc sau mỗi lần thêm/sửa/xóa file runtime trong `web/app/`, nếu không test `app-shell` sẽ báo lỗi):

```powershell
node web/app/tools/precache.mjs
```

**B. Kiểm thử CSDL pgTAP & Edge Function `station` trên Supabase local** *(yêu cầu Docker + Supabase local; tuân thủ Guardrail mục 1 về `npx` và `db reset`)*:

```powershell
# 1. Khởi động Supabase local (đọc supabase/config.jsonc, project_id = "aidright-dev")
npx supabase@3.4.0 start

# 2. (CHỈ chạy trên DB local thử nghiệm có thể hủy bỏ, đã xác minh môi trường & được Owner duyệt)
npx supabase@3.4.0 db reset

# 3. Chạy bộ pgTAP trong supabase/tests/
npx supabase@3.4.0 test db

# 4. Phục vụ Edge Function station trên máy (terminal riêng)
npx supabase@3.4.0 functions serve station

# 5. Chạy test tích hợp Edge Function station (PowerShell)
$env:SUPABASE_LOCAL_URL = "http://127.0.0.1:54321"
node --test web/app/test/be-station-function.test.mjs

# (Hoặc dạng POSIX/bash):
# SUPABASE_LOCAL_URL=http://127.0.0.1:54321 node --test web/app/test/be-station-function.test.mjs

# 6. Tắt Supabase local khi hoàn tất
npx supabase@3.4.0 stop
```

> **Ghi chú kỹ thuật:** `web/app/test/be-station-function.test.mjs` kiểm tra biến `SUPABASE_LOCAL_URL` (không có thì tự `SKIP` kèm lý do) và đọc `SERVICE_ROLE_KEY` local từ biến môi trường hoặc `.env.local` ở gốc repo.

Với Supabase local đã áp dụng migration `00600`, có thể chạy riêng Đ3A bằng `npx supabase@3.4.0 test db supabase/tests/03_tao-lop-nguyen-tu.test.sql`. Bộ này có 23 kiểm tra cho quyền gọi, định danh chủ lớp, dữ liệu dưới 18 tuổi, phản hồi và rollback khi lỗi ở học viên hoặc lịch. Bản handoff đạt 163/163 pgTAP, 17/17 test Web giảng viên và kiểm tra tạo lớp qua PostgREST local. [Checkpoint](../reports/2026-11-27-codex-p0-runtime-checkpoint.md)

Migration `00700` có bốn kiểm tra ACL hiệu lực trong `supabase/tests/04_quyen-bao-tri.test.sql`. Bộ pgTAP đến `00700` đạt 167/167 trên PostgreSQL 17.12. [Checkpoint P0-mini](../reports/2026-11-27-backend-autonomous-checkpoint.md)

- `05_tao-lop-chong-trung.test.sql` kiểm tra retry tạo lớp và ACL nội bộ. Chạy `python3 supabase/tests/class_creation_transaction_checks.py --dsn <DSN-local-cô-lập>` cho ba ca hai giao dịch dùng cùng khóa.
- `06_roster-tram.test.sql` kiểm tra quyền, trạng thái trạm và 1250 học viên tổng hợp. Kiểm tra CSV lớn dùng client thật với PostgREST `max_rows = 1000` và tài khoản tổng hợp. [Số liệu Đ5](../reports/2026-11-27-backend-autonomous-checkpoint.md)
- `06_toan-ven-tram-hoc-vien.test.sql` kiểm tra quan hệ, điều kiện trạm và học viên đã ghép. `07_khoa-cot-dinh-danh-hoc-vien.test.sql` kiểm tra quyền theo cột và xác nhận tên tạm đúng vai trò. `python3 supabase/tests/station_identity_transaction_checks.py --dsn <DSN-local-cô-lập>` kiểm tra hai thứ tự khóa cho mở/đóng buổi, ghép/ghi và đổi thuộc tính dưới 18/ghi tên.
- `node --test web/app/test/be-station-remote.test.mjs` kiểm tra lỗi thứ tự queue, backoff, abort IndexedDB, ACK sai UUID, luồng C3/C5/C6 khi storage lỗi và khóa định danh qua retry.

**C. Dev server cục bộ để kiểm thử giao diện / đi tay E2E** (chạy từ thư mục gốc repo):

```powershell
python web/serve.py 8126 .
```

- Danh mục màn App học viên: `http://localhost:8126/web/app/dev.html`
- Danh mục màn Web giảng viên: `http://localhost:8126/web/instructor/dev.html`
- Phiên tập giả không cần camera (B4/B6/C4): thêm `&fake=1`; chế độ máy chủ local thật: thêm `?api=live`.

---

## 4. Kế hoạch Concurrency Testing & Lưu ý Baseline

- **Trạng thái hiện tại của `supabase/tests/station_transaction_checks.py`:** File này mới ở trạng thái **`REPORTED` (Codex Cloud — Đ2B-mini / Đ2B)** và **chưa tồn tại** trong workspace baseline `668b7ce`. Không chạy hay trích dẫn như kiểm thử đang có sẵn.
- **Kế hoạch Concurrency Testing (bắt buộc sau khi khôi phục script ở `BE-P0-01B` / `BE-P0-01C`):**
  - Sử dụng 2 kết nối PostgreSQL đồng thời và xác minh tranh chấp khóa thực sự qua `pg_blocking_pids`.
  - **Nhóm ca Đ2A (Khóa đóng buổi):** (1) `end_class_session` giữ khóa trước → `record_station_result` bị từ chối sau commit (`401 station_closed`, 0 dòng tạo mới); (2) `record_station_result` giữ khóa trước → commit 1 dòng rồi `end_class_session` hoàn tất; đồng thời kiểm tra quyền `EXECUTE` của `anon`, `authenticated`, `service_role`.
  - **Nhóm ca Đ2B (Khóa giao dịch consent):** (1) `withdraw_consent` thắng khóa trước → lượt ghi chờ nhận cờ `include_in_research = false`; (2) `record_station_result` thắng khóa trước → ghi `true` rồi `withdraw_consent` áp dụng chính sách hiện hành; (3) cấp lại đồng ý D8 qua RPC chờ đúng khóa `students` và từ chối giảng viên ngoài lớp.
  - **Nhóm ca Idempotency đồng thời:** 2 request `POST /station/results` cùng UUID chạy song song nhận đúng 1× `201` và 1× `200`, đúng 1 dòng trong DB; gửi sai buổi (`409`) hoặc sai học viên bị từ chối.
- **Sai lệch lịch sử pgTAP (`BE-P0-02`):** `01_lop-hoc.test.sql:3` khai báo `select plan(39);` và `02_rpc-giang-vien.test.sql:3` khai báo `select plan(63);` (tổng 102), trong khi `docs/backend-d1-check.md:94` và `docs/BAN-GIAO.md:51` ghi file 02 là `70/70`. Cần xác minh trực tiếp khi chạy `npx supabase@3.4.0 test db` ở `BE-P0-02` **trước khi** nhập patch `BE-P0-01B`.

---

## 5. Phân tách bắt buộc: Software Testing vs AI Evaluation

Không gộp chung kiểm thử phần mềm với đánh giá chất lượng mô hình thị giác máy tính:

| Khía cạnh | Software Testing (Luồng App / Web / Backend) | AI Evaluation (Luồng Vision / Thị giác máy — Han phụ trách) |
|---|---|---|
| **Mục tiêu** | Kiểm chứng tính đúng đắn của logic phần mềm, trạng thái UI, PWA/offline, SQL/RLS/RPC, khóa giao dịch, hợp đồng API và bảo mật. | Đánh giá độ chính xác nhận diện động tác sơ cứu trên video/camera thực tế: sai số nhịp ép (MAE BPM ≤ 5 ở ≥ 8/10 clip), tỷ lệ báo đúng/báo nhầm `doll_lifted`, `hands_on_chest`, độ ổn định FPS ở góc chéo 45°, ánh sáng lớp học, trên búp bê CPR và gối. |
| **Công cụ / Phạm vi** | **Mức 1 (Unit/Mock):** `npm test` (chỉ là *software regression* bộ lọc tín hiệu/đếm đỉnh trên fixture cố định), `be-api-supabase.test.mjs`, `be-station-remote.test.mjs`.<br>**Mức 2 (Simulation):** `fixtures`, `&fake=1`, DOM shim.<br>**Mức 3 (Local Real Integration):** Supabase Docker + pgTAP + Edge live + Concurrency 2 kết nối.<br>**Mức 4 (Staging / Real Device):** Staging HTTPS + điện thoại thật iOS/Android. | Bộ dữ liệu đánh giá nội bộ (ngoài repo, tuân thủ cấm đóng gói `kill_test_1/clips*`), chạy thực tế MediaPipe Pose trên điện thoại thật ở nhiều góc quay/ánh sáng/đạo cụ (`web/vision/README.md`, `README.md` mục Kill test 1). |
| **Giới hạn** | `npm test` (14/14) **KHÔNG chứng minh** AI hoạt động đủ chính xác ở góc 45° hay trên điện thoại thật; local tests **KHÔNG chứng minh** `Staging Verified` / `Pilot-ready` / `Production-ready`. | Kết quả AI Evaluation tốt không thay thế kiểm thử RLS, concurrency hay đồng bộ offline của phần mềm. |

---

## 6. Quy tắc ghi nhận kết quả trung thực

- **Không bao giờ** ghi `PASS` nếu chưa tự chạy lệnh trên workspace hiện tại trong phiên làm việc đó.
- Dùng đúng 1 trong 5 nhãn chuẩn:
  - `PASS` — Đã chạy trực tiếp, exit code 0, kèm số lượng test đạt (ví dụ `14/14 PASS`).
  - `FAIL` — Đã chạy trực tiếp, có test thất bại hoặc lỗi thực thi; ghi rõ tên test và lỗi.
  - `SKIPPED` — Test chủ động bỏ qua do điều kiện môi trường (ví dụ `be-station-function.test.mjs` khi chưa đặt `SUPABASE_LOCAL_URL`); **nếu đây là test bắt buộc cho task thì acceptance criteria CHƯA đạt**.
  - `NOT RUN` — Chưa chạy (nêu rõ lý do); **không được tính là acceptance criteria đã đạt nếu là test bắt buộc**.
  - `BLOCKED` — Không thể chạy do thiếu hạ tầng/phê duyệt môi trường; nêu rõ điểm chặn.
- Mỗi dòng kết quả phải đi kèm: **lệnh chính xác**, **thư mục chạy (CWD)**, **trạng thái + số lượng**, và **commit / thời điểm**.


## Kiểm chứng delta Post-Audit

Chạy toàn bộ pgTAP, gồm `15_post_audit_invariants.test.sql` và `16_offline_recovery.test.sql` trên replay sạch. Chạy các script transaction hiện có, thêm `--check post-audit` cho `station_identity_transaction_checks.py` để chạy riêng interleaving mới. Dùng dữ liệu tổng hợp và loopback. Kiểm Edge/Auth/PostgREST thật, Chromium storage/D6, ZBar decode, checkout `core.autocrlf=true` trên Linux và CSV scatter/MVCC. Ghi Windows/thực địa và bằng chứng manual theo môi trường chạy thật. Số liệu tại [báo cáo candidate](../../POST_AUDIT_REMEDIATION_REPORT.md).

## Regression F03 Teacher-approved Late Recovery

Chạy `17_teacher_late_recovery.test.sql` cùng toàn bộ suite và `python supabase/tests/teacher_recovery_transaction_checks.py --dsn "$LOCAL_DB_DSN"`. Kiểm thử browser trên cùng origin/profile gồm thao tác D6, Auth, mất ACK, reload, tiếp tục receipt và logout. Fixture chỉ dùng dữ liệu tổng hợp. Kết quả ở [báo cáo closure](../../FINAL_BACKEND_CLOSURE_REPORT.md).
