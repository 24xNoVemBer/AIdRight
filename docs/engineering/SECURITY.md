# Tiêu chuẩn Bảo mật & Trạng thái Thực thi — AIdRight (`SECURITY.md`)

**Snapshot trạng thái repo:** Xem `docs/CURRENT_STATE.md` mục 0 (phân biệt `Audit baseline commit: 668b7ce`, `Current HEAD` và `Working tree status`).

Tài liệu phân tách tuyệt đối giữa:
1. **Chính sách & Yêu cầu bảo mật mục tiêu (Target Security Policy)** — những gì hệ thống hướng tới và phải bảo vệ.
2. **Cơ chế thực thi & Mức độ kiểm chứng thực tế** — phân biệt rõ bằng chứng tĩnh từ SQL/code (`IMPLEMENTED`), kiểm chứng thực thi (`VERIFIED`), báo cáo ngoài workspace (`REPORTED`), lỗ hổng/giả thuyết chưa xác minh (`PARTIAL` / `SUSPECTED RISK`) và hạng mục chưa triển khai (`PLANNED`).

---

## 1. Chính sách & Yêu cầu bảo mật mục tiêu (Target Policy)

### 1.1 Zero Media Egress vs Ba lớp giới hạn kích thước Payload (`<= 64 KiB`)
- **Zero Media Egress (chính sách kiến trúc):** Toàn bộ luồng camera, khung hình và suy luận thị giác máy (`web/vision/`) chạy 100% cục bộ trên thiết bị; ứng dụng không chụp, mã hóa hay gửi video/ảnh lên máy chủ. Cấm sử dụng/đóng gói `kill_test_1/clips*`, `clips_raw`, `clips_timed` và ảnh nền camera mẫu Figma có mặt người thật.
- **Ba lớp giới hạn kích thước tách biệt (Defense-in-Depth — KHÔNG đồng nghĩa zero media egress):**
  1. **HTTP request size (Edge Function):** từ chối ngay nếu header `Content-Length > 1 MiB` (`1_048_576` bytes, `handlers.ts:628-635`) hoặc thân HTTP thô `rawBytes.byteLength > 64 KiB` (`65536` bytes, `handlers.ts:637-640`).
  2. **JS object serialized size (Edge Function):** kiểm tra `JSON.stringify(resultObj)` `<= 65536` bytes (`handlers.ts:665-668`) và `JSON.stringify(payload)` sau khi tách cột top-level `<= 65536` bytes (`handlers.ts:743-745`).
  3. **DB JSONB canonical size (PostgreSQL):** `CHECK (octet_length(payload::text) <= 65536)` trên cột `turn_results.payload` (`20261126000100_lop-hoc.sql:109`), lỗi trả SQLSTATE `23514` (`handlers.ts:779-781` → HTTP `413`). Lưu ý: kích thước `jsonb::text` chuẩn hóa của PostgreSQL có thể hơi khác kích thước chuỗi JSON thô từ client.
  - Các giới hạn này chỉ giúp chặn payload phình to (như chuỗi ảnh base64 lớn), **không tự nó bảo đảm zero media egress** (một ảnh nén cực nhỏ `< 64 KiB` vẫn có thể lọt nếu thiếu kiểm soát kiến trúc client và schema validation sâu ở server).

### 1.2 Giảm thiểu Định danh Lớp dưới 18 tuổi (`under18 = true`) & Giả danh Nghiên cứu (Pseudonymization)
- **Giảm thiểu định danh trực tiếp (`under18 = true`):** Tuyệt đối không lưu, truyền hay hiển thị họ tên thật (`students.display_name` luôn `NULL`), chỉ dùng mã số (`code`, ví dụ `HS-01`; tên tạm tại trạm phải khớp `^[A-Z]{1,4}-?\d{1,4}$`).
  - *Lưu ý chính xác kỹ thuật:* Không lưu `display_name` **KHÔNG đồng nghĩa "zero personal data"**. Mã `code` gắn với `class_id`, đơn vị/trường học, ngày tập và lịch sử lượt vẫn là **dữ liệu giả danh có khả năng tái định danh (pseudonymous / re-identifiable personal data)** khi ghép với danh sách lớp ngoài hệ thống.
- **Giả danh dữ liệu nghiên cứu (Deterministic Pseudonymization — `participant_ref`):** `export_research_rows` sinh `participant_ref = left(encode(sha256(student_id::text || class_id::text), 'hex'), 10)` (`20261126000200_rpc-giang-vien.sql:592`).
  - *Lưu ý chính xác kỹ thuật:* Đây là **pseudonymization tất định** không dùng secret salt/keyed HMAC và bị cắt còn 40 bit — **không khẳng định dữ liệu nghiên cứu đã ẩn danh hoàn toàn (truly anonymous)** khi chưa có đánh giá rủi ro tái định danh (bất kỳ ai đọc được `students`/`classes` hoặc bảng ánh xạ lớp đều có thể tái tính ngược).

### 1.3 Vệ sinh Bí mật (Secrets Hygiene) & Ranh giới Môi trường
- Cấm tuyệt đối đưa `SUPABASE_SERVICE_ROLE_KEY`, mã QR thật, mã trạm (`stationToken`) hay mật khẩu vào Git, source code, log hay ảnh chụp màn hình.
- Trình duyệt (`web/shared/api-config.js`) chỉ được chứa `SUPABASE_URL` và `SUPABASE_PUBLISHABLE_KEY`. Mọi `.env*` phải nằm trong `.gitignore`; `supabase/seed.sql` không chứa mật khẩu cứng.
- `qr_token` (24 byte base64url, hạn 10 phút) và `stationToken` (32 byte base64url) chỉ lưu dạng băm SHA-256 hex trên CSDL; phía client `stationToken` chỉ giữ trong bộ nhớ phiên JS (`station-remote.js:133`).
- **Tách biệt môi trường & Giao thức:** Local hiện chạy qua **HTTP localhost (`http://127.0.0.1:54321`)**; Staging/Production bắt buộc **HTTPS** và tuyệt đối không dùng production credentials ở local/staging/test.

### 1.4 Mô hình Bảo mật PostgreSQL 17: RLS, `SECURITY DEFINER`, `search_path` & Quyền Hiệu lực

Tham chiếu hành vi chuẩn của PostgreSQL 17 (tài liệu chính thức *Row Security Policies* & *Writing `SECURITY DEFINER` Functions Safely*):

1. **RLS & các trường hợp bypass RLS:**
   - Bật `ENABLE ROW LEVEL SECURITY` trên cả 8 bảng `public` (`20261126000110_rls.sql:4-11`). Role `anon` không có policy đọc và bị thu hồi quyền ghi; không có quyền `EXECUTE` trên bất kỳ RPC nào.
   - **Table owner thông thường mặc định bypass RLS** trừ khi bảng bật thêm `ALTER TABLE ... FORCE ROW LEVEL SECURITY` (hiện `000110_rls.sql` **chưa bật `FORCE ROW LEVEL SECURITY`**).
   - **Superuser** và mọi role có thuộc tính **`BYPASSRLS`** (ví dụ `service_role` trong Supabase) **luôn bypass RLS**, kể cả khi bảng bật `FORCE ROW LEVEL SECURITY`.
2. **`SECURITY DEFINER` & phạm vi kiểm tra `not_owner`:**
   - Hàm `SECURITY DEFINER` thực thi với quyền của **function owner** (không mặc nhiên vượt RLS trong mọi trường hợp — nó chỉ bypass RLS nếu function owner là table owner không chịu `FORCE RLS`, hoặc là superuser / có `BYPASSRLS`).
   - **Không áp dụng kiểm tra `not_owner` máy móc cho mọi hàm `SECURITY DEFINER`:**
     - **8 RPC giảng viên gọi từ client** (`authenticated` trong `000200_rpc-giang-vien.sql`) bắt buộc kiểm tra chủ lớp (`not_owner`, SQLSTATE `42501`) ngay đầu hàm và giới hạn quyền `EXECUTE`.
     - **Trigger `SECURITY DEFINER`** (`enforce_under18_student_no_name`, `enforce_under18_class_no_names` trong `000100_lop-hoc.sql:129,157`) chạy tự động theo DML trên bảng (kể cả khi `service_role` từ Edge Function chèn học viên tạm) nên **không** kiểm tra `not_owner`; tương tự với các hàm helper nội bộ không trực tiếp phơi ra cho client.
3. **`search_path`, Trusted Schemas, Schema Qualification & `pg_temp`:**
   - `SET search_path = public` **không phải bảo đảm an toàn tuyệt đối** và không phải khuôn cứng duy nhất cho mọi RPC:
     - Schema `public` chỉ đáng tin cậy nếu không có role không tin cậy nào có quyền `CREATE` trong `public` (PostgreSQL 15+ mặc định thu hồi `CREATE` trên `public` khỏi `PUBLIC`, cần bảo đảm cấu hình này không bị nới lỏng).
     - Trong PostgreSQL, **`pg_temp` mặc định được tìm kiếm ngầm trước** các schema khác đối với bảng/kiểu dữ liệu trừ khi `pg_temp` được **đặt tường minh ở vị trí cuối cùng** (ví dụ `SET search_path = public, pg_temp` hoặc `pg_catalog, public, pg_temp`) hoặc dùng **`SET search_path = ''`** kết hợp gọi tên đối tượng có **schema qualification đầy đủ** (`public.<obj>`, `pg_catalog.<fn>`, `extensions.<fn>`).
     - Tại baseline `668b7ce`, các hàm trong `000100` và `000200` đang dùng `SET search_path = public` (chưa đặt `pg_temp` cuối cùng), tuy đã có schema-qualify các bảng/hàm chính (`public.*`, `pg_catalog.sha256`, `extensions.*`). Khi viết/gia cố RPC mới cần đánh giá rõ trusted schemas và `pg_temp`.
4. **Phân biệt Quyền SQL có hiệu lực thực tế vs Thiếu câu lệnh `REVOKE` trong Migration:**
   - Việc một migration (như `20261126000110_rls.sql`) **không có câu lệnh `REVOKE TRUNCATE, REFERENCES, TRIGGER`** trên 4 bảng `classes`, `students`, `class_sessions`, `consents` mới chỉ là **bằng chứng tĩnh về sự thiếu hụt câu lệnh thu hồi**.
   - **Quyền SQL có hiệu lực thực tế (effective privileges)** của `PUBLIC` / `anon` / `authenticated` phụ thuộc vào `ALTER DEFAULT PRIVILEGES` mặc định của nền tảng Supabase trên schema `public` và **phải được xác minh runtime** bằng `has_table_privilege(...)` / `information_schema.role_table_grants` / pgTAP (`BE-P0-02`).

### 1.5 Toàn vẹn Đồng ý Nghiên cứu (Consent) & An toàn Giao dịch
- **Audit `handoff/20261127` trên PostgreSQL 17.12.** Migration `00550` thu hồi quyền gọi `has_research_consent(uuid)` từ `PUBLIC` và `anon`, giữ quyền `authenticated` và `service_role`. Migration `00700` thu hồi `MAINTAIN` từ `PUBLIC`, `anon` và `authenticated` trên tám bảng nghiệp vụ. Kiểm tra hiệu lực xác nhận chủ bảng, `service_role` và các quyền bảng khác giữ nguyên. [Bằng chứng](../reports/2026-11-27-backend-autonomous-checkpoint.md)
- `00900` và `01000` cấp RPC roster và mở trạm cho `service_role`. `01050` cho phép `authenticated` ghi thông tin roster theo cột. `class_id` và `id` chỉ gán lúc tạo học viên, `merged_into` đi qua RPC được kiểm tra quyền. Chính sách RLS và quan hệ xóa giữ theo baseline.
- Chỉ ghi `include_in_research = true` khi lớp không phải `thuong` **và** học viên có đủ phiếu đồng ý hợp lệ chưa bị rút.
- Duy trì thứ tự khóa nhất quán (ví dụ `class_sessions → students → stations`) giúp **giảm thiểu mạnh nguy cơ deadlock** giữa các RPC tuân thủ thứ tự đó, **nhưng không loại bỏ tuyệt đối mọi deadlock** (vẫn có thể phát sinh từ truy vấn ghi trực tiếp ngoài RPC, cập nhật đa dòng, khóa ngoại `FOR KEY SHARE`, khóa index/unique constraint hoặc thao tác quản trị đồng thời).

### 1.6 Bảo vệ GitHub, Dữ liệu Thiết bị & Vận hành
- Bảo toàn GitHub Protection (`AGENTS.md` mục 7) và ranh giới phê duyệt Owner; không tự chạy `db reset` hay deploy khi chưa được duyệt.
- Giữ nguyên định danh lưu trữ cục bộ (`first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`).

---

## 2. Đối chiếu: Yêu cầu Bảo mật Mục tiêu vs Cơ chế Thực thi & Kiểm chứng (Audit baseline `668b7ce`)

> **Phân biệt mức kiểm chứng:** `IMPLEMENTED (Static)` = kiểm tra tĩnh trong source code `668b7ce`; `VERIFIED (Node)` = đã chạy test Node thực tế; `REPORTED (pgTAP/Edge)` = chỉ có trong báo cáo trước (`docs/backend-d1-check.md`, hiện `NOT RUN`); `REPORTED (Codex Cloud)` = chưa tồn tại trong workspace `668b7ce`.

| Yêu cầu bảo mật mục tiêu | Trạng thái `AS-IS` tại `668b7ce` | Cơ chế thực thi & Khoảng trống đã biết trong workspace | Bản sửa `REPORTED` (Codex Cloud — chưa có trong workspace) |
|---|---|---|---|
| **Zero media egress (kiến trúc client)** | `IMPLEMENTED (Static)` | `web/vision/` chạy cục bộ; `station-remote.js` chỉ gửi JSON `SessionResult`. **Chưa kiểm chứng** trên thiết bị thật Mức 4. | — |
| **3 lớp phòng vệ kích thước Payload `<= 64 KiB`** | `PARTIAL` (`IMPLEMENTED` kích thước; Edge test cũ `REPORTED`) | Edge kiểm tra `Content-Length > 1 MiB`, raw HTTP body `> 64 KiB`, `resultObj` & stripped `payload` `> 64 KiB` (`handlers.ts:628-640,665-668,743-745`); DB có `CHECK (octet_length(payload::text) <= 65536)` (`000100:109`). **Khoảng trống:** chưa có schema validation sâu theo từng trường (`result-schema.ts`). | Đ1 Hardening (`REPORTED`): bổ sung `result-schema.ts` validate cấu trúc sâu mọi cấp & giới hạn chuỗi. |
| **Giảm thiểu định danh trực tiếp lớp `under18`** | `IMPLEMENTED` · Client mock `VERIFIED (Node)` · DB trigger `REPORTED (pgTAP)` | 2 trigger `SECURITY DEFINER` chặn `display_name` (`000100:129-183`); `POST /temp-students` ép regex mã (`handlers.ts:20,515`); `api-supabase.js:908-925` không gửi tên (`duoi-18-khong-gui-ten` PASS). Lưu ý: không phải "zero personal data" và còn giả thuyết race `INV-04`. | — |
| **Giả danh xuất nghiên cứu (`participant_ref`)** | `IMPLEMENTED (Static)` · `REPORTED (pgTAP)` | `export_research_rows` xuất 10 hex đầu SHA-256 (`000200:592`). **Khoảng trống:** pseudonymization tất định không secret salt, chưa đánh giá tái định danh. | Cần đánh giá cùng `POL-01`. |
| **Vệ sinh bí mật & Hash token** | `IMPLEMENTED (Static)` | `api-config.js` chỉ chứa URL + publishable key local; `service_role` qua `Deno.env.get` (`station/index.ts:29`); QR & station token lưu SHA-256; `seed.sql` không cứng mật khẩu; `.env*` trong `.gitignore`. | — |
| **RLS 8 bảng & `anon` = 0 quyền** | `IMPLEMENTED (Static)` · `REPORTED (pgTAP)` | `000110_rls.sql` bật `ENABLE ROW LEVEL SECURITY` (chưa `FORCE`) cả 8 bảng, thu hồi ghi `anon` và 4 bảng chỉ đọc của `authenticated`; 8 RPC giảng viên kiểm tra `not_owner` (`000200`). Cần chạy lại `test db` ở `BE-P0-02`. | — |
| **Quyền mức bảng vượt RLS (`TRUNCATE`/`REFERENCES`/`TRIGGER`)** | **`PARTIAL` (Thiếu `REVOKE` tĩnh; quyền hiệu lực chờ xác minh runtime ở `BE-P0-02`)** | `000110_rls.sql:15-31` **không có câu lệnh `REVOKE`** cho `TRUNCATE`, `REFERENCES`, `TRIGGER` của `PUBLIC`/`authenticated` trên 4 bảng ghi (`classes`, `students`, `class_sessions`, `consents`). Quyền hiệu lực thực tế trên PG 17 Supabase cần kiểm chứng bằng `has_table_privilege` (`BE-P0-02`; Codex Đ1 Hardening `REPORTED` tồn tại quyền `TRUNCATE` trên `consents` ở Cloud local). | Đ1 Hardening (`000300_gioi-han-quyen-ghi.sql`, `REPORTED`): thu hồi trên cả 8 bảng. |
| **Khóa cột nhạy cảm `class_sessions` & ghi trực tiếp `consents`** | **`PARTIAL` (Lỗ hổng mở)** | `authenticated` vẫn có quyền ghi trực tiếp mọi cột `class_sessions` (`api-supabase.js:975` gửi `status: "chua-bat-dau"`) và upsert trực tiếp `consents` (`api-supabase.js:1382-1384`, đặt `withdrawn_at: null`); ngoài ra còn giả thuyết `ON DELETE CASCADE` (`INV-05`). | Đ1 Hardening (`000300`, `REPORTED`): giới hạn INSERT `class_sessions` 3 cột; Đ2B (`000500`, `REPORTED`): thu hồi ghi trực tiếp `consents`, thay bằng RPC D8 có khóa `students`. |
| **Chống Race Condition & Duplicate UUID (`23505`)** | **`PARTIAL` (Lỗ hổng mở)** | `handlers.ts:621-791` chạy 5–6 HTTP request PostgREST rời → race đóng buổi & rút đồng ý; nhận `isTest` từ client (`handlers.ts:733`); pre-check trùng UUID không đối chiếu `student_id` (`handlers.ts:699`); nhánh bắt `23505` (`handlers.ts:776-777`) trả `200` không truy vấn lại DB. Xem thêm giả thuyết `INV-02`, `INV-03`, `INV-07`. | Đ1 Hardening + Đ2A (`000400`) + Đ2B (`000500`, `REPORTED`): RPC `record_station_result` khóa `class_sessions → students → stations`, máy chủ tự suy `is_test` và tính `include_in_research` trong giao dịch. |
| **Chính sách rút đồng ý & chống retry UUID đã xóa (`POL-01`)** | **`PARTIAL` / `WAITING_OWNER_DECISION`** | `withdraw_consent` (`000200:430-432`) xóa vật lý `turn_results` có `include_in_research = true` (mất cả dòng luyện tập lớp thí điểm và mất UUID chặn retry lịch sử). | Vẫn mở (`POL-01`), bắt buộc PO + nhóm nghiên cứu chốt. |
| **Hardening Staging / Cloud / Vận hành (`OPS-01`..`OPS-04`)** | `PLANNED` | `supabase/config.jsonc:206` đang để `enable_signup: true` (local HTTP); chưa có Staging/Production HTTPS, SMTP, monitoring, backup/restore & rollback runbook (`OPS-01`..`OPS-04` trong `docs/BACKLOG.md`). | `OPS-01`..`OPS-04` trong `docs/BACKLOG.md`. |
