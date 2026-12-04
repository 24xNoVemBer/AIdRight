# AIdRight — Antigravity → Codex Cloud Handoff (`CODEX_CLOUD_HANDOFF.md`)

- **Ngày lập:** `2026-11-27`
- **Handoff Lead:** Neon (`gemini-4-neon-high`)
- **Latest Checkpoint:** [`docs/reports/2026-11-27-autonomous-p0-checkpoint.md`](./2026-11-27-autonomous-p0-checkpoint.md)
- **Trạng thái tổng thể:** **Agentic Engineering Foundation (Groups A/B/C) DONE · Backend P0 (`BE-P0-01B`: Đ1 Hardening → Đ2A → Đ2B) IMPLEMENTED & Mức 1–2 VERIFIED · Mức 3 DB/Docker Runtime BLOCKED tại máy local Windows → chuyển sang Codex Cloud để hoàn tất Mức 3 (`BE-P0-01C`).**

> **CẢNH BÁO QUAN TRỌNG CHO CODEX CLOUD (ĐỌC TRƯỚC KHI CODE):**
> Toàn bộ 3 đợt gia cố P0 (**Đ1 Hardening `000300`**, **Đ2A `000400`**, **Đ2B `000500`** và script **`station_transaction_checks.py`**) **ĐÃ ĐƯỢC TÁI TRIỂN KHAI SẠCH THEO TDD NGAY TRONG NHÁNH BÀN GIAO NÀY** và đã qua Independent Code Review (`APPROVE`, `0 Blocker`, `0 Major`).
> - Các báo cáo trong [`docs/reports/codex-cloud/`](./codex-cloud/) chỉ là **tài liệu tham chiếu lịch sử** từ phiên Codex Cloud cũ (chưa từng được merge lên `main`).
> - **TUYỆT ĐỐI KHÔNG tái áp dụng hay ghi đè các bản sửa cũ từ `docs/reports/codex-cloud/` lên nhánh này.**
> - Nhiệm vụ đầu tiên của Codex Cloud là **chạy kiểm chứng Mức 3 trên PostgreSQL 17 / Supabase local (`BE-P0-01C`)**, sửa lỗi thực tế (nếu phát hiện khi chạy Mức 3) theo TDD, và chỉ bắt đầu P1 (Đ3–Đ5) sau khi Mức 3 P0 đạt `100% PASS` + có Owner Approval.

---

## 1. Trạng thái Dự án & Baseline

| Hạng mục | Giá trị xác minh thực tế |
|---|---|
| **Audit baseline & Local HEAD** | `main @ 668b7ce` (`668b7ce132746eef963fe491bee4053187b0cfaa`) |
| **Remote `origin/main`** | `668b7ce132746eef963fe491bee4053187b0cfaa` (`0` divergence, không có commit mới trên `main`) |
| **Nhánh bàn giao dự kiến** | `handoff/anti-codex-20261127` (tách từ `main @ 668b7ce`, chưa tồn tại trên local/remote) |
| **Điểm vào tài liệu** | [`AGENTS.md`](../../AGENTS.md), [`docs/CURRENT_STATE.md`](../CURRENT_STATE.md), [`docs/BACKLOG.md`](../BACKLOG.md) |
| **Spec đã triển khai (P0)** | [`docs/plans/2026-11-27-be-p0-01-codex-recovery.md`](../plans/2026-11-27-be-p0-01-codex-recovery.md) |
| **Spec chuẩn bị sẵn (P1 — chưa code)** | [`docs/plans/2026-11-27-be-p1-integrity-resilience-scale.md`](../plans/2026-11-27-be-p1-integrity-resilience-scale.md) |

---

## 2. Phân biệt Code Đã Triển Khai tại Antigravity vs Lịch sử Codex Cloud

| Batch | Nguồn lịch sử (`docs/reports/codex-cloud/`) | Trạng thái thực tế trong nhánh bàn giao này |
|---|---|---|
| **Baseline Backend Đ1** | Đã có ở `main @ 668b7ce` (PR #11) | Giữ nguyên nền tảng `000100`, `000110`, `000200`. Đã giải mã sai lệch `plan(63)` vs `70/70` là `DOCUMENTATION DEFECT` từ commit `71cb4ac`. |
| **Batch 1 — Đ1 Hardening** | Báo cáo lịch sử (không có trên `main`) | **ĐÃ TRIỂN KHAI MỚI THEO TDD TẠI ANTI:** `000300`, `result-schema.ts`, `handlers.ts`, `api-supabase.js`, `storage.js`, `station-remote.js`, `station-api.js`, `c4-luot-tap.js`, `precache.json`, `01_lop-hoc.test.sql`, Node tests. |
| **Batch 2 — Đ2A (Atomic Recording)** | Báo cáo lịch sử (không có trên `main`) | **ĐÃ TRIỂN KHAI MỚI THEO TDD TẠI ANTI:** `000400` (`record_station_result` `SECURITY INVOKER`, chỉ `service_role`, DAG `class_sessions FOR SHARE → students FOR SHARE → stations FOR NO KEY UPDATE`), `handlers.ts`, `02_rpc-giang-vien.test.sql`, Node tests. |
| **Batch 3 — Đ2B (Consent Locking & D8 RPC)** | Báo cáo lịch sử (không có trên `main`) | **ĐÃ TRIỂN KHAI MỚI THEO TDD TẠI ANTI:** `000500` (`record_station_result` 9 tham số tự đọc consent ở `READ COMMITTED` sau khóa `students`, `submit_consent` D8 `SECURITY DEFINER`, thu hồi ghi trực tiếp `consents`), `handlers.ts`, `api-supabase.js`, `01`/`02` pgTAP, `station_transaction_checks.py` (thuần Python 3 stdlib + `pg_blocking_pids`). **Giữ nguyên `withdraw_consent` (`POL-01`).** |
| **P1 — Đ3 / Đ4 / Đ5 (`000600`)** | Chưa có | **CHƯA VIẾT CODE** (chỉ mới có Spec [`2026-11-27-be-p1-integrity-resilience-scale.md`](../plans/2026-11-27-be-p1-integrity-resilience-scale.md), chủ động dừng để xác minh Mức 3 P0 trước). |

---

## 3. File, Migration và Function Quan Trọng

### Migrations SQL (`supabase/migrations/`)
1. `20261126000300_gioi-han-quyen-ghi.sql` — Thu hồi `TRUNCATE`, `REFERENCES`, `TRIGGER` trên 8 bảng khỏi `PUBLIC, anon, authenticated`; thu hồi `INSERT, UPDATE, DELETE` trên `class_sessions` và chỉ cấp `INSERT (class_id, kind, scheduled_on)` cho `authenticated`; tách policy `class_sessions_select_own` & `class_sessions_insert_own`.
2. `20261126000400_khoa-buoi-khi-ghi-ket-qua.sql` — Tạo `public.record_station_result` (chữ ký 10 tham số Đ2A, `SECURITY INVOKER`, `SET search_path = public, pg_temp`, chỉ `service_role`).
3. `20261126000500_dong-bo-giao-dich-consent.sql` — Thay `public.record_station_result` sang chữ ký **9 tham số** (bỏ `p_include_in_research`, đọc `classes` + `consents` bằng `SELECT` tách riêng sau khóa `students FOR SHARE` ở `READ COMMITTED`, lặp lại `REVOKE`/`GRANT` chỉ `service_role`); tạo `public.submit_consent(p_class_id uuid, p_student_id uuid, p_submitted_on date)` (`SECURITY DEFINER`, `SET search_path = public, pg_temp`, `FOR UPDATE OF s`, `not_owner` `42501`, `under18` điền `school_on` + `parent_on`, không bật ngược cờ lượt lịch sử); thu hồi `INSERT, UPDATE, DELETE, TRUNCATE` trực tiếp trên `public.consents` và đổi policy sang `consents_select_own`.

### Edge Function `station` (`supabase/functions/station/`)
- `result-schema.ts` — Strict whitelist mọi cấp của envelope & `SessionResult` (cho phép `null` ở các chỉ số nullable như `meanRateBpm`, `inTargetPct`, `longestPauseSec`, `fps.avg`, `fps.min`; chuỗi ngắn `<= 256` ký tự).
- `handlers.ts` — Đọc HTTP stream cắt trần `65536` bytes (`413`), xác thực `sessionId` (`400`/`409 session_mismatch`), gọi duy nhất 1 RPC `record_station_result` (9 tham số), ánh xạ lỗi `station_closed`→`401`, `student_not_found`→`404`, `result_id_conflict`/`23505`→`409`, `23514`→`413`.

### Client App & Instructor Web (`web/`)
- `web/app/js/core/storage.js` — `set()` trả `savedLocal` trung thực (không còn `savedLocal || true`).
- `web/app/js/screens/goi6/station-remote.js` — Hàng đợi offline cô lập theo `sessionId` (bảo toàn mục buổi khác & mục legacy thiếu `sessionId`), tuần tự hóa bằng `navigator.locks` (`"aidright:station-queue"`) + promise fallback, rollback `memoryFallback` khi lưu bền lỗi, xóa ID khỏi queue khi gửi trực tiếp thành công.
- `web/app/js/screens/goi6/station-api.js` — Truyền `sessionId` đồng bộ tại mọi điểm gọi `getQueue`/`getPendingCount`/`flushQueue`/`sendResult`/`enqueueResult` và báo `persisted` về C4.
- `web/app/js/screens/goi6/c4-luot-tap.js` — Chụp cố định `turnSnapshot` (`sessionId`, `learner`, `resultId`); khi lưu thất bại hoàn toàn không chuyển sang C5 mà hiện `"Chưa lưu được kết quả."` + nút `"Thử lại"` giữ nguyên UUID gốc.
- `web/app/precache.json` — Đã cập nhật bằng `node web/app/tools/precache.mjs` (`183` mục, version `a416d36e0fdf`).
- `web/instructor/js/api-supabase.js` — `createClass` bỏ cột `status` khi chèn `class_sessions`; `markConsentSubmitted` chuyển sang `client.rpc("submit_consent", ...)`.

### Kiểm thử mới & mở rộng
- `supabase/tests/01_lop-hoc.test.sql` (`plan(53)`, `53/53` assertions)
- `supabase/tests/02_rpc-giang-vien.test.sql` (`plan(86)`, `86/86` assertions — tổng `139` assertions pgTAP)
- `supabase/tests/station_transaction_checks.py` (kiểm thử khóa 2 kết nối + `pg_blocking_pids`, tự dùng `psycopg`/`psycopg2` hoặc fallback pure-Python PG v3 wire protocol hỗ trợ SCRAM-SHA-256, `0` pip dependency)
- `web/app/test/be-station-handlers.test.mjs` (Node 24 native TS unit test cho `handlers.ts` & `result-schema.ts`)
- Cập nhật `web/app/test/app-shell.test.mjs`, `be-station-remote.test.mjs`, `goi6-station-mode.test.mjs`, `be-station-function.test.mjs`, `web/instructor/test/be-api-supabase.test.mjs`.

---

## 4. Test Evidence Thực tế vs Tests Chưa chạy (`BLOCKED`)

### Đã chạy thực tế & `PASS` tại Antigravity (Mức 1–2)
| Bộ test | Lệnh (từ repo root) | Kết quả |
|---|---|---|
| Vision signal regression (`web/vision/*` 0 sửa) | `npm --prefix web test` | **`14/14 PASS`** |
| App PWA + Station client + Edge handlers (Node 24 TS) | `npm --prefix web run test:app` | **`63/64 PASS`, `1 SKIPPED`** (`be-station-function.test.mjs`) |
| Instructor Web | `npm --prefix web run test:instructor` | **`15/15 PASS`** |
| PWA precache consistency | `node web/app/tools/precache.mjs` | Exit `0` (`183` mục, `a416d36e0fdf`) |
| Python concurrency script syntax & helpers | `python -m py_compile supabase/tests/station_transaction_checks.py` | Exit `0` + helper smoke check `PY_OK` |
| Independent Code Review (Hydrogen) | Review Batch 1, Batch 2, Batch 3 | **`APPROVE`** (`0 Blocker`, `0 Major`) |

### Chưa chạy / `BLOCKED` (Mức 3 — Bắt buộc chạy trên Codex Cloud)
Lý do bị chặn tại máy local: Docker Desktop Linux Engine chưa chạy & `supabase@3.4.0` chưa cache cục bộ.
1. **`npx supabase@3.4.0 test db`** (`01_lop-hoc.test.sql` `53` + `02_rpc-giang-vien.test.sql` `86` = **`139` pgTAP assertions**) — **`NOT RUN`**.
2. **`be-station-function.test.mjs` live** với `SUPABASE_LOCAL_URL=http://127.0.0.1:54321` — **`SKIPPED`**.
3. **`python supabase/tests/station_transaction_checks.py --all`** (Đ2A + `--test-consent` Đ2B với 2 kết nối Postgres + `pg_blocking_pids`) — **`NOT RUN`**.
4. **Truy vấn audit quyền hiệu lực PG 17 (`BE-P0-02`):** kiểm tra `has_table_privilege`, `has_function_privilege`, `relrowsecurity`, `relforcerowsecurity`, `prosecdef`, `proconfig` trên 8 bảng & toàn bộ RPC — **`NOT RUN`**.
5. **Mức 4 & ngoài phạm vi local:** Staging HTTPS (`OPS-01`..`03`), test điện thoại thật (`QA-01`), AI Evaluation (`AI-01`, Han phụ trách) — **`NOT RUN`**.

---

## 5. Lỗi, Rủi ro Còn Tồn Tại & Pending Owner Decisions

### Rủi ro kỹ thuật đã biết (chưa xử lý ở P0 — đã ghi trong [`BACKLOG.md`](../BACKLOG.md) & Spec P1)
- **Rủi ro chưa xác minh runtime Mức 3:** Toàn bộ chuỗi `000300` → `000400` → `000500` và `station_transaction_checks.py` mới qua kiểm chứng tĩnh + Node mock; cần xác nhận sạch trên PostgreSQL 17 thật (đặc biệt `aclexplode`, `set local role`, `pg_blocking_pids`, và `be-station-function.test.mjs`).
- **`BE-P1-03A/B/C`:** `createClass` vẫn 3 request rời (chưa atomic), `GET /station/roster` vẫn N+1 `has_research_consent`, `exportPracticeCsv`/`exportResearchCsv` chưa phân trang vượt ngưỡng `max_rows = 1000`.
- **Investigation Register (`INV-01`..`INV-09`):** `INV-02` (race `open` vs `end_class_session`), `INV-03` (`record_station_result` chưa lọc `merged_into IS NULL`), `INV-04` (race trigger `under18`), `INV-05` (`ON DELETE CASCADE` xuống `turn_results`), `INV-08` (4xx head-of-line blocking trong hàng đợi offline), `INV-09` (retry sau ambiguous commit / `withdraw_consent`).

### Pending Owner Decisions (TUYỆT ĐỐI KHÔNG tự quyết định)
1. **Nghiệm thu Foundation (Nhóm A/B/C) & P0 (`BE-P0-01B`):** Chờ Owner nghiệm thu sau khi Mức 3 xanh.
2. **Duyệt triển khai Spec P1:** [`docs/plans/2026-11-27-be-p1-integrity-resilience-scale.md`](../plans/2026-11-27-be-p1-integrity-resilience-scale.md) (sau khi Mức 3 P0 `PASS`).
3. **`POL-01` (PO + Nhóm nghiên cứu):** Giữ hay tách hồ sơ luyện tập (Thông tư 19) khi rút đồng ý (`withdraw_consent` hiện giữ nguyên baseline xóa dòng `include_in_research = true`), xử lý CSV đã xuất, re-consent & UUID đã xóa.
4. **`MED-01` (Cố vấn y tế):** `STATION_TEST_DANGER_MODE` (`"dung"` vs `"chi-ghi"`) & duyệt phụ lục chuyên môn.
5. **`SPEC-01` (PO + Thiết kế + Han):** Duyệt câu chữ kỹ thuật C4 `"Chưa lưu được kết quả."` / `"Thử lại"`, ~15 câu chữ ở `docs/review-notes-d1.md`, ngưỡng online 30s.
6. **Phạm vi `BE-P1-01` / `BE-P1-02`:** Chốt mốc trước Pilot hay Đ2 cho đối soát hàng đợi buổi đóng và đổi học viên phía server sau đồng bộ.

---

## 6. Thứ tự Nhiệm vụ Tiếp theo trên Codex Cloud (Theo Dependency)

1. **`BE-P0-02` (Runtime) + `BE-P0-01C` (Mức 3 Verification — BẮT BUỘC ĐẦU TIÊN):**
   - Khởi động Supabase local (`000100` → `000500`), chạy `supabase test db` (`139` assertions), `station_transaction_checks.py --all`, phục vụ Edge Function `station` và chạy `be-station-function.test.mjs` live + 3 bộ Node test.
   - Nếu có bất kỳ lỗi PG 17 / Deno / Edge nào phát sinh: áp dụng RCA + sửa theo TDD, chạy lại đủ bộ đến khi `0` test bắt buộc `FAIL`/`SKIPPED`.
   - Đồng bộ nốt Doc Maintenance Matrix (`DATABASE_SCHEMA.md`, `API_CONTRACTS.md`, `BACKEND_ARCHITECTURE.md`, `DATA_FLOW.md`, `SECURITY.md`, `TESTING.md`, `ADR-0002`..`0006`) chuyển trạng thái P0 từ `Mức 3 BLOCKED` sang `Local Verified` và lập checkpoint chờ Owner Acceptance.
2. **Gate 0 → P1 (chỉ bắt đầu khi bước 1 `100% PASS` và được Owner duyệt):**
   - Thực hiện theo [`docs/plans/2026-11-27-be-p1-integrity-resilience-scale.md`](../plans/2026-11-27-be-p1-integrity-resilience-scale.md): RCA `INV-02`..`INV-05` → Đ3 (`BE-P1-03A`) → Đ4 (chỉ phần kỹ thuật được duyệt) → Đ5 (`BE-P1-03B/C`).
3. **Sau P1 (`OPS-01`..`04`, `QA-01`):** Staging HTTPS, kiểm thử thiết bị thật, hoàn thiện các quyết định `POL-01`/`MED-01` trước `Pilot-ready`.

---

## 7. Setup Môi trường Kiểm thử trên Codex Cloud & Lệnh Chính Xác

### Yêu cầu môi trường
- **Node.js:** `>= 22.18` / `24.x` (hỗ trợ native TypeScript stripping cho `be-station-handlers.test.mjs` mà không cần build step).
- **Python:** `3.10+` (`station_transaction_checks.py` chạy thuần stdlib, không bắt buộc cài `psycopg`/`psycopg2`).
- **Docker + Supabase CLI:** `supabase@3.4.0` (hoặc bản tương thích PG 17 với `supabase/config.jsonc`, `project_id = "aidright-dev"`, cổng API `127.0.0.1:54321`, DB `127.0.0.1:54322`).

### Bộ lệnh kiểm thử bắt buộc (chạy từ đúng thư mục)

```bash
# 1. Mức 1–2 (Node tests — không cần Docker, chạy từ thư mục web/)
cd web
npm test                # Kỳ vọng: 14/14 PASS (Vision signal regression)
npm run test:app        # Kỳ vọng: 63/64 PASS + 1 SKIPPED nếu chưa set SUPABASE_LOCAL_URL
npm run test:instructor # Kỳ vọng: 15/15 PASS
cd ..

# 2. Kiểm tra precache manifest (chạy từ repo root)
node web/app/tools/precache.mjs
git diff --exit-code web/app/precache.json

# 3. Mức 3 — Khởi động Supabase local & chạy 139 pgTAP assertions (từ repo root)
npx supabase@3.4.0 start
npx supabase@3.4.0 test db

# 4. Mức 3 — Kiểm thử tranh chấp khóa 2 kết nối Postgres (Đ2A + Đ2B)
python3 supabase/tests/station_transaction_checks.py --all
# (hoặc chạy tách: mặc định cho Đ2A, và --test-consent / --audit-consent cho Đ2B)

# 5. Mức 3 — Phục vụ Edge Function & chạy kiểm thử tích hợp live (từ repo root)
# (Chạy nền hoặc terminal riêng: npx supabase@3.4.0 functions serve station --no-verify-jwt)
SUPABASE_LOCAL_URL="http://127.0.0.1:54321" node --test web/app/test/be-station-function.test.mjs
```

> **Điều kiện thực thi an toàn:** Chỉ chạy trên DB local thử nghiệm (`127.0.0.1:54321` / `54322`). Không dùng credentials staging/production. Không chạy `db reset` khi chưa xác minh đúng DB local thử nghiệm và có sự cho phép của Owner. Test bắt buộc ở trạng thái `SKIPPED`/`NOT RUN` **không** được tính là đã đạt acceptance criteria.

---

## 8. GitHub Protection & Quy tắc Bắt buộc cho Codex Cloud

Tuân thủ nguyên văn [`AGENTS.md`](../../AGENTS.md) mục 1, 6, 7:
- **KHÔNG** commit/push trực tiếp lên `main`; chỉ làm việc trên nhánh riêng được Owner phê duyệt (nhánh bàn giao: `handoff/anti-codex-20261127` hoặc nhánh con tách từ đó).
- **KHÔNG** sửa vùng cấm: `web/vision/*` (Han phụ trách), không đọc/dùng/đóng gói `kill_test_1/clips*`, `clips_raw`, `clips_timed`.
- **KHÔNG** đổi tên định danh lưu trữ thiết bị: `first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`, `station_pending_queue_v1`.
- **KHÔNG** commit `.env`, `SERVICE_ROLE_KEY`, mật khẩu, `qrToken`, `stationToken`, dữ liệu học viên hay ảnh/video thật.
- **KHÔNG** tự chốt chính sách `POL-01`, `MED-01`, câu chữ y khoa ngoài spec, hay cài thêm dependency / deploy Staging/Production khi chưa có phê duyệt tường minh của Owner.
