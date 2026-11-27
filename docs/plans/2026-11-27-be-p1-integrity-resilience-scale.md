# Đặc tả Kỹ thuật & Kế hoạch Triển khai — Đ3 · Đ4 · Đ5: Toàn vẹn Dữ liệu, Hàng đợi Bền vững & Hiệu năng Quy mô lớn

- **Ngày lập:** `2026-11-27`
- **Audit baseline source code:** `668b7ce` + working tree P0 (`000300`–`000500` đã `APPROVE` ở tầng tĩnh & Node Mức 1–2; **chưa chạy Mức 3 Docker**)
- **Phân tầng quy trình (`AGENT_WORKFLOW.md`):** `Full 10-step` (rủi ro cao: migration, RPC, trigger locking, offline storage schema, hợp đồng API, chính sách lưu trữ hồ sơ)
- **Điều kiện kích hoạt BẮT BUỘC (Gate 0):**
  > **CHỈ ĐƯỢC PHÉP BẮT ĐẦU** triển khai tài liệu này **SAU KHI**:
  > 1. Toàn bộ P0 (`000300` → `000400` → `000500`, Edge `handlers.ts` + `result-schema.ts`, PWA offline queue, `station_transaction_checks.py`) đạt **`Local Verified` (Mức 3 Docker PASS 100%, 0 test bắt buộc bị `SKIPPED`/`NOT RUN`)** và qua `BE-P0-01C` Owner Acceptance; **VÀ**
  > 2. Owner phê duyệt tường minh từng quyết định phạm vi/chính sách ở Phần I mục 9.
- **Liên kết:** [`docs/BACKLOG.md`](../BACKLOG.md) (`BE-P1-01`, `BE-P1-02`, `BE-P1-03A/B/C`, `INV-02`..`INV-05`, `INV-08`, `INV-09`), [`docs/engineering/SECURITY.md`](../engineering/SECURITY.md), [`docs/engineering/TESTING.md`](../engineering/TESTING.md), [`docs/architecture/API_CONTRACTS.md`](../architecture/API_CONTRACTS.md)

---

# Phần I — Đặc tả Công việc (`TASK_SPEC` — Bước 3 `Specify`)

## 1. Objective (Mục tiêu)

Chuẩn bị sẵn đặc tả kỹ thuật và kế hoạch triển khai theo 3 đợt kế tiếp P0 (**Đ3 → Đ4 → Đ5**) để xử lý dứt điểm các hạng mục P1 và giả thuyết rủi ro còn mở trước mốc thí điểm/quy mô lớn:
1. **Đ3 — Toàn vẹn Dữ liệu & RCA (`BE-P1-03A` + `INV-02`..`INV-05`):** Tạo lớp + học viên + lịch buổi học nguyên tử qua `create_class_atomic`; khóa buổi học khi mở trạm qua `open_station_atomic`; chặn ghi lượt mới vào học viên tạm đã ghép (`merged_into IS NOT NULL`); khóa chéo trong trigger `under18`; và hoàn tất phân tích/quyết định kiểm soát xóa dây chuyền `ON DELETE CASCADE` (`INV-05`).
2. **Đ4 — Hàng đợi Bền vững & Đối soát (`BE-P1-01`, `BE-P1-02`, `INV-08`, `INV-09`):** Phân tách rõ phần kỹ thuật (chống head-of-line blocking bằng cách cách ly lỗi 4xx vĩnh viễn sang `station_quarantined_queue_v1`) với phần chính sách/phạm vi cần Owner chốt (mốc Pre-Pilot vs Đ2, đối soát lượt thuộc buổi đã đóng, đổi danh tính học viên phía server sau khi đã đồng bộ).
3. **Đ5 — Hiệu năng & Quy mô lớn (`BE-P1-03B`, `BE-P1-03C`):** Loại bỏ vòng lặp N+1 của `GET /station/roster` bằng 1 RPC `station_roster_view` và phân trang xuất CSV vượt giới hạn `max_rows = 1000` của PostgREST (`supabase/config.jsonc:20`).

---

## 2. Problem (Vấn đề cần giải quyết — Kiểm chứng trên codebase hiện tại)

1. **Đ3 (`BE-P1-03A` & các giả thuyết `SUSPECTED RISK` `INV-02`..`INV-05`):**
   - [`web/instructor/js/api-supabase.js`](../../web/instructor/js/api-supabase.js#L899-L984): `createClass` vẫn thực hiện 3 lệnh PostgREST `.insert()` rời (`classes` → `students` → `class_sessions`); nếu lỗi mạng/ràng buộc ở bước 2 hoặc 3, CSDL tồn tại lớp rỗng hoặc lớp thiếu buổi học.
   - [`supabase/functions/station/handlers.ts`](../../supabase/functions/station/handlers.ts#L301-L345) (`INV-02`, `SUSPECTED RISK`): `handleOpen` đọc `class_sessions` ở request 1 rồi `POST stations` ở request 2 mà không khóa `class_sessions`, có thể mở trạm mới sau khi `end_class_session` vừa đóng buổi; đồng thời dòng `322` đang kiểm tra cứng `1..6` thay vì `classes.station_count`.
   - [`supabase/migrations/20261126000500_dong-bo-giao-dich-consent.sql`](../../supabase/migrations/20261126000500_dong-bo-giao-dich-consent.sql#L53-L61) (`INV-03`, `SUSPECTED RISK`): `record_station_result` khóa `public.students` theo `id` và `class_id` nhưng chưa lọc `merged_into IS NULL`; lượt ghi trễ vào `p_temp_id` đã ghép có thể bị ẩn khỏi `live_session_view` (`000200:314`) và `export_practice_rows` (`000200:543`).
   - [`supabase/migrations/20261126000100_lop-hoc.sql`](../../supabase/migrations/20261126000100_lop-hoc.sql#L129-L183) (`INV-04`, `SUSPECTED RISK`): 2 trigger `enforce_under18_student_no_name` và `enforce_under18_class_no_names` dùng `EXISTS` ở `READ COMMITTED` mà không khóa `FOR SHARE` bảng đối ứng, có thể bỏ sót khi `UPDATE classes.under18 = true` chạy song song với `INSERT students`.
   - [`supabase/migrations/20261126000100_lop-hoc.sql`](../../supabase/migrations/20261126000100_lop-hoc.sql#L40-L120) & [`20261126000110_rls.sql`](../../supabase/migrations/20261126000110_rls.sql#L58-L85) (`INV-05`, `SUSPECTED RISK`): `authenticated` còn quyền `DELETE` (qua policy `FOR ALL`) trên `classes` và `students`, trong khi FK đặt `ON DELETE CASCADE` xuống `turn_results` và `consents` → giảng viên xóa lớp/học viên có thể xóa dây chuyền hồ sơ đào tạo Thông tư 19 và dữ liệu nghiên cứu.

2. **Đ4 (`BE-P1-01`, `BE-P1-02`, `INV-08`, `INV-09`):**
   - [`web/app/js/screens/goi6/station-remote.js`](../../web/app/js/screens/goi6/station-remote.js#L517-L600) (`INV-08`, `SUSPECTED RISK`): `flushQueue` dừng toàn bộ vòng lặp khi gặp bất kỳ mã lỗi nào khác `200`/`201`; chỉ 1 mục lỗi vĩnh viễn (`400`/`404`/`409 result_id_conflict`/`413`/`422`) sẽ chặn vĩnh viễn mọi lượt hợp lệ đứng sau (head-of-line blocking). Các mục thuộc buổi đã đóng (`401` / hết hạn buổi) hoặc lỗi do ambiguous commit (`INV-09`) hiện chưa có quy trình đối soát.
   - [`web/app/js/screens/goi6/station-api.js`](../../web/app/js/screens/goi6/station-api.js#L1304-L1345) (`BE-P1-02`): nút `"Không phải tôi"` ở C5/C5t chỉ cập nhật được học viên khi `!prevRecord.synced`; nếu lượt đã gửi thành công lên server thì chưa có RPC/endpoint đổi `student_id` phía máy chủ.

3. **Đ5 (`BE-P1-03B`, `BE-P1-03C`):**
   - [`supabase/functions/station/handlers.ts`](../../supabase/functions/station/handlers.ts#L390-L442) (`BE-P1-03B`): `handleRoster` thực hiện 4 request REST + 1 vòng `Promise.all` gọi `has_research_consent` cho **từng học viên** (N+1 HTTP calls).
   - [`supabase/config.jsonc`](../../supabase/config.jsonc#L20) & [`web/instructor/js/api-supabase.js`](../../web/instructor/js/api-supabase.js#L1401-L1481) (`BE-P1-03C`): PostgREST mặc định `max_rows = 1000`, trong khi `exportPracticeCsv` và `exportResearchCsv` chỉ gọi 1 lần `.rpc(...)` không phân trang, dẫn tới cắt dữ liệu âm thầm khi tập xuất > 1000 dòng.

---

## 3. Scope (Phạm vi dự kiến khi được kích hoạt)

- **Đ3 (`20261126000600_toan-ven-va-hieu-nang.sql` + RCA + `api-supabase.js` + `handlers.ts`):**
  - Tài liệu RCA (`docs/reports/rca-inv-02-to-05.md` theo `docs/templates/BUG_INVESTIGATION.md`) tái hiện từng giả thuyết `INV-02`..`INV-05` trước khi vá.
  - Migration mới `20261126000600_...`: `create_class_atomic`, `open_station_atomic`, gia cố `record_station_result` (`merged_into IS NULL`), gia cố 2 trigger `under18`, và chính sách chống xóa `INV-05` theo quyết định Owner.
  - Cập nhật `web/instructor/js/api-supabase.js` (`createClass` gọi `create_class_atomic`) và `supabase/functions/station/handlers.ts` (`handleOpen` gọi `open_station_atomic`).
- **Đ4 (`station-remote.js` + `station-api.js` + mở rộng theo quyết định Owner):**
  - Phần kỹ thuật: tách lỗi 4xx vĩnh viễn sang `station_quarantined_queue_v1` trong `station-remote.js`, thêm `getQuarantinedQueue()`, trả `quarantinedCount` ở `flushQueue`, cập nhật `precache.mjs`.
  - Phần mở rộng (chỉ làm nếu Owner chốt thuộc Pre-Pilot): cơ chế đối soát buổi đóng / quarantine và RPC đổi học viên sau đồng bộ (`BE-P1-02`).
- **Đ5 (`20261126000600_...` hoặc `20261126000700_...` + `handlers.ts` + `api-supabase.js`):**
  - Thêm RPC `station_roster_view` và chuyển `handleRoster` sang 1 RPC duy nhất.
  - Phân trang `.range(offset, offset + pageSize - 1)` (`pageSize = 1000`) trong `exportPracticeCsv` và `exportResearchCsv` (kèm fallback cho mock không có `.range()`).
- **Tests:** `supabase/tests/01_lop-hoc.test.sql`, `02_rpc-giang-vien.test.sql`, `station_transaction_checks.py`, `web/app/test/be-station-handlers.test.mjs`, `be-station-remote.test.mjs`, `be-station-function.test.mjs`, `web/instructor/test/be-api-supabase.test.mjs`.

---

## 4. Non-goals (Ngoài phạm vi)

- **Tuyệt đối không thực hiện trước khi P0 (`000300`–`000500`) PASS đủ Mức 3 Docker và có Owner Approval.**
- **Không tự chốt `POL-01`** (chính sách giữ/xóa `withdraw_consent`, tái đồng ý hồi tố, tombstone UUID) và không tự quyết mốc `BE-P1-01`/`BE-P1-02` là Pre-Pilot hay Đ2.
- **Không sửa `web/vision/*`**, không dùng `kill_test_1/clips*`, không thêm màn/nội dung `(Đ2)` (`D2-01`, `POST-01`), không đổi tên `first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`, `station_pending_queue_v1`.
- **Không triển khai Cloud/Staging (`OPS-01`..`OPS-04`)** trong phạm vi Đ3–Đ5.

---

## 5. Expected behavior (Hành vi kỳ vọng)

### 5.1 Đ3 — Data Integrity & Atomic Class Creation
1. **`create_class_atomic(...)` (`BE-P1-03A`):**
   - `SECURITY DEFINER SET search_path = public, pg_temp`, mọi bảng/hàm schema-qualified; cấp `EXECUTE` cho `authenticated, service_role` (`REVOKE ALL FROM PUBLIC, anon`).
   - Kiểm tra `auth.uid()` thuộc `public.instructors` (`42501 not_owner` nếu không).
   - Trong 1 giao dịch duy nhất: chèn `public.classes` (`status = 'open'`), chèn `public.students` (nếu `p_under18 = true` thì **bắt buộc `display_name = NULL`**, từ chối/bỏ qua mọi tên gửi kèm), chèn `public.class_sessions` (`status = 'chua-bat-dau'`, mọi cột thời gian/QR đều `NULL`). Lỗi ở bất kỳ bước nào sẽ rollback toàn bộ lớp.
2. **`open_station_atomic(p_qr_token_hash, p_station_number, p_token_hash)` (`INV-02`):**
   - `SECURITY INVOKER SET search_path = public, pg_temp`, chỉ cấp `EXECUTE` cho `service_role`.
   - Khóa `public.class_sessions FOR SHARE` theo `qr_token_hash` (xung đột trực tiếp với `end_class_session FOR UPDATE`), kiểm tra tồn tại & `status = 'dang-dien-ra'` (`qr_invalid` → `404`), `qr_expires_at > pg_catalog.now()` (`qr_expired` → `410`), `p_station_number BETWEEN 1 AND c.station_count` (`invalid_station_number` → `400`), chèn `public.stations` (lỗi `23505` → `station_taken` → `409`).
3. **Gia cố `record_station_result` (`INV-03`):**
   - Giữ nguyên chữ ký 9 tham số từ `000500` và lặp lại `REVOKE`/`GRANT` chỉ cho `service_role`.
   - Ở bước khóa `public.students s FOR SHARE`, bổ sung điều kiện `AND s.merged_into IS NULL` → lượt ghi trễ vào `p_temp_id` đã ghép bị từ chối với `student_not_found` (`404`), tránh rơi mất khỏi `live_session_view` và báo cáo xuất.
4. **Gia cố 2 trigger `under18` (`INV-04`):**
   - `enforce_under18_student_no_name`: đọc & khóa `SELECT c.under18 FROM public.classes c WHERE c.id = NEW.class_id FOR SHARE` trước khi kiểm tra `NEW.display_name IS NOT NULL`.
   - `enforce_under18_class_no_names`: thực hiện `PERFORM 1 FROM public.students s WHERE s.class_id = NEW.id AND s.display_name IS NOT NULL FOR SHARE` (giữ đúng chiều khóa `classes → students`) trước khi cho phép đổi `under18 = true`.
5. **Kiểm soát `ON DELETE CASCADE` (`INV-05`):**
   - Tùy chọn khuyến nghị trình Owner: thu hồi `DELETE` trực tiếp trên `public.classes`, `public.students`, `public.class_sessions` khỏi `authenticated` (thay policy `FOR ALL` thành `SELECT`/`INSERT`/`UPDATE` phù hợp, và cung cấp RPC đóng/lưu trữ lớp `classes.status = 'done'` hoặc chỉ cho xóa học viên khi chưa có `turn_results`).

### 5.2 Đ4 — Offline Queue Resilience (`BE-P1-01`, `BE-P1-02`, `INV-08`, `INV-09`)
1. **Phần kỹ thuật (`station-remote.js` — chống head-of-line blocking):**
   - Trong `flushQueue`, phân loại 2 nhóm lỗi:
     - *Lỗi tạm thời / cần giữ nguyên thứ tự:* `isNetworkError`, HTTP `0`, `>= 500`, `401`, `429`, hoặc `409 session_mismatch` → dừng vòng lặp FIFO như hiện tại để thử lại sau.
     - *Lỗi vĩnh viễn theo từng mục:* `400`, `404`, `409` khác `session_mismatch` (như `result_id_conflict`), `413`, `422` → chuyển mục sang mảng lưu bền `station_quarantined_queue_v1` (gắn `quarantinedAt`, `lastStatus`, `lastError`), xóa khỏi `station_pending_queue_v1`, và **tiếp tục gửi các mục hợp lệ đứng sau**.
   - Xuất `getQuarantinedQueue()` và trả thêm `quarantinedCount` trong kết quả `flushQueue`.
2. **Phần phụ thuộc Quyết định Owner (`BE-P1-01`, `BE-P1-02`, `INV-09`):**
   - Chờ Owner chốt: (a) đưa vào Pre-Pilot hay hoãn sang Đ2; (b) giảng viên xử lý mục quarantined / mục thuộc buổi đã đóng trên UI thế nào; (c) có cần RPC `reassign_synced_station_result` cho nút `"Không phải tôi"` sau khi đã đồng bộ hay chỉ giữ ở tầng chưa đồng bộ.

### 5.3 Đ5 — Hiệu năng Roster & Phân trang Xuất CSV (`BE-P1-03B`, `BE-P1-03C`)
1. **`station_roster_view(p_session_id uuid, p_station_id uuid)` (`BE-P1-03B`):**
   - `SECURITY INVOKER SET search_path = public, pg_temp`, chỉ `service_role`.
   - Một câu lệnh SQL duy nhất (cập nhật `stations.last_seen_at` cho trạm gọi + truy vấn `students WHERE merged_into IS NULL`, `done` từ `turn_results`, `consent` theo `classes.under18` và `consents`, `busyAtStation` từ các trạm khác online trong 30 giây), trả `{ students: [...] }` khớp 100% hợp đồng `GET /station/roster` (`API_CONTRACTS.md:20`, `handlers.ts:433-440`: `{ id, code, displayName, done, consent, busyAtStation }`, `displayName = null` khi `under18`).
   - `handleRoster` gọi duy nhất `db.rpc("station_roster_view", ...)` thay cho 4 request + vòng N+1.
2. **Phân trang CSV (`BE-P1-03C`):**
   - `exportPracticeCsv` và `exportResearchCsv` (`api-supabase.js:1401-1481`) lặp gọi `client.rpc(...).range(offset, offset + 999)` tăng `offset += 1000` cho tới khi trang trả `< 1000` dòng (cũng áp dụng phân trang cho danh sách `classes` khi `exportResearchCsv(null)`). Nếu `rpc(...)` trả Promise trực tiếp không có `.range()` (mock cũ), fallback an toàn sang đọc trực tiếp kết quả 1 lần.

---

## 6. Acceptance criteria (Tiêu chí nghiệm thu)

- [ ] **AC-P1-01 (Cổng tiên quyết & RCA):** P0 (`000300`–`000500`) đã đạt `Local Verified` trên Docker; mọi mục `INV-02`..`INV-05` có báo cáo tái hiện lỗi (RED) trước khi sửa.
- [ ] **AC-P1-02 (Đ3 Toàn vẹn):** `create_class_atomic` rollback 100% nếu lỗi giữa chừng và ép `display_name = NULL` cho `under18`; `open_station_atomic` chặn mở trạm khi `end_class_session` đóng buổi đồng thời (`station_transaction_checks.py` xác nhận qua `pg_blocking_pids`); `record_station_result` từ chối `merged_into IS NOT NULL`; trigger `under18` chặn race `classes.under18` vs `students`; `INV-05` tuân đúng quyết định bảo toàn hồ sơ của Owner.
- [ ] **AC-P1-03 (Đ4 Hàng đợi):** Mục lỗi 4xx vĩnh viễn được tách sang `station_quarantined_queue_v1` và không chặn mục hợp lệ đứng sau; lỗi 5xx/mạng/`session_mismatch` vẫn dừng FIFO; `web/app/precache.json` khớp `precache.mjs`; các hạng mục `BE-P1-01`/`BE-P1-02` thực hiện đúng phạm vi Owner đã chốt.
- [ ] **AC-P1-04 (Đ5 Hiệu năng & Quy mô):** `GET /station/roster` chỉ gọi 1 RPC `station_roster_view` (0 N+1); `exportPracticeCsv` và `exportResearchCsv` xuất đủ > 1000 dòng (ví dụ 1250 dòng qua 2 trang) không bị cắt ở ngưỡng `max_rows = 1000`.
- [ ] **AC-P1-05 (Kiểm chứng & Đồng bộ):** Toàn bộ test Node, pgTAP, Edge live, Concurrency Python chạy thật đạt `PASS` (`0` test bắt buộc `SKIPPED`/`NOT RUN`), qua Independent Code Review và cập nhật Doc Maintenance Matrix.

---

## 7. Constraints (Ràng buộc)

- Giữ nguyên định danh lưu trữ cục bộ (`first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`, `station_pending_queue_v1`), khóa mới `station_quarantined_queue_v1` phải ghi rõ trong `ADR-0006` và `DATA_FLOW.md`.
- Mọi hàm mới tuân thủ `SECURITY.md` §1.4 (`SET search_path = public, pg_temp`, schema qualification đầy đủ, `REVOKE ALL FROM PUBLIC`).
- Không sửa `web/vision/*`, không đụng `kill_test_1/clips*`, không tự ý chỉnh `withdraw_consent` (`POL-01`), không commit thẳng lên `main`.

---

## 8. Verification strategy (Chiến lược kiểm chứng)

1. **RCA & Test-First (RED → GREEN):** Viết test tái hiện lỗi `INV-02`..`INV-05` (trên Postgres 2 kết nối và pgTAP), test head-of-line blocking (Node), test N+1 roster (Node mock đếm số RPC = 1), và test phân trang CSV 1250 dòng (Node mock hỗ trợ `.range()` + kiểm tra thực tế trên PostgREST `max_rows = 1000`).
2. **Bộ lệnh bắt buộc khi triển khai (`TESTING.md`):**
   - Root: `node web/app/tools/precache.mjs`
   - `web/`: `npm test`, `npm run test:app`, `npm run test:instructor`
   - Root (Docker chạy): `npx supabase@3.4.0 test db`, Edge `be-station-function.test.mjs` live (`SUPABASE_LOCAL_URL`), `python supabase/tests/station_transaction_checks.py --all` (mở rộng ca `INV-02`..`INV-04`).

---

## 9. Required owner decisions (Quyết định cần Owner phê duyệt trước khi mở Đ3/Đ4/Đ5)

- [ ] **Quyết định 1 — Phê duyệt kích hoạt sau P0:** Xác nhận chỉ mở Đ3–Đ5 sau khi P0 đạt Mức 3 Docker `PASS` và cho phép tạo migration mới (`000600` / `000700`).
- [ ] **Quyết định 2 — Chính sách xóa hồ sơ `INV-05` (`ON DELETE CASCADE`):** Chọn **(A — Khuyến nghị)** thu hồi quyền `DELETE` trực tiếp trên `classes`, `students`, `class_sessions` khỏi `authenticated` (thay bằng đóng/lưu trữ lớp `status = 'done'`) để bảo vệ hồ sơ Thông tư 19 & dữ liệu nghiên cứu, hoặc **(B)** giữ quyền xóa lớp nháp khi chưa có bản ghi `turn_results`.
- [ ] **Quyết định 3 — Mốc phạm vi `BE-P1-01` & `BE-P1-02` (Pre-Pilot vs Đ2):** Chốt phần quarantine (`station_quarantined_queue_v1`) làm ngay ở Đ4 trước Pilot hay dời sang Đ2; chốt có cần UI đối soát buổi đóng và RPC đổi danh tính học viên sau đồng bộ (`BE-P1-02`) trước Pilot hay không.
- [ ] **Quyết định 4 — Đồng bộ `OPEN` station number theo `classes.station_count`:** Xác nhận cho phép `open_station_atomic` kiểm tra `1..classes.station_count` thay cho hằng `1..6` hiện tại của `handlers.ts:322`.

---

# Phần II — Kế hoạch Triển khai (`IMPLEMENTATION_PLAN` — Bước 4 `Plan`)

## 1. Phạm vi file & Quyền sở hữu dự kiến

| Đợt | Thao tác | Đường dẫn file | Mục đích |
|---|---|---|---|
| **Đ3 (RCA)** | Tạo mới | `docs/reports/rca-inv-02-to-05.md` | Báo cáo điều tra & tái hiện `INV-02`..`INV-05` trước khi vá |
| **Đ3 + Đ5 (SQL)** | Tạo mới | `supabase/migrations/20261126000600_toan-ven-va-hieu-nang.sql` *(có thể tách `000600` Đ3 & `000700` Đ5 nếu Owner muốn)* | `create_class_atomic`, `open_station_atomic`, `record_station_result` (`merged_into IS NULL`), gia cố trigger `under18`, xử lý `INV-05`, `station_roster_view` |
| **Đ3 + Đ5 (Edge)** | Chỉnh sửa | `supabase/functions/station/handlers.ts` | `handleOpen` → `open_station_atomic`; `handleRoster` → `station_roster_view` |
| **Đ3 + Đ5 (Web GV)** | Chỉnh sửa | `web/instructor/js/api-supabase.js` | `createClass` → `create_class_atomic`; `exportPracticeCsv` / `exportResearchCsv` phân trang `.range()` |
| **Đ4 (PWA)** | Chỉnh sửa | `web/app/js/screens/goi6/station-remote.js`, `web/app/precache.json` *(+ `station-api.js` nếu chốt UI/BE-P1-02)* | Tách lỗi 4xx vĩnh viễn sang `station_quarantined_queue_v1`, `getQuarantinedQueue()`, `precache.mjs` |
| **Tests** | Chỉnh sửa | `supabase/tests/01_lop-hoc.test.sql`, `02_rpc-giang-vien.test.sql`, `station_transaction_checks.py`, `web/app/test/be-station-handlers.test.mjs`, `be-station-remote.test.mjs`, `be-station-function.test.mjs`, `web/instructor/test/be-api-supabase.test.mjs` | Kiểm thử TDD cho từng đợt Đ3, Đ4, Đ5 |
| **Cấm sửa** | — | `web/vision/*`, `kill_test_1/clips*`, `000100`–`000500`, `withdraw_consent` (`POL-01`) | Bảo toàn nền đã khóa & vùng cấm |

## 2. Thứ tự triển khai (TDD từng đợt, chỉ sau Gate 0)

1. - [ ] **Cổng 0:** Xác nhận P0 (`000300`–`000500`) đạt `Local Verified` trên Docker và nhận đủ 4 quyết định Owner ở Phần I mục 9.
2. - [ ] **Bước Đ3.1 (RCA + Test-First):** Tái hiện `INV-02`..`INV-05` trong `station_transaction_checks.py` / pgTAP và test `create_class_atomic` (`be-api-supabase.test.mjs`) → xác nhận `FAIL`; lập `docs/reports/rca-inv-02-to-05.md`.
3. - [ ] **Bước Đ3.2 (Triển khai & Xác minh Đ3):** Áp dụng migration Đ3 (`create_class_atomic`, `open_station_atomic`, gia cố `record_station_result` & trigger `under18`, `INV-05`), cập nhật `handlers.ts` (`handleOpen`) & `api-supabase.js` (`createClass`) → toàn bộ test Đ3 `PASS`.
4. - [ ] **Bước Đ4.1 (Test-First & Triển khai Đ4):** Thêm test quarantine 4xx (`be-station-remote.test.mjs`) → `FAIL` → cập nhật `station-remote.js` (+ phần mở rộng nếu Owner duyệt) → chạy `node web/app/tools/precache.mjs` → `PASS`.
5. - [ ] **Bước Đ5.1 (Test-First & Triển khai Đ5):** Thêm test 1 RPC roster (`be-station-handlers.test.mjs`) và CSV > 1000 dòng (`be-api-supabase.test.mjs`) → `FAIL` → thêm `station_roster_view`, cập nhật `handleRoster` và phân trang `.range()` ở `api-supabase.js` → `PASS`.
6. - [ ] **Bước Hoàn tất:** Chạy toàn bộ bộ test (Mức 1–3, `0` test bắt buộc `SKIPPED`), Independent Code Review, cập nhật Doc Maintenance Matrix và trình Owner Acceptance.

## 3. Lưu ý Khóa, Tương thích Lockstep & Rollback

- **Thứ tự khóa bổ sung:** Mở rộng DAG chuẩn từ P0 thành `classes → class_sessions → students → stations` (đảm bảo `enforce_under18_class_no_names` khóa `classes → students` không tạo chu trình với `record_station_result` hay `submit_consent`; `open_station_atomic` khóa `class_sessions FOR SHARE` trước khi `INSERT stations`, cùng chiều với `end_class_session`).
- **Tương thích Lockstep:** Đ3 (`create_class_atomic` + `open_station_atomic`) và Đ5 (`station_roster_view`) yêu cầu deploy migration + Edge Function + `api-supabase.js` trong cùng cửa sổ phát hành.
- **Rollback:** Trên local chỉ sửa file migration mới chưa phát hành (không sửa ngược `000100`–`000500`); trên môi trường chia sẻ dùng forward compensating migration.

## 4. Checklist Doc Maintenance Matrix (`AGENT_WORKFLOW.md` mục 7)

- [ ] `docs/CURRENT_STATE.md`
- [ ] `docs/architecture/DATABASE_SCHEMA.md`
- [ ] `docs/architecture/API_CONTRACTS.md`
- [ ] `docs/architecture/BACKEND_ARCHITECTURE.md`
- [ ] `docs/architecture/DATA_FLOW.md`
- [ ] `docs/adr/` (`ADR-0006` cho `station_quarantined_queue_v1` và ADR mới nếu đổi `INV-05`)
- [ ] `docs/engineering/SECURITY.md`
- [ ] `docs/engineering/TESTING.md`
- [ ] `docs/BACKLOG.md`

## 5. Cổng phê duyệt Owner (Bước 5)

- **Trạng thái duyệt:** `PENDING` *(chờ hoàn tất Mức 3 Docker cho P0 và Owner chốt 4 quyết định ở Phần I mục 9)*.
- **Ghi chú / Điều chỉnh từ Owner:** *(chờ cập nhật)*
