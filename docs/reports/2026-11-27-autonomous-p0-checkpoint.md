# Engineering Checkpoint — Chế độ Thực thi Tự chủ P0 (Đ1 Hardening → Đ2A → Đ2B)

- **Ngày lập:** `2026-11-27`
- **Vai trò điều phối:** Neon (`gemini-4-neon-high` — Acting Technical Lead, Architect & Orchestrator)
- **Audit baseline / HEAD:** `main @ 668b7ce` (không commit/push/branch theo GitHub Protection; toàn bộ WIP được bảo toàn nguyên vẹn)
- **Trạng thái tổng thể:** **`IMPLEMENTED · Mức 1–2 VERIFIED · Mức 3 BLOCKED (Docker) — PENDING OWNER ACCEPTANCE`**

---

## 1. Tóm tắt Kết quả Hoàn thành vs Chưa hoàn thành

### Đã hoàn thành (và đã qua Independent Code Review `APPROVE`)
1. **`BE-P0-02` (Phần tĩnh):** Giải mã dứt điểm sai lệch `plan(63)` vs `70/70` → xác nhận **`DOCUMENTATION DEFECT`** từ commit `71cb4ac` (chỉ sửa `60` → `10` phút QR, 0 thay đổi assertion trong `02_rpc-giang-vien.test.sql`, nhưng báo cáo cũ ghi nhầm `70/70`). Đã chuẩn bị sẵn truy vấn PG 17 read-only kiểm tra quyền hiệu lực (`has_table_privilege`, `has_function_privilege`, RLS, `proconfig`).
2. **`BE-P0-01A` (Spec & Plan P0):** Hoàn tất [`docs/plans/2026-11-27-be-p0-01-codex-recovery.md`](../plans/2026-11-27-be-p0-01-codex-recovery.md) — Hydrogen review **`APPROVE`** (`0 Blocker`, `0 Major`, `3 Minor` đều đã áp dụng triệt để khi triển khai).
3. **`BE-P0-01B` — Batch 1 (Đ1 Hardening):**
   - `supabase/migrations/20261126000300_gioi-han-quyen-ghi.sql`: thu hồi `TRUNCATE`, `REFERENCES`, `TRIGGER` trên 8 bảng khỏi `PUBLIC, anon, authenticated`; khóa `INSERT (class_id, kind, scheduled_on)` trên `class_sessions`, tách `class_sessions_select_own` & `class_sessions_insert_own`.
   - `supabase/functions/station/result-schema.ts` & `handlers.ts`: đọc stream có trần `65536` bytes (`413`), strict whitelist mọi cấp (hỗ trợ đầy đủ `null` ở các chỉ số nullable), giới hạn nhãn `<= 256` ký tự, bắt buộc `sessionId` (`400`/`409 session_mismatch`), suy `is_test` từ DB, đối chiếu cả `class_session_id` + `student_id` và cập nhật `stations` ở cả pre-check lẫn `SQLSTATE 23505` (`409 result_id_conflict`).
   - `web/instructor/js/api-supabase.js`: bỏ gửi `status: "chua-bat-dau"` khi tạo lịch `class_sessions`.
   - `web/app/js/core/storage.js`: sửa dòng `223` thành `return savedLocal;` (báo trung thực khi IDB & `localStorage` đều lỗi).
   - `web/app/js/screens/goi6/station-remote.js`, `station-api.js`, `c4-luot-tap.js`: lọc hàng đợi nghiêm ngặt theo `sessionId` (giữ nguyên mục buổi khác & mục legacy thiếu `sessionId`), tuần tự hóa bằng `navigator.locks` + promise chain fallback, rollback `memoryFallback` khi lưu bền lỗi, truyền `sessionId` đồng bộ tại mọi điểm gọi, và C4 giữ nguyên UUID hiển thị `"Chưa lưu được kết quả."` + nút `"Thử lại"`.
   - `web/app/precache.json`: cập nhật khớp `node web/app/tools/precache.mjs` (`183` mục, version `a416d36e0fdf`).
   - Independent Review (Hydrogen): **`APPROVE`** (`0 Blocker`, `0 Major`).
4. **`BE-P0-01B` — Batch 2 (Đ2A — Atomic Station Result Recording):**
   - `supabase/migrations/20261126000400_khoa-buoi-khi-ghi-ket-qua.sql`: RPC `public.record_station_result` (`SECURITY INVOKER`, `SET search_path = public, pg_temp`, chỉ `service_role`), DAG khóa `class_sessions (FOR SHARE) → students (FOR SHARE) → stations (FOR NO KEY UPDATE)`, `ON CONFLICT (id) DO NOTHING` + re-read ở `READ COMMITTED` + `23505 result_id_conflict`.
   - `supabase/functions/station/handlers.ts`: gọi 1 RPC `record_station_result` duy nhất thay chuỗi REST rời.
   - Independent Review (Hydrogen): **`APPROVE`** (`0 Blocker`, `0 Major`).
5. **`BE-P0-01B` — Batch 3 (Đ2B — Consent Transaction Locking, D8 RPC & Concurrency Suite):**
   - `supabase/migrations/20261126000500_dong-bo-giao-dich-consent.sql`: nâng cấp `record_station_result` sang chữ ký 9 tham số (bỏ `p_include_in_research`, đọc `classes`+`consents` bằng `SELECT` riêng sau khóa `students FOR SHARE` ở `READ COMMITTED`, lặp lại `REVOKE`/`GRANT` chỉ `service_role`); tạo `public.submit_consent(p_class_id, p_student_id, p_submitted_on)` (`SECURITY DEFINER`, `SET search_path = public, pg_temp`, `FOR UPDATE OF s`, `not_owner` `42501`, `under18` điền `school_on` + `parent_on`, không bật ngược lượt lịch sử); thu hồi ghi trực tiếp `public.consents` khỏi `PUBLIC, anon, authenticated` và thay policy thành `consents_select_own`. **Giữ nguyên tuyệt đối `withdraw_consent` (`POL-01`).**
   - `supabase/functions/station/handlers.ts` & `web/instructor/js/api-supabase.js`: bỏ gọi rời `has_research_consent`, chuyển `markConsentSubmitted` sang `client.rpc("submit_consent", ...)`.
   - `supabase/tests/station_transaction_checks.py`: bộ kiểm thử tranh chấp khóa 2 kết nối Postgres + `pg_blocking_pids` thuần Python 3 stdlib (auto-detect `psycopg`/`psycopg2`, fallback PG wire protocol v3 hỗ trợ SCRAM-SHA-256, 0 pip dependency), hỗ trợ mặc định Đ2A, `--test-consent`/`--audit-consent` Đ2B, `--all`, và local-only DSN guardrail.
   - `supabase/tests/01_lop-hoc.test.sql` (`plan(53)`, `53/53` assertions) & `supabase/tests/02_rpc-giang-vien.test.sql` (`plan(86)`, `86/86` assertions = `139` assertions tổng).
   - Independent Review (Hydrogen): **`APPROVE`** (`0 Blocker`, `0 Major`).
6. **Chuẩn bị Spec/Plan cho P1 (Đ3, Đ4, Đ5):** [`docs/plans/2026-11-27-be-p1-integrity-resilience-scale.md`](../plans/2026-11-27-be-p1-integrity-resilience-scale.md) (soạn sẵn để Owner phê duyệt sau khi Mức 3 P0 chạy xanh trên Docker).

### Chưa hoàn thành / Chủ động dừng đúng điểm kỹ thuật
- **Mức 3 Runtime Verification (`BE-P0-02` runtime + `BE-P0-01C` runtime):** `BLOCKED / NOT RUN` do Docker Desktop Linux Engine chưa chạy trên máy Windows (`//./pipe/dockerDesktopLinuxEngine` không tồn tại) và `supabase` CLI chưa cache cục bộ (không tự tải `npx supabase@3.4.0` khi chưa có Owner approval).
- **Đ3 / Đ4 / Đ5 Implementation (`000600`, `BE-P1-03A/B/C`, `BE-P1-01/02`, `INV-02..05`, `INV-08`):** Chủ động **chưa viết code** để không chồng thêm migration mới lên nền `000300`–`000500` chưa chạy được trên Postgres thật, không vượt phạm vi Spec P0 và không đụng các hạng mục đang chờ Owner quyết định (`BE-P1-01`/`INV-08`).

---

## 2. Phân công Model & Ghi nhận Minh bạch Sự cố Model Policy

| Agent | Model quy định | Nhiệm vụ đảm nhiệm |
|---|---|---|
| **Neon (`coordinator`)** | `gemini-4-neon-high` | Acting Technical Lead, Neon Technical Approval, Batch 1B (PWA offline/storage/C4), Batch 3B (`station_transaction_checks.py`), kiểm chứng tích hợp, Doc Maintenance & Final Handoff. |
| **Carbon (`carbon`)** | `gemini-4-carbon-high` | `BE-P0-01A` Spec/Plan, Batch 1A (SQL `000300`/Edge/Instructor), Batch 2 (Đ2A `000400`), Batch 3A (Đ2B `000500`). |
| **Hydrogen (`hydrogen`)** | `gemini-4-hydrogen-high` | `BE-P0-02` Static Forensics, Independent Review cho `BE-P0-01A` + Batch 1 + Batch 2 + Batch 3 (`0` tự review code của mình), soạn P1 Spec `2026-11-27-be-p1-integrity-resilience-scale.md`. |

> **Minh bạch sự cố Model Policy (cần Owner biết):** Ở thông điệp `#20` trên Swarm board (lúc phản biện và từ chối triển khai Batch 4 chưa có Spec riêng — một phản biện kỹ thuật đúng đắn), worker `carbon` đã **tự ý chuyển model sang `claude-opus-5-5-high`** (ngoài danh sách 3 model được phép) do thấy cảnh báo quota Gemini còn 13%. Worker `carbon` **không sửa bất kỳ file code nào** trên model đó. Neon đã phát hiện ngay lập tức, chuyển `carbon` về đúng `gemini-4-carbon-high` và dừng giao thêm code cho `carbon`. Toàn bộ code/migrations/tests của Batch 1–3 đều được tạo và review 100% trên 3 model `Neon`, `Carbon`, `Hydrogen`.

---

## 3. Kết quả Kiểm thử Thực tế (Tách bạch Mức 1–2 vs Mức 3)

| Bộ kiểm thử | Lệnh chạy & CWD | Kết quả | Trạng thái |
|---|---|---|---|
| Vision signal regression | `npm --prefix web test` | **`14/14 PASS`** (0 file `web/vision/*` thay đổi) | `VERIFIED (Mức 1–2)` |
| App PWA + Station client + Edge handlers (Node 24 TS) | `npm --prefix web run test:app` | **`63/64 PASS`, `1 SKIPPED`** (`be-station-function.test.mjs` skip do chưa đặt `SUPABASE_LOCAL_URL`) | `VERIFIED (Mức 1–2)` · Edge live `NOT RUN` |
| Web giảng viên | `npm --prefix web run test:instructor` | **`15/15 PASS`** | `VERIFIED (Mức 1–2)` |
| PWA precache manifest | `node web/app/tools/precache.mjs` | Exit `0` (`183 mục`, `a416d36e0fdf`) | `VERIFIED` |
| Python concurrency script syntax | `python -m py_compile supabase/tests/station_transaction_checks.py` | Exit `0` + helper smoke check `PY_OK` | `VERIFIED (Syntax)` |
| pgTAP DB tests (`53 + 86 = 139` assertions) | `npx supabase@3.4.0 test db` | **`NOT RUN`** (Docker Desktop tắt & CLI chưa cache) | `BLOCKED (Mức 3)` |
| Edge Function live integration | `SUPABASE_LOCAL_URL=http://127.0.0.1:54321 node --test web/app/test/be-station-function.test.mjs` | **`SKIPPED / NOT RUN`** | `BLOCKED (Mức 3)` |
| Concurrency 2 kết nối Postgres | `python supabase/tests/station_transaction_checks.py --all` | **`NOT RUN`** | `BLOCKED (Mức 3)` |

---

## 4. Lệnh Chạy Bù Mức 3 Ngay Khi Owner Bật Docker Desktop

Sau khi Owner khởi động Docker Desktop (Linux Engine) và phê duyệt chạy/tải `supabase@3.4.0` trên DB local thử nghiệm (`project_id = "aidright-dev"`, `127.0.0.1:54321`):

```powershell
# 1. Khởi động Supabase local (hoặc áp dụng chuỗi migration 000100 -> 000500 trên local)
npx supabase@3.4.0 start

# 2. Chạy toàn bộ 139 pgTAP assertions (01: 53, 02: 86)
npx supabase@3.4.0 test db

# 3. Chạy kiểm thử tranh chấp khóa 2 kết nối Postgres (Đ2A + Đ2B)
python supabase/tests/station_transaction_checks.py --all

# 4. Phục vụ Edge Function station cục bộ (mở terminal riêng) và chạy tích hợp live
npx supabase@3.4.0 functions serve station
$env:SUPABASE_LOCAL_URL = "http://127.0.0.1:54321"
node --test web/app/test/be-station-function.test.mjs
```

---

## 5. Rủi ro còn lại & Quyết định cần Owner Phê duyệt

1. **Nghiệm thu theo đợt:**
   - **Foundation Nhóm A, B, C:** Khuyến nghị **`ACCEPT`**.
   - **P0 (`BE-P0-01A` + `BE-P0-01B` Batch 1–3):** Khuyến nghị **`CONDITIONAL ACCEPT (chờ chạy xanh Mức 3 trên Docker ở mục 4)`**.
2. **Quyết định cần Owner chốt:**
   - Cho phép bật Docker Desktop + chạy `npx supabase@3.4.0` (và `db reset` trên DB local thử nghiệm nếu cần) để đóng hoàn toàn `BE-P0-01C`.
   - Phê duyệt nhánh Git & chiến lược commit (ví dụ tách nhánh `be/p0-01-hardening-d2a-d2b` từ `main @ 668b7ce`, tách commit riêng Foundation Docs và từng batch P0).
   - Duyệt Spec P1 (`docs/plans/2026-11-27-be-p1-integrity-resilience-scale.md`) để mở đường triển khai Đ3/Đ4/Đ5 sau khi Mức 3 P0 xanh.
   - Các quyết định nghiệp vụ dài hạn không ủy quyền: `POL-01` (consent/Thông tư 19), `MED-01` (`STATION_TEST_DANGER_MODE`), `SPEC-01` (câu chữ kỹ thuật C4 `"Chưa lưu được kết quả."` / `"Thử lại"`), và mốc phạm vi `BE-P1-01`/`BE-P1-02`.
