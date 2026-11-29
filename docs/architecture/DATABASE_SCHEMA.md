# Lược đồ Cơ sở Dữ liệu — AIdRight (`DATABASE_SCHEMA.md`)

**Audit baseline source code:** Commit `668b7ce` (xem `docs/CURRENT_STATE.md` mục 0 để đối chiếu `Current HEAD` và `Working tree status`):
- `supabase/migrations/20261126000100_lop-hoc.sql`
- `supabase/migrations/20261126000110_rls.sql`
- `supabase/migrations/20261126000200_rpc-giang-vien.sql`
- `supabase/seed.sql`

> **Cập nhật trên `handoff/20261127`.** Đ1–Đ2B (`00300`–`00500`) đã được kiểm chứng trên Supabase local. Migration `00550` thu hồi quyền gọi `has_research_consent(uuid)` từ `PUBLIC` và `anon`. Migration `00600` thêm `create_class_atomic(jsonb, jsonb, jsonb)` để ghi `classes`, `students` và `class_sessions` trong cùng giao dịch. Migration `00700` thu hồi quyền bảng `MAINTAIN` của các vai trò trình duyệt và `PUBLIC` trên tám bảng. Các mục bên dưới mô tả baseline `668b7ce`. [Hợp đồng RPC](API_CONTRACTS.md) · [Quyền đã kiểm chứng](../engineering/SECURITY.md)

---

## 1. Sơ đồ Thực thể – Quan hệ (ERD — `AS-IS`)

Trên handoff, `00800` thêm bảng nội bộ `private.class_creation_requests` với khóa chính `(instructor_id, request_id)`, chỉ lưu fingerprint và ID lớp liên kết. FK xóa bản ghi chống trùng khi lớp bị xóa theo vòng đời hiện có. Bảng bật RLS và thu hồi toàn bộ quyền trực tiếp của các vai trò API. `00900` bổ sung RPC roster dùng những khóa/index đã có trên trạm, học viên, phiếu đồng ý và kết quả. [Kiến trúc backend](BACKEND_ARCHITECTURE.md)

Migration `01000` cập nhật khóa ghi học viên có tên theo lớp cha, bổ sung `open_station_atomic` dành cho Edge và giữ chữ ký `record_station_result`. Giao dịch ghi kiểm tra lớp và trạng thái ghép sau khi khóa học viên. Migration `01050` giới hạn cột INSERT/UPDATE học viên của `authenticated` và giữ quyền đổi `is_temp` theo luồng hiện hành. Các quan hệ FK và hành vi xóa giữ theo chính sách hiện hành.

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
        text email
    }

    ORGS {
        uuid id PK
        text name
    }

    INSTRUCTORS {
        uuid id PK, FK "ref auth.users"
        uuid org_id FK
        text display_name
    }

    CLASSES {
        uuid id PK
        uuid instructor_id FK
        text name
        text kind "thuong | thi-diem-can-thiep | thi-diem-doi-chung"
        boolean under18
        text status "open | done"
        text assigned_module "cpr | cam-mau"
        smallint assigned_level "1..3"
        text assigned_prop
        smallint station_count "1..6"
        timestamptz created_at
    }

    STUDENTS {
        uuid id PK
        uuid class_id FK
        text code "unique(class_id, code)"
        text display_name "NULL if class.under18"
        boolean is_temp
        uuid merged_into FK "self ref students"
    }

    CONSENTS {
        uuid student_id PK, FK
        date adult_on
        date school_on
        date parent_on
        timestamptz withdrawn_at
    }

    CLASS_SESSIONS {
        uuid id PK
        uuid class_id FK
        text kind "tap | kiem-tra-*"
        date scheduled_on
        text status "chua-bat-dau | dang-dien-ra | da-xong"
        timestamptz started_at
        timestamptz ended_at
        text qr_token_hash
        timestamptz qr_expires_at
    }

    STATIONS {
        uuid id PK
        uuid class_session_id FK
        smallint number "1..6"
        text token_hash
        uuid current_student_id FK
        integer pending_count
        timestamptz last_seen_at
        timestamptz opened_at
        timestamptz closed_at
    }

    TURN_RESULTS {
        uuid id PK "SessionResult.id UUID"
        uuid class_session_id FK
        uuid station_id FK
        uuid student_id FK
        boolean is_test
        boolean include_in_research
        text module "cpr | cam-mau"
        smallint level "1..3"
        text outcome "pass | fail | interrupted"
        timestamptz recorded_at
        timestamptz received_at
        jsonb payload "DB jsonb text <= 65536 bytes"
    }

    AUTH_USERS ||--|| INSTRUCTORS : "1-1 cascade"
    ORGS ||--o{ INSTRUCTORS : "has"
    INSTRUCTORS ||--o{ CLASSES : "owns"
    CLASSES ||--o{ STUDENTS : "enrolls"
    STUDENTS ||--o| CONSENTS : "has"
    STUDENTS ||--o{ STUDENTS : "merged_into"
    CLASSES ||--o{ CLASS_SESSIONS : "schedules"
    CLASS_SESSIONS ||--o{ STATIONS : "opens"
    STUDENTS |o--o{ STATIONS : "current_student"
    CLASS_SESSIONS ||--o{ TURN_RESULTS : "records"
    STATIONS |o--o{ TURN_RESULTS : "submitted_via"
    STUDENTS ||--o{ TURN_RESULTS : "performed_by"
```

---

## 2. Chi tiết 8 bảng `public` & Ràng buộc (`20261126000100_lop-hoc.sql`)

| Bảng | Khóa chính & Ngoại | Ràng buộc `CHECK` & `UNIQUE` | Index bổ sung |
|---|---|---|---|
| `orgs` | `id uuid PK` | `name text NOT NULL` | — |
| `instructors` | `id uuid PK → auth.users(id) ON DELETE CASCADE`; `org_id → orgs(id)` | `display_name NOT NULL` | `instructors_org_id_idx` |
| `classes` | `id uuid PK`; `instructor_id → instructors(id)` | `kind ∈ ('thuong','thi-diem-can-thiep','thi-diem-doi-chung')`; `status ∈ ('open','done')`; `assigned_module ∈ ('cpr','cam-mau')`; `assigned_level 1..3`; `station_count 1..6` | `classes_instructor_id_idx` |
| `students` | `id uuid PK`; `class_id → classes(id) ON DELETE CASCADE`; `merged_into → students(id) ON DELETE SET NULL` | `UNIQUE (class_id, code)`; `CHECK (merged_into IS NULL OR merged_into <> id)` | `students_merged_into_idx` (partial `WHERE merged_into IS NOT NULL`) |
| `class_sessions` | `id uuid PK`; `class_id → classes(id) ON DELETE CASCADE` | `kind ∈ ('tap','kiem-tra-truoc','kiem-tra-sau','kiem-tra-sau-2-tuan')`; `status ∈ ('chua-bat-dau','dang-dien-ra','da-xong')` | `class_sessions_class_id_idx`; **Partial unique** `class_sessions_one_live_per_class_idx` `(class_id) WHERE status = 'dang-dien-ra'`; `class_sessions_qr_token_hash_idx` |
| `stations` | `id uuid PK`; `class_session_id → class_sessions(id) ON DELETE CASCADE`; `current_student_id → students(id) ON DELETE SET NULL` | `number 1..6`; `pending_count >= 0` | `stations_class_session_id_idx`; `stations_token_hash_idx`; **Partial unique** `stations_active_number_per_session_idx` `(class_session_id, number) WHERE closed_at IS NULL` |
| `turn_results` | `id uuid PK` (mặc định `gen_random_uuid()`, thực tế trạm truyền UUID `SessionResult.id`); `class_session_id → class_sessions ON DELETE CASCADE`; `station_id → stations ON DELETE SET NULL`; `student_id → students ON DELETE CASCADE` | `module ∈ ('cpr','cam-mau')`; `level 1..3`; `outcome ∈ ('pass','fail','interrupted')`; `CHECK (octet_length(payload::text) <= 65536)` *(kích thước `jsonb::text` chuẩn hóa trong DB)* | `turn_results_class_session_id_idx`; `turn_results_student_id_idx`; `turn_results_station_id_idx` (partial) |
| `consents` | `student_id uuid PK → students(id) ON DELETE CASCADE` | `adult_on date`, `school_on date`, `parent_on date`, `withdrawn_at timestamptz` | PK trên `student_id` |

**Lưu ý toàn vẹn quan hệ cấu trúc (`AS-IS` — xem `INV-01` & `INV-05` trong `docs/BACKLOG.md`):**
- Các khóa ngoại của `turn_results` (`class_session_id`, `station_id`, `student_id`) và `stations` (`class_session_id`, `current_student_id`) là các FK đơn lẻ — tầng bảng **chưa có composite FK** cưỡng chế `students.class_id = class_sessions.class_id` hay `stations.class_session_id = turn_results.class_session_id` (hiện kiểm tra ở Edge Function / RPC).
- Chuỗi `ON DELETE CASCADE` (`classes → students/class_sessions → turn_results/consents`) đi kèm policy `FOR ALL` của `authenticated` trên 4 bảng cha là một rủi ro cần điều tra (`INV-05`) liên quan tới khả năng xóa dây chuyền hồ sơ đào tạo.

---

## 3. Triggers & Hàm Cơ sở dữ liệu (`AS-IS`)

### 3.1 Triggers giảm thiểu định danh lớp dưới 18 tuổi (`20261126000100_lop-hoc.sql:129-183`)
1. `students_enforce_under18_no_name_trg` (`BEFORE INSERT OR UPDATE OF class_id, display_name ON public.students`): gọi `enforce_under18_student_no_name()` (`SECURITY DEFINER`, `SET search_path = public`). Nếu `NEW.display_name IS NOT NULL` và lớp có `under18 = true` → ném lỗi `under18_name_forbidden` (`check_violation`).
2. `classes_enforce_under18_no_names_trg` (`BEFORE UPDATE OF under18 ON public.classes`): gọi `enforce_under18_class_no_names()` (`SECURITY DEFINER`, `SET search_path = public`). Nếu bật `NEW.under18 = true` trong khi lớp đang có học viên mang `display_name IS NOT NULL` → ném lỗi `under18_name_forbidden`.

> **Ghi chú kỹ thuật:** Hai hàm trên là **trigger DML** (không phải RPC client gọi trực tiếp), do đó **không** áp dụng kiểm tra `not_owner`. Đồng thời, cả hai chỉ đọc `EXISTS (...)` ở mức `READ COMMITTED` không khóa lẫn nhau (`INV-04` — giả thuyết race condition cần điều tra).

### 3.2 Hàm trợ giúp tính đồng ý nghiên cứu (`20261126000100_lop-hoc.sql:188-206`)
- `public.has_research_consent(student_id uuid) returns boolean` (`LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public`):
  - Trả `true` khi và chỉ khi tồn tại bản ghi `consents` cho `student_id` với `withdrawn_at IS NULL` và:
    - Lớp `under18 = true`: cả `school_on IS NOT NULL` **và** `parent_on IS NOT NULL`.
    - Lớp `under18 = false`: `adult_on IS NOT NULL`.
  - Đây là hàm helper (không kiểm tra `not_owner` riêng mà dựa vào RLS của người gọi vì là `SECURITY INVOKER`).

### 3.3 8 Hàm RPC giảng viên (`20261126000200_rpc-giang-vien.sql`)
Đều là `SECURITY DEFINER`, `SET search_path = public` (chưa đặt `pg_temp` cuối — xem `SECURITY.md` mục 1.4), kiểm tra chủ lớp `not_owner` ở đầu hàm:
- `start_class_session(p_session_id uuid)`
- `refresh_session_qr(p_session_id uuid)`
- `end_class_session(p_session_id uuid)`
- `live_session_view(p_class_id uuid)`
- `resolve_temp_student(p_temp_id uuid, p_target_id uuid)`
- `withdraw_consent(p_student_id uuid)`
- `export_practice_rows(p_class_id uuid)`
- `export_research_rows(p_class_id uuid)`

---

## 4. Chính sách RLS & Quyền bảng (`20261126000110_rls.sql`)

Cả 8 bảng đều bật `ENABLE ROW LEVEL SECURITY` (**chưa bật `FORCE ROW LEVEL SECURITY`** — theo PostgreSQL 17, table owner thông thường, superuser và role có `BYPASSRLS` như `service_role` vẫn bypass RLS).

| Bảng | `anon` | `authenticated` (RLS policy) | `service_role` (`BYPASSRLS`) |
|---|---|---|---|
| `orgs` | 0 dòng (`REVOKE` ghi) | `SELECT` đơn vị có `instructors.id = auth.uid()` (`orgs_select_own`) | Full (bypass RLS) |
| `instructors` | 0 dòng (`REVOKE` ghi) | `SELECT` dòng `id = auth.uid()` (`instructors_select_own`) | Full |
| `classes` | 0 dòng (`REVOKE` ghi) | `ALL` dòng `instructor_id = auth.uid()` (`classes_all_own`) | Full |
| `students` | 0 dòng (`REVOKE` ghi) | `ALL` học viên thuộc lớp của mình (`students_all_own`) | Full |
| `class_sessions` | 0 dòng (`REVOKE` ghi) | `ALL` buổi thuộc lớp của mình (`class_sessions_all_own`) | Full |
| `consents` | 0 dòng (`REVOKE` ghi) | `ALL` phiếu của học viên thuộc lớp mình (`consents_all_own`) | Full |
| `stations` | 0 dòng (`REVOKE` ghi) | `SELECT` trạm thuộc lớp của mình (`stations_select_own`); `REVOKE` ghi | Full |
| `turn_results` | 0 dòng (`REVOKE` ghi) | `SELECT` kết quả thuộc lớp của mình (`turn_results_select_own`); `REVOKE` ghi | Full |

> **Phân biệt bằng chứng tĩnh vs quyền hiệu lực (`AS-IS`):** `000110_rls.sql` **không có câu lệnh `REVOKE`** cho `TRUNCATE`/`REFERENCES`/`TRIGGER` của `PUBLIC`/`authenticated` trên 4 bảng `classes`, `students`, `class_sessions`, `consents`. Quyền SQL có hiệu lực thực tế trên instance PostgreSQL 17 phụ thuộc `ALTER DEFAULT PRIVILEGES` của Supabase và cần xác minh runtime bằng `has_table_privilege` trong `BE-P0-02` (Codex Đ1 Hardening `REPORTED` tồn tại quyền `TRUNCATE` hiệu lực trên `consents` ở Cloud local).

---

## 5. Chiến lược Dữ liệu mẫu (`supabase/seed.sql`)

- Tạo 2 đơn vị (`Công ty May Sông Hồng`, `Trường THPT Nguyễn Trãi`), 2 giảng viên (`gv1@aidright.test`, `gv2@aidright.test`), 4 lớp (`CTĐ-07` thí điểm can thiệp người lớn, `CLB-PTIT` thường người lớn, `THPT-A2` thí điểm dưới 18, `THPT-B1` đối chứng dưới 18 của `gv2`), 17 học viên (gồm 1 tên tạm `TMP-01`), phiếu đồng ý mẫu, 13 buổi học và 5 kết quả kiểm tra trước.
- **Không ghi cứng mật khẩu:** đọc từ GUC `current_setting('app.seed_password', true)` (từ `SEED_PASSWORD` khi nạp thủ công); nếu trống (mặc định khi `supabase db reset`), tự sinh mật khẩu ngẫu nhiên 24 byte bằng `extensions.gen_random_bytes(24)` (`supabase/seed.sql:9-14`).

### Final Backend Polish

`01100` bổ sung `class_id` trên trạm/kết quả và FK ghép học viên/lớp/buổi/trạm sau preflight. `01150` thêm audit và truy vết kết quả ghép trong schema `private`. `01250` thêm `classes.archived_at` và FK `RESTRICT` bảo toàn kết quả, phiếu và truy vết. `01300` ghi audit đối soát với fingerprint, không lưu lại payload. `01400` thêm `private.research_export_settings`, mặc định tắt. Các bảng private không cấp quyền đọc trực tiếp cho client.


### Final Acceptance Audit

`01550` dùng khóa ghép với `students.active_student_id` cho tham chiếu trạm và kết quả. Provenance vẫn dùng ID gốc. `01700` bảo vệ học viên và buổi của lượt đã ghi provenance. Hai migration dừng khi dữ liệu cũ không khớp để xử lý riêng. `01600` giữ `received_at` của DB và `recorded_at` từ thiết bị, với cờ nghiên cứu false cho lượt mới qua RPC trạm. `01650` dùng một statement để xuất metadata lớp và toàn bộ dòng luyện tập.


## Bổ sung candidate Post-Audit (01750–01900)

- `students`: trigger bảo vệ chiều chuyển chính thức, vai trò ứng dụng mất quyền UPDATE trực tiếp `is_temp`. RPC promote giới hạn chủ lớp.
- `class_sessions`: đổi QR chỉ ở buổi đang chạy, `ended_at` lấy đồng hồ server sau khóa. DDL chốt search path các RPC liên quan và thu hồi quyền gọi trigger U18.
- `classes` / `stations`: sửa kind chỉ cho lớp nháp trống. Số trạm phải thuộc cấu hình lớp, chặn giảm khi còn trạm mở vượt mức. Giữ số trạm lịch sử đã đóng.
- `private.reconciliation_audit`: thêm `verification` tùy chọn cho F03 và các trạng thái đánh giá mới. Giữ RLS, ACL riêng tư và chỉ lưu fingerprint cùng metadata audit.

## F03 Teacher-approved Late Recovery — 02000 và 02050

Bảng `private.late_recovery_reviews` khóa theo lớp và UUID, lưu quan hệ gốc, actor, fingerprint, evidence, reason, giờ gốc, disposition và thời gian server. Accepted có FK tới `turn_results`. Rejected không có kết quả. RLS và ACL đóng với role ứng dụng. Áp guard trước insert để bảo vệ UUID bị từ chối cùng lớp, và guard mốc thời gian của buổi terminal để giữ hạn 24 giờ. Không có dữ liệu media hoặc bản sao payload trong audit.
