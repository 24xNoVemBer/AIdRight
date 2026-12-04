# ADR-0002: Phân quyền RLS theo chủ lớp, `SECURITY DEFINER` RPC & cô lập `service_role`

- **Status:** `RECONSTRUCTED` · `PARTIAL` (`AS-IS` tại `668b7ce`) / `REPORTED — Codex Cloud` (Đ1 Hardening `000300`, Đ2B `000500` chưa có trong workspace)
- **Date:** 2026-11-26
- **Scope:** `supabase/migrations/20261126000110_rls.sql`, `20261126000200_rpc-giang-vien.sql`, `supabase/functions/station/index.ts`, `web/instructor/js/api-supabase.js`

---

## Context

Dữ liệu AIdRight chứa thông tin nhạy cảm theo lớp và đơn vị thí điểm (danh sách học viên, hồ sơ lớp dưới 18 tuổi tuyệt đối không lưu tên, phiếu đồng ý nghiên cứu, dữ liệu lượt tập và xuất CSV). Hệ thống phải bảo đảm:
- Khách vãng lai (`anon`) không đọc hay ghi được bất kỳ bảng hay RPC nào.
- Giảng viên A không đọc/ghi/thao tác được lớp, học viên, buổi học, trạm hay kết quả của giảng viên B, ngay cả khi biết trước UUID.
- Các bảng do máy trạm ghi (`stations`, `turn_results`) không bị trình duyệt giảng viên sửa trực tiếp; khóa `service_role` tuyệt đối không lộ ra client.
- Chuyển trạng thái buổi học, sinh/hủy QR, ghép tên tạm, rút đồng ý và xuất dữ liệu phải đi qua logic kiểm soát chặt phía máy chủ.

---

## Decision

### Bổ sung trên `handoff/20261127`

Migration `00550` thu hồi quyền thực thi `has_research_consent(uuid)` của `PUBLIC` và `anon`. Đ3A dùng `create_class_atomic` với `SECURITY DEFINER` và `search_path = public, pg_temp` để gộp ba bước ghi vào một giao dịch. RPC xác định chủ lớp bằng `auth.uid()`, yêu cầu hồ sơ trong `public.instructors`, gọi các đối tượng bằng tên schema và dùng danh sách trường cho phép. Quyền gọi trong nhóm vai trò API giới hạn ở `authenticated` và `service_role`. [Hợp đồng và kiểm chứng](../reports/2026-11-27-codex-p0-runtime-checkpoint.md)

### Đang thực thi (`AS-IS` tại `668b7ce`)

1. **Bật RLS trên toàn bộ 8 bảng `public`** (`20261126000110_rls.sql:4-11`) với chính sách cô lập theo chủ lớp `instructor_id = auth.uid()`:
   - `anon`: thu hồi `INSERT, UPDATE, DELETE, TRUNCATE` trên cả 8 bảng (giữ quyền `SELECT` ở mức bảng nhưng không có policy cho `anon`, để RLS trả 0 dòng thay vì lỗi quyền bảng); thu hồi toàn bộ quyền `EXECUTE` trên 8 RPC giảng viên và `has_research_consent`.
   - `authenticated`:
     - Chỉ đọc (`SELECT` theo policy sở hữu + `REVOKE insert, update, delete, truncate`) trên 4 bảng: `orgs`, `instructors`, `stations`, `turn_results`.
     - Đọc/ghi (`FOR ALL` với `USING` & `WITH CHECK` theo sở hữu lớp) trên 4 bảng: `classes`, `students`, `class_sessions`, `consents`.
2. **8 hàm RPC giảng viên gọi từ client dùng `SECURITY DEFINER` + `SET search_path = public`** (`20261126000200_rpc-giang-vien.sql`):
   - `REVOKE ALL FROM public, anon`; `GRANT EXECUTE TO authenticated, service_role` (dòng 632–654).
   - Mỗi RPC giảng viên đều kiểm tra `auth.uid() IS NOT NULL` và xác minh đối tượng thuộc lớp có `c.instructor_id = auth.uid()` ngay đầu hàm; vi phạm ném `'not_owner'` (`errcode = '42501'`). *(Lưu ý: quy tắc `not_owner` chỉ áp dụng cho RPC client gọi trực tiếp, **không** áp dụng máy móc cho 2 trigger `SECURITY DEFINER` trong `000100_lop-hoc.sql:129-183` hay hàm helper nội bộ.)*
   - Theo hành vi PostgreSQL 17, `SECURITY DEFINER` thực thi với quyền **function owner** (chỉ bypass RLS nếu function owner là table owner trên bảng chưa bật `FORCE ROW LEVEL SECURITY`, hoặc là superuser / có `BYPASSRLS`); nhờ đó RPC có thể cập nhật `stations`/`turn_results` mà không cần cấp quyền ghi trực tiếp 2 bảng đó cho `authenticated`. *(Lưu ý: `SET search_path = public` hiện chưa đặt `pg_temp` ở cuối cùng; xem phân tích `search_path` / trusted schemas tại `docs/engineering/SECURITY.md` mục 1.4.)*
3. **Cô lập `service_role` ở Edge Function `station`:**
   - Chỉ đọc từ `Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")` trong `supabase/functions/station/index.ts:29`, dùng để gọi PostgREST với quyền `BYPASSRLS` sau khi Edge tự xác thực `qrToken` hoặc `stationToken`.
   - Trình duyệt (`web/shared/api-config.js`) chỉ dùng `SUPABASE_PUBLISHABLE_KEY`.

### Khoảng trống quyền hiện hành trong `668b7ce` (`AS-IS` gaps — phân biệt 3 tầng: Missing `REVOKE` vs Effective Privileges vs Exploitability)

1. **Thiếu `REVOKE` tĩnh vs Quyền SQL hiệu lực vs Khả năng khai thác qua API/RPC:**
   - *Missing `REVOKE` (bằng chứng tĩnh):* `000110_rls.sql:15-31` không có câu lệnh `REVOKE TRUNCATE, REFERENCES, TRIGGER` cho `PUBLIC`/`authenticated` trên 4 bảng ghi (`classes`, `students`, `class_sessions`, `consents`) và `REFERENCES`/`TRIGGER` trên 8 bảng.
   - *Effective SQL privileges (cần xác minh runtime ở `BE-P0-02`):* phụ thuộc `ALTER DEFAULT PRIVILEGES` mặc định của Supabase trên PostgreSQL 17 (Codex Đ1 Hardening `REPORTED` tồn tại quyền `TRUNCATE` hiệu lực trên `consents` ở Cloud local).
   - *Exploitability qua API/RPC:* PostgREST tiêu chuẩn **không** mở endpoint cho lệnh `TRUNCATE` (khai thác `TRUNCATE` đòi hỏi một đường thực thi SQL trực tiếp hoặc RPC không an toàn), nên rủi ro này thuộc lớp defense-in-depth ở mức DB. Ngược lại, hai điểm (2) và (3) bên dưới **có thể gọi trực tiếp qua PostgREST** từ trình duyệt `authenticated`.
2. **Role `authenticated` còn quyền ghi trực tiếp mọi cột của `class_sessions` (khai thác được qua PostgREST):** web giảng viên đang gửi tường minh `status: "chua-bat-dau"` khi tạo lịch (`api-supabase.js:975`), nhưng về quyền DB thì client có thể ghi thẳng `status = 'dang-dien-ra'`, `qr_token_hash`, `qr_expires_at` bỏ qua RPC `start_class_session` / `end_class_session`.
3. **Role `authenticated` còn quyền ghi/upsert trực tiếp bảng `consents` (khai thác được qua PostgREST):** `api-supabase.js:1382-1384` bỏ qua khóa đồng bộ trên `students` và có thể đặt `withdrawn_at = null` trực tiếp; đồng thời policy `FOR ALL` + `ON DELETE CASCADE` tạo rủi ro xóa dây chuyền cần điều tra (`INV-05` trong `docs/BACKLOG.md`).

### Đã báo cáo (`REPORTED — Codex Cloud`, chưa có trong workspace)

- **Đ1 Hardening (`20261126000300_gioi-han-quyen-ghi.sql`, `REPORTED`):** thu hồi `TRUNCATE`, `REFERENCES`, `TRIGGER` của `PUBLIC`, `anon`, `authenticated` trên cả 8 bảng; giới hạn quyền ghi `class_sessions` của `authenticated` chỉ cho phép `INSERT` 3 cột (`class_id`, `kind`, `scheduled_on`, để DB tự gán mặc định `status = 'chua-bat-dau'`), đồng thời bỏ gửi `status` ở `api-supabase.js:971-976`.
- **Đ2A (`20261126000400`, `REPORTED`) & Đ2B (`20261126000500`, `REPORTED`):** thu hồi quyền ghi trực tiếp `consents` của các role trình duyệt (chuyển D8 sang RPC `SECURITY DEFINER` có kiểm tra chủ lớp và khóa `students`); RPC ghi kết quả `record_station_result` dùng `SECURITY INVOKER` và chỉ cấp quyền `EXECUTE` cho `service_role` trong nhóm role API.

---

## Alternatives

1. **Cho `authenticated` dùng `SECURITY INVOKER` cho mọi RPC và mở quyền `UPDATE`/`DELETE` có điều kiện qua RLS trên `stations`, `turn_results`, `class_sessions`:**
   - Tránh `SECURITY DEFINER`, nhưng buộc phải mở quyền ghi trên `stations` và `turn_results` cho `authenticated`, làm rộng bề mặt tấn công (giảng viên có thể sửa trực tiếp điểm/lượt tập hoặc trạng thái trạm ngoài quy trình RPC).
2. **Đưa toàn bộ thao tác giảng viên qua Edge Function thay vì gọi PostgREST/RPC trực tiếp:**
   - Tập trung kiểm tra quyền ở tầng ứng dụng, nhưng tăng độ trễ, lặp lại lớp CRUD đơn giản (`classes`, `students`) và mất lớp phòng vệ sâu mặc định của RLS PostgreSQL.

---

## Rationale

### `EVIDENCED`
- **Hợp đồng RLS theo chủ lớp & chỉ `service_role` ghi `stations`/`turn_results`:** quy định tại `docs/plans/2026-11-26-backend-d1.md:83-88`.
- **Giữ quyền `SELECT` mức bảng cho `anon`:** ghi chú trực tiếp trong `20261126000110_rls.sql:14` nhằm để RLS trả về 0 dòng thay vì lỗi quyền bảng (khớp test `anon-khong-doc-gi`).
- **Mọi RPC giảng viên dùng `SECURITY DEFINER`, `SET search_path = public`, kiểm tra `not_owner` đầu hàm:** `docs/plans/2026-11-26-backend-d1.md:89,181` và `20261126000200_rpc-giang-vien.sql:3`.
- **Cô lập `service_role` khỏi repo và trình duyệt:** `docs/plans/2026-11-26-backend-d1.md:24,189`, `web/shared/api-config.js:3`.

### `INFERRED`
- Trong thiết kế Đ1 ban đầu, quyền mặc định của Supabase trên schema `public` (vốn cấp rộng cho `authenticated` khi tạo bảng mới) khiến quyền `TRUNCATE`/`REFERENCES`/`TRIGGER` và quyền cột trên `class_sessions` không bị thu hồi triệt để trong `000110_rls.sql` cho tới khi được audit ở đợt Đ1 Hardening (`REPORTED`).
- Việc Codex Cloud chọn `SECURITY INVOKER` (chỉ cấp `service_role`) cho `record_station_result` giúp giảm số lượng hàm `SECURITY DEFINER` có đặc quyền cao trong DB.

### `UNKNOWN`
- Yêu cầu quản trị cấp đơn vị (`orgs`) có cần vai trò quản trị viên tổ chức (đọc nhiều lớp của nhiều giảng viên trong cùng `org_id`) ở Đ2 hay không chưa được chốt trong kiến trúc phân quyền hiện tại.

---

## Consequences

### Tích cực
- Phòng vệ nhiều lớp cho dữ liệu giảng viên: RLS ngăn truy cập chéo lớp ở tầng DB ngay cả khi có lỗi ở tầng web; `stations` và `turn_results` không thể bị sửa trực tiếp từ trình duyệt (lưu ý `000110_rls.sql` dùng `ENABLE ROW LEVEL SECURITY`, chưa `FORCE`, nên table owner/superuser/`BYPASSRLS` vẫn bypass RLS theo chuẩn PostgreSQL 17 — xem `SECURITY.md` mục 1.4).
- Cả 8 RPC giảng viên gọi từ client đều kiểm tra chủ sở hữu (`not_owner`) ngay đầu hàm (trong khi 2 trigger `SECURITY DEFINER` trong `000100` không áp dụng `not_owner` máy móc). *(Lưu ý: `SET search_path = public` hiện chưa đặt `pg_temp` ở cuối cùng và chỉ là biện pháp giảm thiểu một phần, không phải bảo đảm tuyệt đối — xem `SECURITY.md` mục 1.4.)*

### Đánh đổi
- Phải duy trì kỷ luật thu hồi quyền mức bảng/cột rõ ràng mỗi khi tạo bảng hoặc hàm mới (PostgreSQL không tự ẩn `TRUNCATE` khi bật RLS).
- Nâng cấp quyền cột `class_sessions` và chuyển D8 sang RPC (nếu áp dụng bản sửa Đ1 Hardening & Đ2B) yêu cầu phát hành đồng bộ migration + web giảng viên.

### Rủi ro còn tồn tại (`AS-IS` tại `668b7ce`)
- **Nghiêm trọng (P0 — chờ xác minh quyền hiệu lực ở `BE-P0-02`):** `000110_rls.sql` thiếu `REVOKE TRUNCATE/REFERENCES/TRIGGER` trên `classes`, `students`, `class_sessions`, `consents` (Codex Đ1 Hardening `REPORTED` tồn tại quyền `TRUNCATE` hiệu lực trên `consents` ở Cloud local — nếu có hiệu lực sẽ vượt kiểm tra từng dòng của RLS).
- **Cao (P0):** Role `authenticated` có thể ghi trực tiếp cột `status`/`qr_token_hash`/`qr_expires_at` của `class_sessions` và ghi trực tiếp bảng `consents` (phá vỡ kiểm soát vòng đời buổi học và đồng bộ khóa consent).
- **Giả thuyết cần điều tra (`INV-05`):** Policy `FOR ALL` trên 4 bảng cha kết hợp `ON DELETE CASCADE` xuống `turn_results`/`consents`.

---

## Evidence

- `supabase/migrations/20261126000110_rls.sql:4-34, 37-161` (bật RLS 8 bảng, `REVOKE` hiện hành thiếu `TRUNCATE`/`REFERENCES`/`TRIGGER` trên 4 bảng ghi, 8 policy)
- `supabase/migrations/20261126000200_rpc-giang-vien.sql:10-40, 138-175, 330-434, 632-654` (8 hàm `SECURITY DEFINER`, kiểm tra `not_owner`, `REVOKE`/`GRANT`)
- `supabase/functions/station/index.ts:27-34` (dùng `SUPABASE_SERVICE_ROLE_KEY` phía server)
- `web/instructor/js/api-supabase.js:971-982, 1382-1384` (ghi trực tiếp `class_sessions.status` và upsert `consents`)
- `docs/reports/codex-cloud/codex-d1-hardening-report.md:19-23` và `docs/reports/codex-cloud/codex-d2b-report.md:16-20` (`REPORTED`)

---

## Open questions

1. **Owner:** Duyệt ưu tiên P0 khôi phục migration thu hồi quyền bảng (`TRUNCATE`/`REFERENCES`/`TRIGGER`), giới hạn cột `class_sessions` và chuyển D8 `consents` sang RPC vào workspace `main` trước mọi đợt deploy?
2. **PO / Owner:** Khi mở rộng Đ2 (màn Tổ chức), có phát sinh vai trò quản trị viên đơn vị (`org_admin`) hay chỉ giữ mô hình 1 giảng viên sở hữu lớp (`instructor_id = auth.uid()`)?


## Bổ sung Final Acceptance Audit

Heartbeat và ghi kết quả vẫn chỉ cấp cho service role. Heartbeat giữ thứ tự khóa buổi, học viên, trạm. FK hoạt động và trigger provenance bảo vệ thêm DML trực tiếp. Cờ nghiên cứu cho lượt mới qua trạm mặc định false dù client báo live. Policy nghiên cứu và gate mặc định tắt được giữ. RPC snapshot luyện tập chỉ cấp cho chủ lớp đã xác thực.
