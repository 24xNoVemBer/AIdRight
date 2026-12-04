# Kiến trúc Backend — AIdRight (`BACKEND_ARCHITECTURE.md`)

**Audit baseline source code:** Commit `668b7ce` (`supabase/migrations/20261126000100_*` đến `000200_*`, `supabase/functions/station/*`, `web/instructor/js/api-supabase.js`, `web/app/js/screens/goi6/station-remote.js`). Xem `docs/CURRENT_STATE.md` mục 0 để đối chiếu `Current HEAD` và `Working tree status`.

> Trạng thái trên nhánh handoff nằm ở bảng đối chiếu mục 5. Các mục 1–4 mô tả baseline `668b7ce`.

---

## 1. Xác thực & Giao thức (Authentication & Transport — `AS-IS`)

- **Giao thức môi trường:** Local hiện chạy qua **HTTP localhost (`http://127.0.0.1:54321`)** (`web/shared/api-config.js:6`, `supabase/config.jsonc:12,32`). Môi trường Staging/Production bắt buộc **HTTPS** (`OPS-01`, `OPS-03`).

Backend sử dụng **2 mô hình xác thực tách biệt** cho 2 tác nhân:

| Tác nhân | Cơ chế xác thực | Vòng đời & Giới hạn credential | Bằng chứng |
|---|---|---|---|
| **Giảng viên (Web Khu D)** | Supabase Auth (GoTrue) email + mật khẩu (`signInWithPassword`), cấp JWT role `authenticated` (`jwt_expiry = 3600s`, refresh token rotation bật). Không có luồng tự đăng ký UI (dù `config.jsonc:206` đang để `enable_signup: true` mặc định local). | Quản lý bởi `@supabase/supabase-js@2.119.2`. Quên mật khẩu gọi `resetPasswordForEmail`. | `supabase/config.jsonc:195-206`, `web/instructor/js/api-supabase.js` |
| **Máy trạm (App Khu C)** | Không dùng Supabase Auth (`verify_jwt: false`). Đổi `qrToken` (24 byte base64url, hạn 10 phút) tại `POST /station/open` để nhận `stationToken` (32 byte base64url). Mọi lệnh tiếp theo gửi `Authorization: Bearer <stationToken>`. | Server chỉ lưu SHA-256 hex (`class_sessions.qr_token_hash`, `stations.token_hash`). `stationToken` chỉ giữ trong RAM phiên JS (`station-remote.js:133`), không có TTL độc lập (chỉ hết hiệu lực khi `stations.closed_at IS NOT NULL` hoặc `class_sessions.status <> 'dang-dien-ra'`). Xem thêm rủi ro vòng đời/mất token ở `INV-06` (`BACKLOG.md`). | `supabase/config.jsonc:469-471`, `handlers.ts:104-120,227-274`, `station-remote.js:133` |

---

## 2. Phân quyền PostgreSQL 17 (Authorization, RLS & Quyền bảng — `AS-IS`)

### 2.1 Quyền mức bảng & Phân biệt tĩnh vs hiệu lực (`20261126000110_rls.sql:15-31`)

- Cả 8 bảng bật `ENABLE ROW LEVEL SECURITY` (**chưa bật `FORCE ROW LEVEL SECURITY`**). Theo PostgreSQL 17: **table owner** thông thường bypass RLS nếu không có `FORCE RLS`; **superuser** và role có **`BYPASSRLS`** (như `service_role`) luôn bypass RLS.
- Role `anon`: có `REVOKE insert, update, delete, truncate` trên cả 8 bảng (giữ `SELECT` ở mức bảng để RLS trả 0 dòng thay vì lỗi quyền bảng); không có quyền `EXECUTE` trên bất kỳ RPC nào (`000200:632-654`).
- Role `authenticated`: có `REVOKE insert, update, delete, truncate` trên 4 bảng chỉ đọc (`orgs`, `instructors`, `stations`, `turn_results`). Có policy đọc/ghi `FOR ALL` trên 4 bảng (`classes`, `students`, `class_sessions`, `consents`).
- Role `service_role`: có `BYPASSRLS`, chỉ được dùng bên trong Edge Function `station` qua `Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")` (`station/index.ts:29`).

> [!WARNING]
> **Khoảng trống quyền mức bảng (`AS-IS` tại `668b7ce`):**
> 1. **Thiếu `REVOKE` tĩnh vs Quyền hiệu lực:** `000110_rls.sql` không có câu lệnh `REVOKE TRUNCATE, REFERENCES, TRIGGER` cho `PUBLIC`/`authenticated` trên 4 bảng ghi (`classes`, `students`, `class_sessions`, `consents`). Quyền hiệu lực thực tế trên PostgreSQL 17 phụ thuộc `ALTER DEFAULT PRIVILEGES` của Supabase và cần kiểm chứng runtime ở `BE-P0-02` (Codex Đ1 Hardening `REPORTED` tồn tại quyền `TRUNCATE` hiệu lực trên `consents` ở Cloud local).
> 2. **Quyền ghi cột/bảng trực tiếp:** `authenticated` vẫn được ghi trực tiếp mọi cột của `class_sessions` (gồm `status`, `qr_token_hash`, `qr_expires_at`) và upsert trực tiếp `consents` (`api-supabase.js:971-976, 1382-1384`), đồng thời policy `FOR ALL` kết hợp `ON DELETE CASCADE` tạo rủi ro xóa dây chuyền cần điều tra (`INV-05`).
> *(Các bản sửa `000300` và `000500` mới ở trạng thái `REPORTED` trên Codex Cloud, chưa có trong workspace).*

### 2.2 Quyền thực thi RPC, Triggers & `SECURITY DEFINER` (`000100`, `000200`)

- **8 RPC giảng viên gọi từ client (`000200_rpc-giang-vien.sql`):**
  - Đều là `SECURITY DEFINER` (thực thi với quyền **function owner** — chỉ bypass RLS nếu owner là table owner không chịu `FORCE RLS`, superuser hoặc có `BYPASSRLS`).
  - `REVOKE ALL FROM public, anon`; `GRANT EXECUTE TO authenticated, service_role`.
  - Bắt buộc kiểm tra `auth.uid() IS NOT NULL` và `c.instructor_id = auth.uid()` ngay đầu hàm → sai ném `'not_owner'` (`42501`).
- **2 Trigger `SECURITY DEFINER` (`000100_lop-hoc.sql:129-183`):** `enforce_under18_student_no_name()` và `enforce_under18_class_no_names()` chạy tự động khi DML trên bảng (kể cả từ `service_role`), do đó **không** áp dụng `not_owner`.
- **Hàm helper `has_research_consent(uuid)` (`000100:188-206`, `000110:33-34`):** `SECURITY INVOKER`, `STABLE`, `GRANT EXECUTE TO authenticated, service_role` (dựa vào RLS của người gọi, không kiểm tra `not_owner` riêng).
- **Lưu ý `search_path` (PostgreSQL 17):** các hàm hiện đặt `SET search_path = public` (chưa đặt `pg_temp` ở cuối cùng hay `SET search_path = ''`, dù các tham chiếu chính đã có qualification `public.*`, `pg_catalog.sha256`, `extensions.*`). Xem phân tích chi tiết ở `docs/engineering/SECURITY.md` mục 1.4.

---

## 3. Ranh giới Giao dịch (Transaction Boundaries) & Thứ tự Khóa (`AS-IS`)

### 3.1 Các thao tác ĐÃ có giao dịch nguyên tử & khóa dòng trong baseline `668b7ce`

| Hàm RPC | Ranh giới giao dịch & Khóa (`FOR UPDATE`) | File & Dòng |
|---|---|---|
| `start_class_session` | Khóa `FOR UPDATE OF c, cs` trên `classes` + `class_sessions`, kiểm tra không có buổi khác `dang-dien-ra`, cập nhật trạng thái & QR hash trong 1 giao dịch. Bắt thêm `unique_violation` từ partial unique index. | `000200_rpc-giang-vien.sql:30-75` |
| `refresh_session_qr` | Khóa `FOR UPDATE OF cs` trên `class_sessions`, ghi đè `qr_token_hash` + `qr_expires_at` mới. | `000200_rpc-giang-vien.sql:103-128` |
| `end_class_session` | Khóa `FOR UPDATE OF cs` trên `class_sessions`, đổi `status = 'da-xong'`, xóa QR, rồi đóng mọi `stations` của buổi trong cùng 1 giao dịch. | `000200_rpc-giang-vien.sql:151-174` |
| `resolve_temp_student` | Khóa `FOR UPDATE OF s` trên `p_temp_id`, rồi `FOR UPDATE OF s` trên `p_target_id`, tính `has_research_consent(p_target_id)`, chuyển `turn_results`, `stations.current_student_id` và đặt `merged_into`. *(Lưu ý: thứ tự khóa là `temp` trước `target`, không theo thứ tự UUID chuẩn hóa).* | `000200_rpc-giang-vien.sql:350-393` |
| `withdraw_consent` | Khóa `FOR UPDATE OF s` trên `students`, upsert `consents.withdrawn_at = now()`, xóa mọi `turn_results` có `include_in_research = true` của học viên đó trong 1 giao dịch. | `000200_rpc-giang-vien.sql:414-433` |

### 3.2 Các thao tác CHƯA nguyên tử trong baseline `668b7ce` (Điểm rủi ro Concurrency đã biết)

| Luồng | Hành vi hiện tại (`AS-IS`) | Rủi ro Race Condition / Tính nhất quán | Bằng chứng |
|---|---|---|---|
| **Ghi kết quả trạm (`POST /station/results`)** | Thực hiện **5–6 HTTP request PostgREST rời rạc**: (1) `authenticateStation`, (2) `GET students`, (3) `GET turn_results`, (4) `POST rpc/has_research_consent`, (5) `POST turn_results`, (6) `PATCH stations`. | **Race 1 (`REPORTED` Đ2A — Đóng buổi):** `end_class_session` xen giữa (1) và (5) → ghi `201` vào buổi `da-xong` thay vì `401 station_closed`.<br>**Race 2 (`REPORTED` Đ2B — Rút đồng ý):** `withdraw_consent` xen giữa (4) và (5) → ghi `include_in_research = true` sau khi rút đồng ý. | `handlers.ts:621-791` |
| **Ghi phiếu đồng ý D8 (`markConsentSubmitted`)** | Gọi trực tiếp `client.from("consents").upsert(...)` không khóa `students`. | Tranh chấp với `withdraw_consent` / ghi kết quả và đặt lại `withdrawn_at = null`. | `api-supabase.js:1362-1388` |
| **Tạo lớp (`createClass`)** | 3 lệnh PostgREST tuần tự: insert `classes` → `students` → `class_sessions`. | Lỗi giữa chừng để lại lớp rỗng hoặc thiếu lịch (`BE-P1-03A`). | `api-supabase.js:899-983` |
| **Lấy danh sách trạm (`GET /station/roster`)** | `Promise.all(studentRows.map(...has_research_consent))` (N+1 RPC). | Tốn N truy vấn cho lớp đông (`BE-P1-03B`). | `handlers.ts:429-431` |
| **Giả thuyết rủi ro chưa kiểm chứng (`SUSPECTED RISK`)** | Mở trạm vs đóng buổi (`handleOpen`), ghép tên tạm vs ghi kết quả, cập nhật `under18` vs chèn `students`. | Xem chi tiết trong Investigation Register (`INV-02`, `INV-03`, `INV-04` ở `docs/BACKLOG.md`). | `handlers.ts:301-338`, `000100:129-183` |

---

## 4. UUID, Idempotency & Ba lớp Giới hạn Kích thước (`AS-IS`)

### 4.1 Hành vi Duplicate UUID & Nhánh `SQLSTATE 23505` (`handlers.ts:685-714, 775-778`)
- Client sinh và giữ cố định UUID v4 qua `ensureResultUuid()` (`station-remote.js:31-50`); DB đặt `turn_results.id uuid primary key` (`000100:97`).
- **Nhánh 1 — Đọc kiểm tra trước khi chèn (`handlers.ts:686-714`):**
  - Truy vấn `turn_results?id=eq.<id>&select=id,class_session_id,include_in_research`.
  - Khác `class_session_id` → `409 result_id_conflict`.
  - Cùng `class_session_id` → `PATCH stations` (`last_seen_at`, `current_student_id: null`) rồi trả `200 { id, duplicate: true, includeInResearch }`. **Không kiểm tra `student_id` và không kiểm tra payload tương đương.**
- **Nhánh 2 — Tranh chấp đồng thời chạm khóa chính (`SQLSTATE 23505` / HTTP `409`, `handlers.ts:775-778`):**
  - Khi 2 request gửi đồng thời vượt qua Nhánh 1 và lệnh `POST turn_results` thứ hai nhận `insertRes.status === 409 || insertRes.errorCode === "23505"`, Edge **trả thẳng `200 { id: resultId, duplicate: true, includeInResearch }`** bằng cờ `includeInResearch` vừa tự tính cục bộ, **KHÔNG truy vấn lại DB** để đối chiếu `class_session_id`, `student_id`, payload hay cờ `include_in_research` của bản ghi đã thắng cuộc, và **KHÔNG `PATCH stations`**.
- **Nhánh 3 — UUID đã bị xóa bởi `withdraw_consent`:** vì `withdraw_consent` xóa vật lý dòng `turn_results` có `include_in_research = true`, retry lịch sử sau đó không còn khóa chính để nhận diện trùng (xem `ADR-0003` và `POL-01`).

### 4.2 Ba lớp kiểm tra kích thước tách biệt (`POST /station/results`)
1. **HTTP request size:** `Content-Length > 1_048_576` bytes (`handlers.ts:628-635`) và `rawBytes.byteLength > 65536` bytes (`handlers.ts:637-640`) → `413 payload_too_large`.
2. **JS result & payload object size:** `JSON.stringify(resultObj)` `> 65536` bytes (`handlers.ts:665-668`) và `JSON.stringify(payload)` `> 65536` bytes (`handlers.ts:743-745`) → `413 payload_too_large`.
3. **DB `jsonb` canonical size:** `CHECK (octet_length(payload::text) <= 65536)` (`000100:109`) → SQLSTATE `23514` → Edge ánh xạ sang `413 payload_too_large` (`handlers.ts:779-781`).

*(Lưu ý: các giới hạn kích thước này là lớp phòng vệ defense-in-depth, không tự chứng minh zero media egress.)*

---

## 5. Đối chiếu baseline `668b7ce` và handoff đã kiểm chứng local

| Cơ chế | Baseline `668b7ce` | `handoff/20261127` · Local Verified |
|---|---|---|
| Quyền bảng `authenticated` | `000110_rls.sql` thiếu `REVOKE TRUNCATE/REFERENCES/TRIGGER` trên 4 bảng ghi (quyền hiệu lực xác minh ở `BE-P0-02`); cho ghi mọi cột `class_sessions` & ghi trực tiếp `consents` | Đ1 Hardening (`000300`): thu hồi `TRUNCATE`/`REFERENCES`/`TRIGGER` trên 8 bảng, giới hạn INSERT `class_sessions` 3 cột; Đ2B (`000500`): thu hồi ghi trực tiếp `consents` |
| Validate `POST /station/results` | Kiểm tra 3 lớp kích thước `<= 64 KiB`, UUID, outcome; đọc `isTest` từ client (`handlers.ts:733`); không check `sessionId`, `student_id` khi trùng, nhánh `23505` không đối chiếu lại DB | Đ1 Hardening: `result-schema.ts` validate mọi cấp, đọc `is_test` từ loại buổi DB, kiểm tra `sessionId` → `409 session_mismatch`, đối chiếu cả buổi + học viên khi retry |
| Ghi kết quả có khóa | `POST turn_results` rời qua PostgREST | Đ2A (`000400`) + Đ2B (`000500`): RPC `record_station_result` (`SECURITY INVOKER`, chỉ `service_role`), khóa `class_sessions` → `students` → `stations`, tự tính `include_in_research` trong giao dịch |
| Ghi phiếu D8 | `client.from("consents").upsert(...)` trực tiếp | Đ2B (`00500`), RPC `submit_consent` kiểm tra chủ lớp và khóa `FOR UPDATE` trên `students`. |
| Đọc consent | `has_research_consent` dùng `SECURITY INVOKER` | P0 (`00550`) thu hồi quyền thực thi của `PUBLIC` và `anon`. |
| Bảo trì bảng | ACL mặc định PostgreSQL 17 của Supabase cấp `MAINTAIN` cho các vai trò trình duyệt | P0-mini (`00700`) thu hồi `MAINTAIN` trên tám bảng, giữ các ACL khác và RLS. |
| Tạo lớp | Ba lần ghi từ Web qua PostgREST | Đ3A (`00600`), RPC `create_class_atomic` ghi lớp, học viên và lịch trong một giao dịch. RPC xác minh giảng viên qua `auth.uid()` và rollback cả ba bước nếu có lỗi. |
| Mở trạm, ghi lượt sau ghép học viên | Đọc buổi và tạo trạm riêng, ghi lượt có thể chờ cùng thao tác ghép học viên | Đ3B (`01000`) mở trạm khi giữ khóa chia sẻ trên buổi. Ghi lượt kiểm tra `merged_into` sau khi lấy khóa học viên. Tên dưới 18 được bảo vệ khi ghi học viên cùng lúc đổi loại tuổi của lớp. |
| Retry tạo lớp | Mất phản hồi có thể tạo lớp thứ hai | Đ3A-mini (`00800`) phân xử qua khóa duy nhất theo giảng viên và UUID. Cả bản ghi chống trùng lẫn dữ liệu lớp cùng commit hoặc rollback. |
| Roster | Đọc dữ liệu phân tán và gọi consent từng học viên | Đ5 (`00900`) dùng một RPC `SECURITY INVOKER` dành cho `service_role`. Đo với 1250 học viên từ 1005 xuống một HTTP request đến PostgREST, trả đủ 1250 học viên. |
| Xuất CSV | Một lần đọc, có thể dừng ở giới hạn 1000 dòng của PostgREST | Đ5 đọc từng trang, kiểm tra quyền qua từng lời gọi RPC, giữ cách tổng hợp CSV hiện hành. |
| Hàng đợi offline client | Lọc theo `classId`, không Web Locks, `storage.js:223` trả `true` ngay cả khi chỉ lưu RAM | Đ1 Hardening: lọc theo `sessionId`, tuần tự hóa Web Locks, xác nhận ghi bền thực sự, C4 báo lỗi + nút Thử lại |
| Khôi phục đồng bộ | Một lỗi 4xx chặn các lượt hợp lệ phía sau | Đ4 giữ mục lỗi cùng UUID, buổi/học viên, tách lỗi từng mục khỏi lỗi toàn phiên, chỉ báo queue đã ghi khi storage xác nhận commit. |


### Final Backend Polish

Thứ tự khóa ghi lượt giữ buổi → học viên → trạm. Thu hồi consent và ghép danh tính đồng bộ tại dòng học viên. Vòng đời lớp khóa lớp rồi khóa buổi. Đối soát đọc nguyên bản theo lớp được xác thực và ghi audit riêng. CSV nghiên cứu lấy một snapshot theo quyền, consent và cổng private. Kiểm tra hợp đồng cập nhật ở [API Contracts](API_CONTRACTS.md#7-final-backend-polish-trên-handoff).


## Candidate Post-Audit

Promote/merge khóa lớp rồi học viên. Refresh và mở trạm khóa lớp rồi buổi, kiểm lại QR và trạng thái dưới khóa. Đóng buổi khóa buổi rồi cập nhật trạm, chốt thời gian server sau khi giữ khóa. D11 tuần tự với giảm cấu hình tại lớp. PostgreSQL kiểm constraint và quyền theo [database schema](DATABASE_SCHEMA.md). Các đường app sử dụng mức cô lập PostgreSQL mặc định READ COMMITTED. Với client SQL bảo trì dùng REPEATABLE READ, cần khóa và kiểm tra nhất quán tập con trong giao dịch được duyệt riêng.

D6 dùng [Teacher-approved Late Recovery](OFFLINE_RECOVERY.md). RPC review giữ khóa lớp → buổi → học viên → trạm → UUID, đối chiếu assessment và ghi kết quả + audit terminal trong cùng transaction. Mốc buổi terminal bất biến. App/Edge ghi thường vẫn yêu cầu buổi mở. Trình duyệt giữ hold và receipt ngoài queue nguồn.
