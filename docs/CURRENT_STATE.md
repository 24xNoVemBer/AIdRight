# Trạng thái hiện tại của hệ thống — AIdRight (`CURRENT_STATE.md`)

> **Quy tắc quản lý trạng thái:** Các thông số commit, nhánh và working tree dưới đây là **snapshot tại thời điểm cập nhật gần nhất**, không phải trạng thái bất biến. Khi bắt đầu phiên mới, agent phải tự kiểm chứng `git rev-parse --short HEAD` và `git status -sb`, và cập nhật lại bảng này tại mỗi **Progress Checkpoint** hoặc **Final Checkpoint**.


## Chuẩn bị review ngày 28/12/2026

Mốc gốc `main @ 3bb3d1f`. Nhánh cục bộ `review/p-innovation-2027` bàn giao chưa commit để chủ repo tự review. Hai thay đổi cầm máu và đếm ngược CPR trong các PR 18–19 đã nằm trên main. Xem [hướng dẫn giám khảo](../REVIEWER_GUIDE.md), [kiểm thử và phần chưa xác minh](TECHNICAL_VALIDATION.md) và [audit](reports/2026-12-28-review.md). Các mục bên dưới là ảnh chụp lịch sử, kể cả mô tả WIP cũ.

## Cầm máu không dùng AI — 04/12/2026

Worktree `E:\Project\Aidright-cam-mau`, nhánh `cam-mau/khong-ai` tách từ `6f23cbb`, **chưa commit**. Cầm máu bỏ camera. Cập nhật cùng ngày: bỏ câu tự đánh giá, đo giữ ép và số lần nhấc tay bằng cảm ứng màn hình (máy nằm ngửa, ép tay qua khăn mỏng), B1 → B5 → B6; trạm không chạy Cầm máu (D3 chỉ CPR). Không đổi `web/vision/`, schema hay API. Local: App 276 PASS / 1 SKIP (có sẵn); ngưỡng ân hạn nhấc tay 400 ms, Vision 14/14, instructor 42 PASS / 1 SKIP. Đã chụp B5, B6 đang ép / nhấc tay. Chờ review độc lập và Owner nghiệm thu. [ADR-0007](adr/0007-cam-mau-khong-dung-ai-d1.md) · [Kế hoạch](plans/2026-12-04-cam-mau-khong-ai.md)

## Candidate Final Backend Closure — 29/11/2026

`backend/final-polish-20261129 @ e2c3a8d` cộng working tree. Ledger local và fresh replay đến `02050` (30 migration). D6 hỗ trợ giảng viên duyệt lượt muộn đủ bằng chứng và hạn 24 giờ, giữ queue gốc và lưu receipt. Sau đóng buổi, không thể ghi lại mốc để gia hạn. Auth/PostgREST, Edge và Chromium local đã chạy. Cross-device còn BLOCKED, research export tắt, Đ6 và Owner manual chờ. [Báo cáo closure](../FINAL_BACKEND_CLOSURE_REPORT.md)

## Candidate Post-Audit Remediation ngày 29/11/2026 — snapshot lịch sử

`backend/final-polish-20261129 @ e2c3a8d` với thay đổi chưa commit. Stack local và fresh replay qua `01900` (28 migration). Product baseline được khóa bằng manifest trong [checkpoint Post-Audit](../POST_AUDIT_REMEDIATION_REPORT.md). Xác nhận lại quyền và race đối với promote/merge, refresh/đóng buổi và số trạm. D6 đánh giá queue gốc, xác nhận ACK đã có và giữ lượt muộn chưa đủ bằng chứng ở `pending_review`. Chuyển thiết bị vẫn BLOCKED. Cổng research export local tắt. Hồ sơ nghiệm thu để Owner tự đánh giá; Đ6 và thiết bị thật tiếp tục chờ.

## Cập nhật Final Acceptance Audit ngày 29/11/2026

Baseline GitHub và local `backend/final-polish-20261129` ở `cd1f9c9`. Audit F02–F06 và F08 nằm trong working tree, ledger local đến `01700`. Research export mặc định tắt. F03 vận chuyển gói giữa thiết bị còn BLOCKED. Xem [báo cáo audit](../FINAL_ACCEPTANCE_AUDIT_REPORT.md).

## Cập nhật Final Backend Polish ngày 28/11/2026

Nhánh `handoff/20261127`, HEAD `19797a0` và working tree. Local ledger đến `01400`, research export mặc định tắt. Fix 1–4 đủ bằng chứng kỹ thuật local, đang chờ nghiệm thu Owner. Các mốc Đ6 thuộc phê duyệt riêng. [Checkpoint và bảng O01–O08](reports/2026-11-28-final-backend-polish-checkpoint.md)

## Cập nhật Codex Cloud ngày 27/11/2026

`handoff/20261127 @ 19797a0` có bản sửa P0 chưa commit và skill dự án trong `.agents/skills/`. P0 đã đạt **Local Verified** trên PostgreSQL 17.12 và Supabase local cô lập, gồm 140 assertion pgTAP, 7 mục khóa/quyền, App 72/72 có Edge live, Web giảng viên 15/15 và Vision 14/14. Owner đã nghiệm thu P0 và duyệt riêng Đ3A. Phạm vi P1 còn lại được theo dõi riêng. Các bảng dưới đây là snapshot lịch sử trước đợt kiểm chứng này. [Progress Checkpoint](reports/2026-11-27-codex-p0-runtime-checkpoint.md)

**Đ3A (BE-P1-03A) · Local Verified · chờ nghiệm thu.** Web giảng viên tạo lớp, danh sách học viên và lịch qua một RPC `create_class_atomic`. Sau migration `00600`, pgTAP đạt 163/163 (gồm 23 kiểm tra mới), Web giảng viên đạt 17/17 và kiểm tra qua PostgREST local đạt. [Kết quả Đ3A](reports/2026-11-27-codex-p0-runtime-checkpoint.md)

**Checkpoint mới nhất Đ3A → Đ5.** Bản handoff đi qua migration `01050`, pgTAP 216/216, kiểm tra khóa/quyền 16/16, App 95/95 với Edge live, Web giảng viên 22/22 và Vision 14/14. Cổng nghiệm thu Owner và các quyết định nghiệp vụ còn mở được ghi tại [Engineering Progress Checkpoint](reports/2026-11-27-backend-autonomous-checkpoint.md).

## 0. Snapshot Trạng thái Repository (tại 2026-11-27 — Sau Batch P0 Tự chủ)

| Trường | Giá trị tại thời điểm cập nhật |
|---|---|
| **Audit baseline commit** | `668b7ce` (`main` — Baseline Backend Đ1: PR #11 + PR #12 `docs/ban-giao`) |
| **Current HEAD** | `main @ 668b7ce` (chưa commit/push theo quy tắc GitHub Protection) |
| **Working tree status** | Uncommitted WIP gồm: (1) Bộ tài liệu Agentic Foundation (`AGENTS.md`, `.agents/rules/aidright-engineering.md`, `docs/**`), và (2) **Code + Migrations + Tests của P0 (`BE-P0-01B`: Đ1 Hardening → Đ2A → Đ2B)** trong `supabase/` và `web/` (0 thay đổi `web/vision/`, `kill_test_1/`, `design/`). |
| **Latest checkpoint** | [`docs/reports/CODEX_CLOUD_HANDOFF.md`](reports/CODEX_CLOUD_HANDOFF.md) (Bàn giao sang Codex Cloud) & [`docs/reports/2026-11-27-autonomous-p0-checkpoint.md`](reports/2026-11-27-autonomous-p0-checkpoint.md) (Engineering Checkpoint sau hoàn tất TDD Batch 1–3 P0 + P1 Spec). |
| **Verification scope** | **Mức 1–2 `VERIFIED` (Node 24 + Python compile + Independent Review bởi Hydrogen):** `npm test` (`14/14 PASS`), `npm run test:app` (`63/64 PASS + 1 SKIPPED`), `npm run test:instructor` (`15/15 PASS`), `node web/app/tools/precache.mjs` (`183 mục`, version `a416d36e0fdf`), `python -m py_compile supabase/tests/station_transaction_checks.py` (`exit 0`), pgTAP assertions (`01`: `53/53`, `02`: `86/86` = `139` assertions đếm tĩnh). **Mức 3 `NOT RUN (BLOCKED)`:** `npx supabase@3.4.0 test db`, `be-station-function.test.mjs` live (`SUPABASE_LOCAL_URL`), `station_transaction_checks.py` live — **bị chặn do Docker Desktop Linux Engine chưa chạy & `supabase` CLI chưa cache cục bộ**. |
| **Owner acceptance status** | **Foundation Nhóm A, B, C:** Hoàn tất polish, chờ Owner nghiệm thu cuối. **Backend P0 (`BE-P0-02` Static, `BE-P0-01A`, `BE-P0-01B` Batch 1–3):** `IMPLEMENTED · Mức 1–2 VERIFIED · Mức 3 BLOCKED (Docker) — PENDING OWNER ACCEPTANCE`. **Backend P1 (Đ3/Đ4/Đ5):** Đã soạn Spec sẵn tại `docs/plans/2026-11-27-be-p1-integrity-resilience-scale.md`, chưa triển khai code (chờ Mức 3 P0 PASS + Owner duyệt). |

**Nguyên tắc phân loại nhãn trạng thái:**
- `IMPLEMENTED` — Có source code thực tế trong workspace hiện tại (working tree trên `668b7ce`).
- `VERIFIED` — Đã được kiểm chứng trực tiếp bằng lệnh thực thi trong phạm vi ghi rõ ở `Verification scope`.
- `REPORTED` — Chỉ có trong báo cáo lịch sử ngoài workspace; không thay thế bằng chứng chạy thực tế.
- `PARTIAL` — Mới triển khai/kiểm chứng một phần (ví dụ Mức 1–2 PASS nhưng Mức 3 DB runtime chưa chạy được).
- `PLANNED` — Đã lên kế hoạch/spec nhưng chưa viết code.
- `UNKNOWN` — Chưa đủ bằng chứng để kết luận.

---

## 1. Trạng thái Chuỗi Gia cố Backend P0 (`BE-P0-02` & `BE-P0-01`)

Toàn bộ 3 đợt gia cố backend P0 đã được **tái triển khai sạch theo TDD (Kịch bản B)** dựa trên Spec/Plan [`docs/plans/2026-11-27-be-p0-01-codex-recovery.md`](plans/2026-11-27-be-p0-01-codex-recovery.md) và đã qua **Independent Code Review (`APPROVE`, `0 Blocker`, `0 Major`)** của Hydrogen cho từng batch.

| Hạng mục / Batch | Trạng thái hiện tại (Working Tree) | Bằng chứng thực tế trong workspace |
|---|---|---|
| **`BE-P0-02` (Baseline Verification)** | Static `DONE` · Runtime `BLOCKED (Docker)` | Đã giải mã xong sai lệch `plan(63)` vs `70/70` (`DOCUMENTATION DEFECT` do commit `71cb4ac` ghi nhầm `70/70` ở `docs/backend-d1-check.md:94`, không đổi assertion nào). Truy vấn PG 17 kiểm tra quyền hiệu lực đã sẵn sàng chạy khi bật Docker. |
| **Batch 1 — Đ1 Hardening (`000300`)** | `IMPLEMENTED` · Mức 1–2 `VERIFIED` · Mức 3 `BLOCKED (Docker)` | Đã tạo `supabase/migrations/20261126000300_gioi-han-quyen-ghi.sql`, `supabase/functions/station/result-schema.ts`, cập nhật `handlers.ts`, `api-supabase.js`, `core/storage.js:223`, `station-remote.js` (`sessionId` + Web Locks + fallback + rollback `memoryFallback`), `station-api.js`, `c4-luot-tap.js` (`"Chưa lưu được kết quả."` + `"Thử lại"`), `precache.json`, `01_lop-hoc.test.sql`, `be-station-handlers.test.mjs`, `be-station-remote.test.mjs`, `goi6-station-mode.test.mjs`. |
| **Batch 2 — Đ2A (`000400`, Atomic Recording)** | `IMPLEMENTED` · Mức 1–2 `VERIFIED` · Mức 3 `BLOCKED (Docker)` | Đã tạo `supabase/migrations/20261126000400_khoa-buoi-khi-ghi-ket-qua.sql` (`record_station_result` `SECURITY INVOKER`, chỉ `service_role`, DAG `class_sessions FOR SHARE → students FOR SHARE → stations FOR NO KEY UPDATE`), cập nhật `handlers.ts`, `be-station-handlers.test.mjs`, `be-station-function.test.mjs`, `02_rpc-giang-vien.test.sql`. |
| **Batch 3 — Đ2B (`000500`, Consent Locking & D8 RPC)** | `IMPLEMENTED` · Mức 1–2 `VERIFIED` · Mức 3 `BLOCKED (Docker)` | Đã tạo `supabase/migrations/20261126000500_dong-bo-giao-dich-consent.sql` (`record_station_result` 9 tham số tự đọc consent ở `READ COMMITTED` sau khóa `students` + lặp lại `REVOKE`/`GRANT`; `submit_consent` `SECURITY DEFINER`, `SET search_path = public, pg_temp`, `FOR UPDATE OF s`, `not_owner`; thu hồi ghi trực tiếp `consents`), cập nhật `handlers.ts`, `api-supabase.js`, `01_lop-hoc.test.sql` (`plan(53)`), `02_rpc-giang-vien.test.sql` (`plan(86)`), tạo `supabase/tests/station_transaction_checks.py` (thuần Python 3 stdlib + `pg_blocking_pids`). **Giữ nguyên `withdraw_consent` (`POL-01`).** |

> **Cổng bắt buộc tiếp theo (`BE-P0-01C` Mức 3):** Bật Docker Desktop Linux Engine, được Owner cho phép chạy `npx supabase@3.4.0 start` / `test db` / `functions serve station` / `station_transaction_checks.py` (cả mặc định Đ2A và `--test-consent` Đ2B) để xác nhận `Local Verified` 100% trước khi triển khai P1 (`000600`) hay Staging.

---

## 2. Trạng thái từng phân hệ (Working Tree hiện tại)

| Phân hệ | Vị trí | Trạng thái | Ghi chú & Bằng chứng |
|---|---|---|---|
| **App học viên (PWA Đ1)** | `web/app/` | `IMPLEMENTED` · Mức 1–2 `VERIFIED` | Đủ màn Đ1 (A0–A3, B1–B7, C1–C6), đã gia cố Đ1 Hardening (`storage.js`, `sessionId` queue, Web Locks + fallback, C4 retry giữ nguyên UUID), `precache.json` khớp (`a416d36e0fdf`). `npm run test:app`: `63/64 PASS + 1 SKIPPED` (`be-station-function.test.mjs` chờ Docker). |
| **Web giảng viên (Đ1)** | `web/instructor/` | `IMPLEMENTED` · Mức 1–2 `VERIFIED` | Đủ màn D0–D8 Đ1 (`fixtures` mặc định & `live`); `createClass` bỏ cột `status`, `markConsentSubmitted` chuyển sang RPC `submit_consent`. `npm run test:instructor`: `15/15 PASS`. |
| **Thị giác máy tính (Vision)** | `web/vision/` | `IMPLEMENTED` (chỉ đọc, Han phụ trách) | `0` thay đổi; `npm test`: `14/14 PASS` (software signal regression, không thay thế AI Evaluation). **Cấm sửa.** |
| **Cơ sở dữ liệu, RLS & RPC** | `supabase/migrations/20261126000100_*` → `000500_*` | `IMPLEMENTED` · Static Reviewed · Mức 3 `BLOCKED (Docker)` | 6 migrations (`000100`–`000500`), thu hồi `TRUNCATE`/`REFERENCES`/`TRIGGER` 8 bảng, khóa `INSERT` 3 cột `class_sessions`, thu hồi ghi trực tiếp `consents`, thêm `record_station_result` (9 tham số, `service_role` only) và `submit_consent` (D8 `SECURITY DEFINER`, `not_owner`). Chờ chạy thật trên PG 17 khi bật Docker. |
| **Edge Function `station`** | `supabase/functions/station/` | `IMPLEMENTED` · Unit/Mock `VERIFIED` · Live `BLOCKED (Docker)` | Đã có `result-schema.ts` + stream 64 KiB cap + `sessionId` (`409 session_mismatch`) + gọi 1 RPC nguyên tử `record_station_result` (0 gọi rời `has_research_consent` / `turn_results` / `stations`). `be-station-handlers.test.mjs`: `5/5 PASS`. |
| **pgTAP & Concurrency Tests** | `supabase/tests/` | `IMPLEMENTED` · Mức 3 `BLOCKED (Docker)` | `01_lop-hoc.test.sql` (`53/53`), `02_rpc-giang-vien.test.sql` (`86/86` = `139` assertions tổng), `station_transaction_checks.py` (`py_compile` exit `0`, thuần stdlib + `pg_blocking_pids`, hỗ trợ `--test-consent`/`--audit-consent`/`--all`). |
| **Staging / Cloud & Hosting HTTPS** | `web/shared/api-config.js` | `PLANNED` | `api-config.js` vẫn trỏ `http://127.0.0.1:54321`. Chưa deploy Staging/Production. |
| **Test thiết bị thật & AI Evaluation** | — | `PLANNED` | Nằm ngoài phạm vi P0 local; cần hoàn tất trước `Pilot-ready`. |

---

## 3. Checkpoint lịch sử & tài liệu kế hoạch hiện có

| Checkpoint / Báo cáo | Đường dẫn | Phạm vi & Tình trạng |
|---|---|---|
| **Checkpoint Tự chủ P0 (27/11)** | [`docs/reports/2026-11-27-autonomous-p0-checkpoint.md`](reports/2026-11-27-autonomous-p0-checkpoint.md) | Checkpoint mới nhất sau Batch 1–3 (`000300`–`000500`), chờ Docker Mức 3 & Owner Acceptance. |
| Đặc tả & Kế hoạch P0 (`BE-P0-01A`) | [`docs/plans/2026-11-27-be-p0-01-codex-recovery.md`](plans/2026-11-27-be-p0-01-codex-recovery.md) | Đã được Hydrogen `APPROVE` (#6) và triển khai đầy đủ Batch 1–3. |
| Đặc tả & Kế hoạch P1 (Đ3/Đ4/Đ5) | [`docs/plans/2026-11-27-be-p1-integrity-resilience-scale.md`](plans/2026-11-27-be-p1-integrity-resilience-scale.md) | Bản chuẩn bị cho Đ3–Đ5 (`BE-P1-03A/B/C`, `INV-02..05`, `BE-P1-01/02`), chờ Mức 3 P0 xanh + Owner duyệt. |
| Báo cáo Nền tảng Agentic Engineering | [`docs/reports/AGENTIC_FOUNDATION_REPORT.md`](reports/AGENTIC_FOUNDATION_REPORT.md) | Hoàn tất polish Nhóm A, B, C (Foundation Closure). |
| 4 báo cáo Codex Cloud lịch sử | `docs/reports/codex-cloud/` | Tham chiếu lịch sử (đã được tái triển khai sạch theo TDD trong workspace). |

---

## 4. Điểm lệch & Câu hỏi đang mở (chờ Owner / PO / Cố vấn y tế)

- **Cổng môi trường Mức 3 (chặn xác nhận `Local Verified` cho P0):** Docker Desktop Linux Engine đang tắt & `supabase@3.4.0` chưa cache cục bộ. Cần Owner bật Docker Desktop và phê duyệt chạy kiểm thử local (`supabase start`, `test db`, `functions serve`, `station_transaction_checks.py`).
- **Chính sách rút đồng ý & hồ sơ luyện tập (`POL-01`, chờ PO / nhóm nghiên cứu):** Giữ nguyên baseline `withdraw_consent` xóa dòng `include_in_research = true`; chưa tự quyết định tách bảng hay tombstone/re-consent.
- **Chế độ lỗi nguy hiểm C4 (`MED-01`, chờ Cố vấn y tế):** `STATION_TEST_DANGER_MODE` giữ nguyên mặc định `"dung"`.
- **Phạm vi đối soát hàng đợi & đổi học viên sau đồng bộ (`BE-P1-01`, `BE-P1-02`, `INV-08`, `INV-09`):** Chờ Owner chốt mốc trước Pilot hay Đ2.
- **Câu chữ kỹ thuật C4 khi lưu thất bại (`SPEC-01`):** Đang dùng `"Chưa lưu được kết quả."` và `"Thử lại"` tại `c4-luot-tap.js`, chờ đối chiếu thiết kế cùng ~15 câu chữ tự viết ở `docs/review-notes-d1.md`.
- **Sai lệch `plan(63)` vs `70/70` (`BE-P0-02`):** Đã giải mã xác nhận là **`DOCUMENTATION DEFECT`** từ commit `71cb4ac` (chỉ đổi `60` → `10` phút QR, 0 đổi assertion, nhưng ghi nhầm `70/70` ở `docs/backend-d1-check.md:94` và chép sang `docs/BAN-GIAO.md:51`).
