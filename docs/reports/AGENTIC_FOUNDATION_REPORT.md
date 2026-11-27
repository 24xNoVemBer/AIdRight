# Báo cáo Hoàn thiện Nền tảng Agentic Engineering — AIdRight (`AGENTIC_FOUNDATION_REPORT.md`)

- **Ngày hoàn tất:** 2026-11-26
- **Repository:** `d:\project\First_AIde`
- **Source of Truth Baseline:** Commit `668b7ce` trên nhánh `main` (Baseline Backend Đ1 — PR #11 & PR #12 `docs/ban-giao`)
- **Mô hình thực thi:** Selective Multi-Agent (Lead Agent `Neon` điều phối + trực tiếp Phase 1, 2, 5, lưu trữ Codex, tích hợp & Phase 7; **Worker A** phụ trách Phase 3 `docs/adr/`; **Worker B** phụ trách Phase 4 `docs/engineering/` & Phase 6 `docs/templates/`; **Independent Reviewer** chỉ đọc kiểm định độc lập toàn bộ 34 file tài liệu/rule trước khi xuất báo cáo cuối).
- **Trạng thái cuối:** Hoàn thành bộ nền tảng tài liệu & quy trình engineering; **0 thay đổi lên application code**; **0 thao tác Git ghi/push/merge**; **chưa triển khai nhiệm vụ backend tiếp theo** (dừng chờ Owner nghiệm thu).

---

## 1. Repository Audit (Phase 0)

Kiểm tra thực tế bằng `git status`, `git branch -rv`, `git stash list` và đọc trực tiếp source code tại commit `668b7ce`:

- **Phát hiện trọng yếu:** Toàn bộ 4 batch gia cố của Codex (**Đ1 Hardening**, **Đ2A**, **Đ2B-mini**, **Đ2B**) mới chỉ ở trạng thái **`REPORTED — Codex Cloud, chưa tồn tại trong workspace `668b7ce` và chưa có trên GitHub `main`** (đúng như ghi chú nằm ở *"workspace Cloud dưới dạng uncommitted changes"* trong các báo cáo Codex).
- **Phân loại tài liệu hiện có trước khi dựng nền tảng:**
  - `UPDATE REQUIRED` (1): `AGENTS.md` (trước đó chỉ phủ quy tắc UI/UX Đ1, chưa điều hướng kiến trúc/backend/quy trình agent/bảo mật/lệnh test).
  - `EXISTING` (giữ nguyên toàn bộ, không xóa/di chuyển): `README.md`, `docs/BAN-GIAO.md`, `docs/backend-d1-check.md`, `docs/review-notes-d1.md`, `docs/specs/*` (4 file, gồm bản `2026-11-10` đã lưu trữ), `docs/plans/*` (5 file), `docs/agent-tasks/*` (21 file + `quy-uoc-goi-man.md`), `web/vision/README.md`, `web/app/DESIGN.md`, `web/instructor/docs/check.md`, `design/screens.html`.
  - `MISSING` (tạo mới trong đợt này): Context & Spec tổng hợp (`CURRENT_STATE.md`, `BACKLOG.md`, `MVP_SCOPE.md`, `BUSINESS_RULES.md`), Architecture (5 file), ADR (7 file), Engineering Standards (5 file), Antigravity thin workspace rule (1 file), Templates (6 file), Lưu trữ nguyên văn báo cáo Codex Cloud (5 file), Báo cáo tổng kết này (1 file).
  - `DUPLICATE`: 0 file bị tạo trùng lặp; quy tắc chung nằm duy nhất tại `AGENTS.md` và `.agents/rules/aidright-engineering.md` chỉ là con trỏ mỏng 10 dòng.
  - `UNKNOWN`: Nguyên nhân sai lệch số assertion `02_rpc-giang-vien.test.sql` (`select plan(63);` trong file thực tế vs `70/70` ghi trong `docs/backend-d1-check.md:94` và `docs/BAN-GIAO.md:51`) — chỉ kết luận chắc chắn khi chạy `npx supabase@3.4.0 test db` trên Docker (`BE-P0-02`).

---

## 2. Tài liệu hiện có được giữ nguyên (Existing Documents Retained)

Toàn bộ công việc của các developer trước được bảo toàn nguyên vẹn:
- `README.md`, `docs/BAN-GIAO.md`, `docs/backend-d1-check.md`, `docs/review-notes-d1.md`
- `docs/specs/2026-11-10-ui-ux-design.md`, `2026-11-14-huong-c-design.md`, `2026-11-14-ui-ux-mvp-design.md`, `2026-11-15-hinh-huong-dan-design.md`
- `docs/plans/2026-11-14-sua-de-xuat-vong-1.md`, `2026-11-15-figma-ui-mvp.md`, `2026-11-15-hinh-huong-dan.md`, `2026-11-26-backend-d1.md`, `ui-d1-plan.md`
- Toàn bộ `docs/agent-tasks/01..20` và `docs/agent-tasks/quy-uoc-goi-man.md`
- Toàn bộ `web/` (gồm `web/vision/*` cấm sửa), `supabase/`, `kill_test_1/`, `design/`.

---

## 3. Tài liệu đã cập nhật (Documents Updated)

- **`AGENTS.md`**: Chuyển thành entry point ngắn gọn (~90 dòng) cho cả UI và Backend: giữ nguyên 100% quy tắc UI/UX Đ1 (Figma `0R6q7yDNWMyeBdWrxbrrhP`, font, nút 115, màn phiên tập 844×390, trợ năng, cấm sửa `web/vision/*`, cấm đọc `kill_test_1/clips*`), bổ sung bảng tổng quan repo, bản đồ điều hướng tài liệu, quy trình phân tầng rủi ro, lệnh test thực tế, ràng buộc bảo mật, GitHub Protection và ranh giới phê duyệt của Owner.

---

## 4. Tài liệu mới được tạo (New Documents Created — 34 file)

| Nhóm / Phase | Danh sách file | Mục đích |
|---|---|---|
| **Phase 1 · Context & Spec (4)** | `docs/CURRENT_STATE.md`, `docs/BACKLOG.md`, `docs/specs/MVP_SCOPE.md`, `docs/specs/BUSINESS_RULES.md` | Trạng thái thực tế phân tách 6 nhãn, backlog P0→Đ2, bản đồ phạm vi Đ1/Đ2, luật nghiệp vụ phân tách `AS-IS`/`APPROVED`/`PROPOSED`/`UNKNOWN`. |
| **Phase 2 · Architecture (5)** | `docs/architecture/SYSTEM_OVERVIEW.md`, `BACKEND_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `DATA_FLOW.md`, `API_CONTRACTS.md` | Reverse-engineer toàn bộ kiến trúc `AS-IS` tại `668b7ce` kèm 6 sơ đồ Mermaid và tách riêng phần `REPORTED — Codex Cloud`. |
| **Phase 3 · ADRs (7)** | `docs/adr/README.md`, `0001-supabase-postgresql-architecture.md`, `0002-rls-and-authorization-boundaries.md`, `0003-uuid-based-idempotency.md`, `0004-atomic-station-result-recording.md`, `0005-consent-transaction-locking.md`, `0006-offline-queue-strategy.md` | 6 ADR tái dựng (`RECONSTRUCTED`), tách bạch Rationale `EVIDENCED` vs `INFERRED`/`UNKNOWN` và `AS-IS` vs `REPORTED`. |
| **Phase 4 · Engineering Standards (5)** | `docs/engineering/AGENT_WORKFLOW.md`, `DEFINITION_OF_DONE.md`, `TESTING.md`, `SECURITY.md`, `CODE_REVIEW.md` | Quy trình phân tầng Full 10-step vs Lightweight, Doc Maintenance Matrix, DoD tách Local vs Production, lệnh test thực tế, bảo mật mục tiêu vs thực thi, checklist Auto-Reject. |
| **Phase 5 · Antigravity Rule (1)** | `.agents/rules/aidright-engineering.md` | Con trỏ mỏng 10 dòng cho môi trường Antigravity, tham chiếu duy nhất `AGENTS.md`, không sao chép hay mâu thuẫn. |
| **Phase 6 · Templates (6)** | `docs/templates/TASK_SPEC.md`, `IMPLEMENTATION_PLAN.md`, `BUG_INVESTIGATION.md`, `CODE_REVIEW.md`, `ENGINEERING_CHECKPOINT.md`, `ADR_TEMPLATE.md` | 6 mẫu ngắn gọn, tái sử dụng, đồng bộ 100% với quy chuẩn và cấu trúc thư mục hiện có. |
| **Lưu trữ Báo cáo Codex Cloud (5)** | `docs/reports/codex-cloud/README.md`, `codex-d1-hardening-report.md`, `codex-d2a-report.md`, `codex-d2b-mini-report.md`, `codex-d2b-report.md` | Lưu nguyên văn 4 báo cáo Codex Cloud do Owner cung cấp, gắn nhãn rõ `REPORTED` (không dùng làm bằng chứng code workspace). |
| **Deliverable (1)** | `docs/reports/AGENTIC_FOUNDATION_REPORT.md` | Báo cáo tổng kết nền tảng & tài liệu học kỹ thuật cho Owner (file này). |

---

## 5. Bằng chứng Source Code trọng yếu (Source Code Evidence tại `668b7ce`)

| Nhận định kỹ thuật | File & Dòng chứng minh thực tế |
|---|---|
| 8 bảng `public`, partial unique 1 buổi `dang-dien-ra` & 1 trạm mở/số, CHECK `payload <= 65536`, 2 trigger chặn tên `under18`, hàm `has_research_consent` | `supabase/migrations/20261126000100_lop-hoc.sql:4-206` |
| RLS bật cả 8 bảng; `anon` 0 quyền ghi & 0 dòng; **gap `AS-IS`**: `authenticated` chưa bị thu hồi `TRUNCATE`/`REFERENCES`/`TRIGGER` trên 4 bảng ghi (`classes`, `students`, `class_sessions`, `consents`) | `supabase/migrations/20261126000110_rls.sql:4-161` |
| 8 RPC `SECURITY DEFINER` (`SET search_path = public`, kiểm tra `not_owner`), hạn QR 10 phút, `end_class_session` khóa `FOR UPDATE OF cs`, `withdraw_consent` khóa `FOR UPDATE OF s` và **xóa vật lý** dòng `include_in_research = true` | `supabase/migrations/20261126000200_rpc-giang-vien.sql:10-654` |
| Edge Function `station` (`verify_jwt: false`, dùng `SUPABASE_SERVICE_ROLE_KEY`), 6 endpoints; **gap `AS-IS`**: `handleResults` chạy 5–6 lệnh PostgREST rời, đọc `isTest` từ client (dòng 733), chỉ kiểm tra trùng `class_session_id` (dòng 699), đọc `has_research_consent` ngoài giao dịch ghi (dòng 748), `handleRoster` gọi RPC N+1 (dòng 429–431) | `supabase/config.jsonc:469-471`, `supabase/functions/station/index.ts:27-95`, `supabase/functions/station/handlers.ts:227-817` |
| Web giảng viên `api-supabase.js`: **gap `AS-IS`** `createClass` 3 request rời và vẫn gửi `status: "chua-bat-dau"` (dòng 975); D8 `markConsentSubmitted` vẫn `from("consents").upsert(...)` đặt `withdrawn_at: null` (dòng 1362–1388) | `web/instructor/js/api-supabase.js:899-983, 1362-1388` |
| Client trạm & Storage: **gap `AS-IS`** `station-remote.js` lọc hàng đợi theo `classId` (dòng 205–226, 470), chưa có Web Locks; `core/storage.js:223` `return savedLocal || true`; `station-api.js:1260` chỉ đổi học viên khi `!prevRecord.synced`; cờ `STATION_TEST_DANGER_MODE = "dung"` | `web/app/js/screens/goi6/station-remote.js:205-513`, `web/app/js/core/storage.js:207-227`, `web/app/js/screens/goi6/station-api.js:24, 1241-1280` |
| Bộ test pgTAP hiện có trong workspace: file 01 `plan(39)`, file 02 `plan(63)` (chưa có `station_transaction_checks.py`) | `supabase/tests/01_lop-hoc.test.sql:3`, `supabase/tests/02_rpc-giang-vien.test.sql:3` |

---

## 6. Sơ đồ Kiến trúc (Architecture Diagrams)

Đã xây dựng và kiểm định cú pháp **6 sơ đồ Mermaid** (đều phản ánh trung thực `AS-IS` tại `668b7ce`):
1. **System Architecture (`flowchart LR`):** `docs/architecture/SYSTEM_OVERVIEW.md` mục 1.
2. **Entity Relationship Diagram (`erDiagram`):** `docs/architecture/DATABASE_SCHEMA.md` mục 1.
3. **Class / Session / Station Lifecycle (`stateDiagram-v2`):** `docs/architecture/DATA_FLOW.md` mục 1.
4. **Station Result Submission Sequence (`sequenceDiagram`):** `docs/architecture/DATA_FLOW.md` mục 2.
5. **Consent & Research-Data Flow (`sequenceDiagram`):** `docs/architecture/DATA_FLOW.md` mục 3.
6. **Offline Synchronization Flow (`sequenceDiagram`):** `docs/architecture/DATA_FLOW.md` mục 4.

---

## 7. Quy trình Engineering & Đề xuất Skills (Phase 4 & Phase 5)

- **Quy trình phân tầng theo rủi ro (`docs/engineering/AGENT_WORKFLOW.md`):**
  - **Full 10-step** (`Inspect → Diagnose → Specify → Plan → Owner Approval → Implement → Verify → Review → Owner Acceptance → Checkpoint`): bắt buộc cho DB/migration, RLS/quyền, RPC, Edge Function, concurrency, consent, API contract và kiến trúc.
  - **Lightweight** (`Inspect → Implement → Verify → Report`): áp dụng cho task nhỏ, rủi ro thấp; tự nâng cấp lên Full 10-step ngay nếu đụng ranh giới bảo mật/hợp đồng.
  - **Doc Maintenance Matrix:** ràng buộc cụ thể loại thay đổi code nào phải cập nhật đồng bộ những tài liệu nào.
- **Đề xuất Skills cho giai đoạn Backend sắp tới (CHỈ ĐỀ XUẤT — CHƯA CÀI ĐẶT):**
  1. **`supabase-postgres-rls-audit`** (chuyên kiểm tra migration, quyền mức bảng `TRUNCATE`/`REFERENCES`/`TRIGGER`, RLS 8 bảng, `SECURITY DEFINER`/`INVOKER` + `search_path`, pgTAP) — phục vụ trực tiếp P0 (`BE-P0-01`, `BE-P0-02`) và các batch backend kế tiếp.
  2. **`postgres-concurrency-lock-verifier`** (hướng dẫn thiết kế & tái hiện race condition 2 kết nối Postgres bằng `pg_blocking_pids`, kiểm tra thứ tự khóa `FOR SHARE`/`FOR UPDATE` tại `READ COMMITTED`) — phục vụ trực tiếp khôi phục Đ2A/Đ2B và ngăn deadlock.
  3. **`aidright-contract-sync-check`** (kiểm tra đồng bộ hợp đồng giữa SQL migration ↔ Edge Function `station` ↔ `api-supabase.js` ↔ `station-remote.js` ↔ `precache.mjs`) — ngăn lỗi lệch phiên bản khi phát hành cùng đợt.

---

## 8. Khoảng trống còn lại (Remaining Gaps)

1. **Chưa có 4 batch Codex Cloud trong workspace local (`P0`):** toàn bộ các bản vá quyền bảng (`000300`), validate schema sâu + `sessionId` offline queue + Web Locks + bền vững `storage.js`, RPC nguyên tử khóa buổi (`000400`), và đồng bộ khóa consent + D8 RPC (`000500`) mới chỉ nằm trong báo cáo Codex Cloud (`REPORTED`).
2. **Chưa chạy kiểm thử DB/Edge local trong đợt dựng tài liệu này:** `npx supabase@3.4.0 test db` và `be-station-function.test.mjs` live đang ở trạng thái `NOT RUN` (tuân thủ Decision 3 không tự khởi động Docker/dịch vụ ngoài phạm vi); sai lệch `plan(63)` vs `70/70` chưa được đối chiếu runtime.
3. **Hạn chế kỹ thuật đã biết ở tầng ứng dụng/backend:** `createClass` chưa nguyên tử (3 request rời), `handleRoster` truy vấn `has_research_consent` dạng N+1, chưa có quy trình đối soát hàng đợi offline (buổi đã đóng / thiếu `sessionId` / head-of-line blocking), chưa có API đổi học viên sau khi lượt đã gửi lên server, chưa kiểm thử export CSV khi vượt `max_rows = 1000`.
4. **Chưa sẵn sàng Production/Thí điểm:** chưa có dự án Supabase Cloud (`ap-southeast-1`), chưa tắt `enable_signup` trên Cloud, chưa có SMTP quên mật khẩu, chưa host tĩnh HTTPS và chưa có kết quả kiểm thử trên điện thoại thật (iOS Safari / Android Chrome).

---

## 9. Quyết định cần Owner / PO / Cố vấn phê duyệt (Decisions Requiring Approval)

1. **Phương án thực hiện P0 (`BE-P0-01`):** Owner có lấy được patch/branch từ Codex Cloud để nhập vào workspace rồi audit + test local không, hay giao agent tái triển khai sạch theo TDD từng batch (Đ1 Hardening → Đ2A → Đ2B) trên nhánh riêng?
2. **Chính sách Consent & Retention (`POL-01` — PO & Nhóm nghiên cứu):**
   - Rút đồng ý (`withdraw_consent`): xóa hẳn dòng `turn_results` có `include_in_research = true` (mất cả dòng luyện tập trên lớp thí điểm) **hay** tách/giữ bản ghi luyện tập (Thông tư 19) và chỉ loại khỏi nghiên cứu?
   - Dữ liệu nghiên cứu đã xuất CSV trước khi rút đồng ý xử lý ra sao?
   - Có cho phép cấp lại đồng ý sau khi rút không? Nếu có, áp dụng cho lượt cũ hay chỉ lượt mới?
   - Mốc hiệu lực với lượt tập offline lịch sử (tính theo `recorded_at` hay `received_at`)?
   - Cách xử lý retry của UUID đã bị xóa sau khi rút đồng ý và chính sách lưu trữ dữ liệu lớp dưới 18 tuổi?
3. **Chuyên môn y khoa (`MED-01` — Cố vấn y tế):** Chốt `STATION_TEST_DANGER_MODE` (`"dung"` vs `"chi-ghi"`) và duyệt phụ lục chuyên môn (đối chiếu AHA/ILCOR 2025 vs giáo trình Chữ thập đỏ VN).
4. **Chi tiết Spec & UI (`SPEC-01`):** Chốt ngưỡng trực tuyến 30 giây, ~15 câu chữ tự viết (`docs/review-notes-d1.md`), 2 ảnh thẻ kỹ năng cầm máu, và xác nhận các bước tự xác nhận với Vision (Han).
5. **Cài đặt Skills đề xuất:** Owner có muốn tạo/cài 3 skill đề xuất ở mục 7 cho các đợt backend tiếp theo không?

---

## 10. Trạng thái Backend hiện tại & Nhiệm vụ Backend tiếp theo đề xuất

- **Trạng thái Backend hiện tại (tại baseline `668b7ce`):** **Baseline Backend Đ1 (`IMPLEMENTED`, Node tests `VERIFIED`, pgTAP/Edge live `REPORTED`/`NOT RUN`)** — chạy được luồng cơ bản trên local, **chưa có các lớp gia cố bảo mật quyền bảng, schema validation, khóa đóng buổi và khóa consent của Codex Cloud**, chưa đạt `Local Verified` đầy đủ cho backend và chưa đạt `Staging Verified` / `Pilot-ready` / `Production-ready`.
- **Nhiệm vụ Backend tiếp theo đề xuất (P0 — duy nhất nên làm trước mọi mở rộng):**
  - Thực thi theo **Full 10-step Workflow** (`docs/engineering/AGENT_WORKFLOW.md`) theo đúng chuỗi phụ thuộc tại `docs/BACKLOG.md`:
    1. **`BE-P0-02` (Tiên quyết bắt buộc trước khi nhập patch):** Kiểm chứng baseline hiện tại trên Supabase local (chỉ chạy `db reset` khi xác minh DB local thử nghiệm & được Owner duyệt) và giải mã sai lệch `plan(63)` vs `70/70`.
    2. **`BE-P0-01A` (Recovery / Acquisition):** Thu hồi patch từ Codex Cloud hoặc nhận quyết định Owner tái triển khai TDD sạch cho từng batch Đ1 Hardening → Đ2A → Đ2B.
    3. **`BE-P0-01B` (Controlled Import / TDD Implementation — phụ thuộc `BE-P0-02` + `BE-P0-01A`):** Nhập hoặc tái triển khai tuần tự Đ1 Hardening → Đ2A → Đ2B (không tự đổi chính sách PO `POL-01`).
    4. **`BE-P0-01C` (Local Verification & Concurrency Audit):** Chạy đầy đủ pgTAP, tích hợp Edge live, kiểm thử tranh chấp khóa 2 kết nối Postgres (`station_transaction_checks.py`), 3 bộ Node tests, `precache.mjs`, Independent Review và cập nhật Doc Maintenance Matrix.

---

## 11. Kết quả Kiểm chứng Phase 7 (Verification Results)

### 11.1 Kiểm chứng độc lập (Independent Review)
- Subagent Reviewer chỉ đọc kiểm định toàn bộ 34 file (trước khi xuất báo cáo này) theo 7 tiêu chí:
  - **0 Blocker**, **2 Major**, **3 Minor**, **1 Nit** (0 link hỏng, 0 sửa đổi trên application code, 6 Mermaid hợp lệ, tách bạch tuyệt đối `AS-IS` vs `REPORTED`).
  - Toàn bộ 2 Major (`ADR_TEMPLATE.md` đồng bộ với `docs/adr/`; thay placeholder `"Phase 7"` ở `CURRENT_STATE.md`), 3 Minor (`BACKLOG.md:14-15`, `CURRENT_STATE.md:4,38`) và 1 Nit (`DATA_FLOW.md` bỏ dấu ngoặc kép thừa trong Mermaid và bổ sung bước `PGRST->>DB` ở Luồng C) **đều đã được khắc phục hoàn toàn**.

### 11.2 Kết quả chạy kiểm thử thực tế (theo Decision 3 — chạy riêng từng bộ, 0 cài đặt thêm)

| Mức (`TESTING.md`) | Thư mục chạy | Lệnh chính xác | Trạng thái & Số liệu | Ghi chú |
|---|---|---|---|---|
| Mức 1 (Unit) | `web/` | `npm test` | **`PASS` — 14/14** (0 fail, 0 skipped, 899 ms) | Bộ kiểm tra `web/vision/test/*.test.mjs` |
| Mức 1–2 (Unit + Simulation) | `web/` | `npm run test:app` | **`PASS` — 55/56, `1 SKIPPED`** (0 fail, 1528 ms) | Suite tích hợp Edge (`be-station-function.test.mjs`) tự `SKIP` đúng kỳ vọng vì chưa đặt `SUPABASE_LOCAL_URL` |
| Mức 1–2 (Unit + Simulation) | `web/` | `npm run test:instructor` | **`PASS` — 15/15** (0 fail, 0 skipped, 539 ms) | Fixtures + Supabase client mock |
| Mức 3 (DB pgTAP) | gốc repo | `npx supabase@3.4.0 test db` | **`NOT RUN`** | Không tự khởi động Docker/Supabase local trong batch tài liệu (theo Decision 3) |
| Mức 3 (Edge live) | gốc repo | `SUPABASE_LOCAL_URL=... node --test web/app/test/be-station-function.test.mjs` | **`NOT RUN`** | Yêu cầu Supabase local + `functions serve station` + `.env.local` |
| Mức 4 (Cloud / Thiết bị thật) | — | — | **`NOT RUN`** | Chưa có Supabase Cloud và chưa test điện thoại thật |

### 11.3 Xác minh Git & Bảo toàn Code
- Kiểm tra `git status --short` và `git diff --stat` sau khi hoàn thiện toàn bộ tài liệu (xác nhận trong bước chốt bên dưới): **chỉ sửa `AGENTS.md` và thêm file mới trong `.agents/rules/` & `docs/`**; **0 thay đổi trong `web/`, `supabase/`, `kill_test_1/`, `design/`**; **0 file cũ bị xóa/di chuyển**; **0 commit/push/branch**.

---

## 12. Owner Technical Learning (Hướng dẫn Owner nắm vững & kiểm soát hệ thống)

Mục này giúp Owner hiểu rõ hệ thống để tự đánh giá đề xuất của AI agent và kiểm soát rủi ro kỹ thuật mà không bị phụ thuộc mù quáng vào báo cáo của agent.

### 12.1 Thứ tự tài liệu Owner nên đọc (~45–60 phút)
1. **`AGENTS.md`** (5 phút) — Khung luật chung và bản đồ tài liệu.
2. **`docs/CURRENT_STATE.md`** + **`docs/BACKLOG.md`** (10 phút) — Nắm ngay khoảng cách giữa workspace `668b7ce` và Codex Cloud, cùng danh sách quyết định đang chờ bạn.
3. **`docs/specs/MVP_SCOPE.md`** + **`docs/specs/BUSINESS_RULES.md`** (10 phút) — Nhìn rõ đâu là luật đã chốt (`APPROVED`), đâu là code chạy tạm (`AS-IS`), đâu là chính sách chưa duyệt (`UNKNOWN`).
4. **`docs/architecture/SYSTEM_OVERVIEW.md`** → **`DATABASE_SCHEMA.md`** → **`DATA_FLOW.md`** (15 phút) — Đọc 6 sơ đồ Mermaid để nắm tổng thể kiến trúc, quan hệ 8 bảng và 4 luồng dữ liệu sống còn.
5. **`docs/architecture/BACKEND_ARCHITECTURE.md`** + **`docs/adr/0002`, `0004`, `0005`, `0006`** (15 phút) — Hiểu sâu về RLS, khóa giao dịch, race condition đóng buổi/rút đồng ý và hàng đợi offline.
6. **`docs/engineering/AGENT_WORKFLOW.md`** + **`SECURITY.md`** + **`CODE_REVIEW.md`** (10 phút) — Biết chính xác tiêu chí để bạn duyệt Plan (Bước 5), kiểm soát Review (Bước 8) và nghiệm thu (Bước 9).

### 12.2 Các luồng Backend quan trọng Owner cần hiểu
1. **Xác thực hai tầng (Dual Auth):** Giảng viên dùng Supabase Auth (JWT `authenticated`) đi qua PostgREST + RLS; máy trạm **không có tài khoản**, đổi mã QR 10 phút lấy `stationToken` 32 byte qua Edge Function `station` (chạy bằng `service_role`). Mọi token chỉ lưu dạng băm SHA-256 trên DB.
2. **Vòng đời Buổi học & QR (`class_sessions` → `stations`):** Mỗi lớp tối đa 1 buổi `dang-dien-ra` (bảo vệ bằng partial unique index). Bấm `"Kết thúc buổi"` (`end_class_session`) phải xóa QR và đóng sạch mọi trạm trong 1 giao dịch nguyên tử.
3. **Gửi kết quả tại Trạm (`POST /station/results`) & Offline Queue:** Điện thoại luôn tạo trước UUID `SessionResult.id`. Nếu mất mạng, kết quả lưu vào IndexedDB (`first-aide-db`), có mạng gửi lại đúng UUID đó → DB dựa vào khóa chính `turn_results.id` để đảm bảo không bao giờ tạo 2 dòng trùng (idempotency).
4. **Luồng Consent & Tách Xuất dữ liệu (Luyện tập vs Nghiên cứu):** Lớp thí điểm chỉ được gán `include_in_research = true` khi đủ phiếu (người lớn: 1 phiếu; dưới 18: cả nhà trường + phụ huynh) và chưa rút đồng ý. File xuất nghiên cứu dùng mã giả danh tất định `participant_ref` (10 hex đầu SHA-256 của `student_id || class_id`, không có secret salt — không được coi là ẩn danh hoàn toàn khi chưa có đánh giá tái định danh).

### 12.3 Các khái niệm Engineering cốt lõi liên quan trực tiếp tới AIdRight
- **RLS (Row Level Security) vs Quyền mức bảng (Table Privileges):** RLS chỉ lọc từng dòng khi `SELECT`/`INSERT`/`UPDATE`/`DELETE`. Các quyền mức bảng như `TRUNCATE` **bỏ qua RLS hoàn toàn** — đó là lý do Đ1 Hardening phải thu hồi `TRUNCATE`/`REFERENCES`/`TRIGGER` và giới hạn cột `INSERT` trên `class_sessions`.
- **`SECURITY DEFINER` vs `SECURITY INVOKER`, RLS & `search_path` (PostgreSQL 17):** Hàm `SECURITY DEFINER` thực thi với quyền của **function owner**. Theo PostgreSQL 17, **table owner thông thường bypass RLS** trừ khi bảng bật `FORCE ROW LEVEL SECURITY`, còn **superuser và role có `BYPASSRLS`** luôn bypass RLS kể cả khi có `FORCE RLS`. Quy tắc kiểm tra chủ lớp (`not_owner`) áp dụng cho **8 RPC giảng viên gọi từ client**, **không áp dụng máy móc cho trigger DML** (như 2 trigger `under18` trong `000100`) hay helper nội bộ. Tương tự, `SET search_path = public` không phải bảo đảm tuyệt đối hay khuôn cứng duy nhất (cần tính tới trusted schemas, đặt `pg_temp` ở cuối cùng hoặc dùng `SET search_path = ''` kết hợp schema qualification đầy đủ). Hàm `SECURITY INVOKER` (như `record_station_result` ở Đ2A) chạy đúng quyền người gọi và chỉ cấp cho `service_role`.
- **TOCTOU Race Condition & Khóa dòng (`FOR SHARE` / `FOR UPDATE`) ở `READ COMMITTED`:**
  - *TOCTOU (Time-of-Check to Time-of-Use)* xảy ra ở `668b7ce` khi Edge Function kiểm tra "buổi đang mở" hoặc "còn đồng ý" ở request A, rồi mới ghi `turn_results` ở request B — kẻ khác (`end_class_session` hoặc `withdraw_consent`) có thể chen vào giữa A và B.
  - Cách giải chuẩn: gom kiểm tra + ghi vào **1 giao dịch PostgreSQL** và duy trì **thứ tự khóa nhất quán** (`class_sessions FOR SHARE` → `students FOR UPDATE` → `stations`) để chặn chen ngang và **giảm thiểu mạnh nguy cơ deadlock** *(lưu ý: không loại bỏ tuyệt đối mọi deadlock nếu có truy vấn ghi trực tiếp ngoài RPC, cập nhật đa dòng, khóa ngoại `FOR KEY SHARE` hay thao tác quản trị đồng thời)*. Ở mức cô lập `READ COMMITTED`, lệnh `SELECT` chạy *sau khi* đã lấy được khóa sẽ nhìn thấy dữ liệu mới nhất đã commit của giao dịch vừa giữ khóa trước đó.
- **Idempotency dựa trên Client UUID:** Trong mạng di động chập chờn, client có thể gửi thành công nhưng rớt mạng trước khi nhận HTTP `201`. Dùng UUID cố định do client sinh ra giúp retry an toàn (server trả `200` thay vì tạo bản sao), miễn là server đối chiếu đúng cả buổi (`class_session_id`) và học viên (`student_id`).
- **Context / Spec / Harness Engineering:** Agent không có trí nhớ dài hạn tin cậy — `AGENTS.md` + `CURRENT_STATE.md` cấp **Context có chọn lọc**; `TASK_SPEC` + `BUSINESS_RULES` cấp **Spec** trước khi code; pgTAP + Edge tests + Concurrency checks + `CODE_REVIEW` Auto-Reject là **Harness** tự động bắt sai lệch trước khi code chạm `main`.

### 12.4 Các Invariant (Bất biến) & Rủi ro Owner phải luôn kiểm soát
1. **Zero Media Egress vs Lớp phòng vệ `<= 64 KiB`:** Kiến trúc phải bảo đảm ảnh/video xử lý 100% cục bộ và không rời thiết bị; giới hạn payload `<= 64 KiB` (`65536` bytes) chỉ là lớp phòng vệ kích thước bổ sung, không tự nó chứng minh zero media egress.
2. **Giảm thiểu định danh lớp `under18`:** Không bao giờ có `display_name` khác `NULL` cho lớp dưới 18 tuổi ở DB, API, giao diện hay CSV — đồng thời hiểu rằng mã số gắn với lớp/trường/ngày tập vẫn là dữ liệu giả danh có khả năng tái định danh ngoài hệ thống (không phải "zero personal data").
3. **Không đánh đồng `REPORTED` thành `AS-IS`:** Luôn yêu cầu agent dẫn chiếu file/dòng thật trong workspace và kết quả chạy lệnh thực tế; không coi test bắt buộc bị `SKIPPED`/`NOT RUN` là acceptance criteria đã đạt.
4. **Phát hành đồng bộ (Lockstep Release):** Khi triển khai các thay đổi đổi chữ ký RPC/Edge (như Đ1 Hardening + Đ2A + Đ2B), bắt buộc phát hành migration + Edge Function + Web/PWA cùng đợt và nhắc trạm xả hàng đợi cũ trước khi nâng cấp.
5. **Thang trưởng thành 5 mức (`Implemented → Local Verified → Staging Verified → Pilot-ready → Production-ready`):** Không đốt cháy giai đoạn; tách biệt **Software Testing** khỏi **AI Evaluation** trên thiết bị thật và giữ đầy đủ yêu cầu chuyên môn/consent cho `Pilot-ready` cùng monitoring/backup-restore/rollback cho `Production-ready`.

### 12.5 Các quyết định đang chờ PO phê duyệt (tóm tắt kiểm soát)
- **`POL-01` (Ưu tiên cao nhất về nghiệp vụ):** Khi học viên rút đồng ý trên lớp thí điểm, giữ hay xóa lượt luyện tập (Thông tư 19)? Dữ liệu đã xuất CSV, cấp lại đồng ý, mốc hiệu lực lượt offline lịch sử, đánh giá rủi ro tái định danh `participant_ref`, và chống retry UUID đã xóa xử lý ra sao?
- **`MED-01`:** Chế độ lỗi nguy hiểm khi thi tại trạm C4 (`"dung"` vs `"chi-ghi"`) và duyệt chuyên môn y khoa.
- **`SPEC-01`:** Ngưỡng online 30 giây, ~15 câu chữ tự viết, 2 ảnh cầm máu.

---

## 13. Addendum — Final Polish (2026-11-27)

Sau khi Owner review 7 tài liệu Foundation Nhóm A và nghiệm thu có điều kiện, batch chỉnh sửa tài liệu nhỏ này (chỉ dùng Neon, 0 file mới, 0 sửa application code) đã hoàn tất toàn bộ 6 nhóm điều chỉnh:

### 13.1 Các finding đã xử lý
1. **Safety & Testing (`TESTING.md`, `AGENTS.md`, `CODE_REVIEW.md`):** Bổ sung guardrail bắt buộc cho `db reset` (chỉ trên DB local thử nghiệm có thể hủy bỏ, đã xác minh môi trường & có Owner approval); quy định ranh giới local/staging/production (cấm dùng production credentials); cảnh báo `npx` có thể tải package khi chưa cache (không tự cài); tách bạch rõ thư mục chạy (`web/` vs gốc repo); quy định test bắt buộc `SKIPPED`/`NOT RUN` không đạt acceptance criteria; tách riêng **Software Testing** và **AI Evaluation**; đưa **Concurrency Testing** vào kế hoạch kiểm thử sau khi khôi phục `station_transaction_checks.py`.
2. **Technical Accuracy (`AGENTS.md`, `SECURITY.md`, `DEFINITION_OF_DONE.md`, `BUSINESS_RULES.md`, `CODE_REVIEW.md`, `AGENTIC_FOUNDATION_REPORT.md`):** Chỉnh chính xác toàn bộ 7 điểm: `SECURITY DEFINER` không mặc nhiên vượt RLS trong mọi trường hợp; `SET search_path = public` không phải bảo đảm tuyệt đối hay khuôn cứng duy nhất; tách biệt giới hạn payload `64 KiB` với zero media egress; không đánh đồng `display_name IS NULL` với "zero personal data"; gọi chính xác `participant_ref` là mã giả danh tất định thay vì "ẩn danh hoàn toàn"; thứ tự khóa cố định chỉ giảm thiểu mạnh chứ không loại bỏ tuyệt đối mọi deadlock; phân biệt rõ yêu cầu mục tiêu vs cơ chế đã kiểm chứng.
3. **State & Context Management (`CURRENT_STATE.md`, `AGENTS.md`, `.agents/rules/aidright-engineering.md`):** Tách rõ 6 trường snapshot (`Audit baseline commit`, `Current HEAD`, `Working tree status`, `Latest checkpoint`, `Verification scope`, `Owner acceptance status`), không hardcode `668b7ce` như trạng thái vĩnh viễn; yêu cầu agent chỉ đọc context liên quan trực tiếp đến task hiện tại.
4. **Agent Workflow (`AGENT_WORKFLOW.md`, `templates/ENGINEERING_CHECKPOINT.md`):** Bổ sung phân biệt **Progress Checkpoint** vs **Final Checkpoint**, quy trình **Failure Recovery**, chuẩn **Selective Swarm** (1 Lead Agent, file ownership/dependency, không sửa chung file, không spawn dư thừa, Independent Reviewer bắt buộc cho task rủi ro cao), quy tắc bảo toàn WIP giữa các phiên và nhấn mạnh GitHub Protection cho mọi thay đổi Git history/branch/commit/GitHub.
5. **Backlog (`BACKLOG.md`):** Áp dụng bộ trạng thái thực thi thống nhất (`READY`, `BLOCKED`, `IN_PROGRESS`, `WAITING_OWNER_DECISION`, `WAITING_ACCEPTANCE`, `DONE`, `DEFERRED`); phân rã `BE-P0-01` thành `BE-P0-01A` (Recovery), `BE-P0-01B` (Controlled Import), `BE-P0-01C` (Local Verification & Concurrency Audit); chốt dependency bắt buộc `BE-P0-02` hoàn thành trước `BE-P0-01B`; tách `BE-P1-03` thành `BE-P1-03A` (Atomic Class Creation), `BE-P1-03B` (Roster N+1) và `BE-P1-03C` (CSV Export Pagination).
6. **Definition of Done (`DEFINITION_OF_DONE.md`):** Nâng cấp thành thang trưởng thành 5 mức `Implemented → Local Verified → Staging Verified → Pilot-ready → Production-ready` với điều kiện cụ thể cho kiểm chứng chuyên môn/an toàn/quyền riêng tư ở `Pilot-ready` và vận hành/monitoring/backup-restore/release/rollback ở `Production-ready`.

### 13.2 Giới hạn còn lại
- **Mức kiểm chứng runtime chưa đổi trong đợt polish này:** Chỉ thực hiện kiểm tra nhất quán tài liệu & `git diff`; không chạy lại `db reset`, pgTAP hay Edge Function live (đều giữ nguyên `NOT RUN`, chờ `BE-P0-02`).
- **4 batch Codex Cloud (Đ1 Hardening, Đ2A, Đ2B-mini, Đ2B)** vẫn ở trạng thái `REPORTED`, chưa tồn tại trong source code workspace.
- **Tài liệu nhóm B (`docs/architecture/`, `docs/adr/`):** Đợt polish này tập trung vào 7 tài liệu Foundation Nhóm A và đồng bộ chéo các cụm từ kỹ thuật liên quan; nếu Owner rà soát sâu Nhóm B ở vòng tiếp theo có thể tinh chỉnh bổ sung các chi tiết mô tả kiến trúc/ADR nếu cần.

### 13.3 Các quyết định chờ Owner
1. **Nghiệm thu cuối Foundation Nhóm A** sau batch Final Polish này (và quyết định có cần commit/tạo branch cho bộ tài liệu hay giữ WIP hiện tại).
2. **Mở đường cho P0 (`BE-P0-02` & `BE-P0-01A`):** Phê duyệt chạy kiểm chứng Supabase local (xác nhận Docker/CLI trên máy và chính sách dùng `npx` / `db reset` cục bộ), đồng thời chốt phương án lấy patch Codex Cloud hay tái triển khai TDD sạch.
3. **Các quyết định nghiệp vụ mở:** `POL-01` (chính sách consent/retention & rủi ro tái định danh `participant_ref`), `MED-01` (`STATION_TEST_DANGER_MODE` & duyệt chuyên môn y khoa), `SPEC-01` (ngưỡng 30 giây, câu chữ tự viết, 2 ảnh cầm máu).

---

## 14. Addendum — Architecture & Business Docs Review Nhóm B (2026-11-27)

Sau khi Owner review 8 tài liệu Nhóm B (`SYSTEM_OVERVIEW.md`, `BACKEND_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `DATA_FLOW.md`, `API_CONTRACTS.md`, `SECURITY.md`, `BUSINESS_RULES.md`, `MVP_SCOPE.md`) và nghiệm thu có điều kiện, batch chỉnh sửa tiếp nối này (chỉ dùng Neon, 0 file mới, 0 sửa application code) đã hoàn tất 4 nhóm hiệu chỉnh:

### 14.1 Các điểm đã hiệu chỉnh
1. **Cross-document Consistency (`SYSTEM_OVERVIEW.md`, `BACKEND_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `DATA_FLOW.md`, `API_CONTRACTS.md`, `SECURITY.md`, `BUSINESS_RULES.md`, `MVP_SCOPE.md`, `ADR-0002`, `ADR-0003`):**
   - Phân biệt rõ **HTTP localhost (`http://127.0.0.1:54321`) AS-IS** với **HTTPS Staging/Production** (sửa cả nhãn mũi tên Mermaid trong `SYSTEM_OVERVIEW.md`).
   - Dẫn chiếu thống nhất tới `docs/CURRENT_STATE.md` mục 0 cho `Audit baseline commit`, `Current HEAD` và `Working tree status`.
   - Phân tách tường minh **Zero Media Egress** (kiến trúc cục bộ) với **3 lớp giới hạn kích thước** (`HTTP request`: `Content-Length > 1 MiB` & raw body `> 64 KiB`; `JS resultObj/payload` `> 64 KiB`; `DB jsonb::text <= 65536` → `23514`).
   - Thống nhất thuật ngữ **deterministic pseudonymization** cho `participant_ref` trên toàn bộ tài liệu (kể cả sơ đồ Mermaid `DATA_FLOW.md`).
   - Đồng bộ 100% hành vi **Duplicate UUID & nhánh `SQLSTATE 23505`** (`handlers.ts:686-714, 775-778`) giữa `API_CONTRACTS`, `DATA_FLOW`, `BUSINESS_RULES`, `BACKEND_ARCHITECTURE` và `ADR-0003`.
   - Xác minh tham chiếu `OPS-01..OPS-04` nhất quán với `BACKLOG.md`; gắn cờ mâu thuẫn mốc triển khai trước/sau Pilot cho `BE-P1-01` (offline reconciliation) và `BE-P1-02` (đổi học viên sau khi đã đồng bộ) ở trạng thái `WAITING_OWNER_DECISION` trong cả `MVP_SCOPE.md` và `BACKLOG.md` mà không tự thay đổi MVP scope.
2. **PostgreSQL 17 Security Accuracy (`SECURITY.md`, `DATABASE_SCHEMA.md`, `BACKEND_ARCHITECTURE.md`, `ADR-0002`, `DEFINITION_OF_DONE.md`, `CODE_REVIEW.md`, mục 12.3 báo cáo này):**
   - Diễn đạt chính xác theo tài liệu PostgreSQL 17: `SECURITY DEFINER` chạy bằng quyền function owner; **table owner thông thường bypass RLS** trừ khi bật `FORCE ROW LEVEL SECURITY`; **superuser và `BYPASSRLS`** luôn bypass RLS.
   - Không áp dụng `not_owner` máy móc cho mọi `SECURITY DEFINER` (chỉ áp dụng cho 8 RPC client gọi trực tiếp, không áp dụng cho 2 trigger `under18` hay helper nội bộ).
   - Bổ sung phân tích `search_path`, trusted schemas, schema qualification và vị trí **`pg_temp`** (`SET search_path = public, pg_temp` hoặc `SET search_path = ''` + full qualification).
   - Phân biệt rõ **thiếu câu lệnh `REVOKE` tĩnh trong `000110_rls.sql`** với **quyền SQL có hiệu lực thực tế** (cần xác minh runtime bằng `has_table_privilege` tại `BE-P0-02`).
3. **Data Integrity & Investigation Register (`docs/BACKLOG.md`):**
   - Bổ sung bộ phân loại `DOCUMENTATION DEFECT` / `REPORTED DEFECT` / `SUSPECTED RISK` / `VERIFIED DEFECT`.
   - Ghi nhận đủ 8 giả thuyết rủi ro chưa kiểm chứng (`INV-01`..`INV-08`) mà không chuyển thành bug đã xác nhận và không trùng lặp với `BE-P0-01*`, `BE-P0-02` hay backlog hiện có: quan hệ chéo `Student–Class–Session–Station`, race mở trạm vs đóng buổi, race ghép tên tạm vs ghi kết quả, race cập nhật `under18` vs ghi `students`, `ON DELETE CASCADE` & quyền xóa hồ sơ đào tạo, vòng đời/thu hồi/khôi phục `stationToken`, duplicate UUID khác identity/payload, và offline queue với lỗi vĩnh viễn 4xx / buổi đã đóng / mất credential.
4. **Business Rules & AI Boundaries (`docs/specs/BUSINESS_RULES.md`, `MVP_SCOPE.md`, `API_CONTRACTS.md`):**
   - Nâng cấp toàn bộ bảng luật nghiệp vụ tách 3 cột: `Policy Approval`, `Enforcement Layer` (`UI`/`Edge`/`RPC`/`DB`/`None`), và `Verification Status`.
   - Bổ sung ngắn gọn mục **5. AI Capability Matrix & Ranh giới Đánh giá** ngay trong `BUSINESS_RULES.md` (AI tự đo vs tự xác nhận vs giảng viên xác nhận vs chỉ số chưa đo được `depth = "chưa đo"` vs trường hợp AI không đủ bằng chứng/unseen vs ranh giới schema validation và độ tin cậy AI).

### 14.2 Rủi ro còn cần kiểm chứng & Quyết định chờ Owner
- **Rủi ro kỹ thuật chưa kiểm chứng runtime:** 8 giả thuyết `INV-01`..`INV-08` (đặc biệt `INV-05` `ON DELETE CASCADE` xóa hồ sơ đào tạo và `INV-02`/`INV-03`/`INV-04` race conditions), xác minh quyền SQL hiệu lực trên PG 17 và sai lệch `plan(63)` vs `70/70` (`BE-P0-02`).
- **Quyết định chờ Owner bổ sung từ vòng review Nhóm B:**
  1. Chốt mốc phạm vi cho **`BE-P1-01`** (offline queue reconciliation) và **`BE-P1-02`** (đổi danh tính học viên phía server sau khi đồng bộ): **bắt buộc trước Pilot** hay **hoãn sang Đ2 sau Pilot** (`MVP_SCOPE.md`).
  2. Chốt toàn bộ quyết định nền tảng còn mở (`BE-P0-01A` lấy patch Codex Cloud hay tái triển khai TDD; duyệt chạy `BE-P0-02` trên Docker local; `POL-01`; `MED-01`; `SPEC-01`; và nghiệm thu cuối bộ Foundation Nhóm A + B).

---

## 15. Addendum — Group C ADR Review & Foundation Closure (2026-11-27)

Owner đã hoàn tất external review cả 3 nhóm **A, B, C** và thống nhất giữ nguyên hướng kiến trúc (Supabase/PostgreSQL, RLS, Edge Function `station`, UUID idempotency, atomic RPC, student-based consent locking và offline queue). Batch cuối này hoàn tất hiệu chỉnh 6 ADR (`0001`–`0006`), đồng bộ `BACKLOG.md`, `CURRENT_STATE.md` và `docs/adr/README.md`, **đóng gói xong Agentic Engineering Foundation** mà không sửa application code và chưa triển khai nhiệm vụ backend mới.

### 15.1 Tổng hợp các finding đã xử lý xuyên suốt Nhóm A / B / C

| Nhóm | Tài liệu trọng tâm | Các finding chính đã hoàn tất |
|---|---|---|
| **Nhóm A (Governance, Workflow & Testing)** | `AGENTS.md`, `CURRENT_STATE.md`, `BACKLOG.md`, `AGENT_WORKFLOW.md`, `DEFINITION_OF_DONE.md`, `TESTING.md`, `SECURITY.md` | Guardrail `db reset`, cảnh báo `npx`, ranh giới local/staging/prod, phân biệt CWD lệnh test, test bắt buộc `SKIPPED`/`NOT RUN` không đạt AC, tách **Software Testing** vs **AI Evaluation**, kế hoạch **Concurrency Testing**, thang DoD 5 mức (`Implemented → Local Verified → Staging Verified → Pilot-ready → Production-ready`), **Progress vs Final Checkpoint**, **Failure Recovery**, **Selective Swarm**, WIP preservation, selective context loading, tách 6 trường snapshot state, phân rã `BE-P0-01A/B/C` + `BE-P1-03A/B/C` với dependency `BE-P0-02`. |
| **Nhóm B (Architecture, Security PG17 & Business/AI)** | `SYSTEM_OVERVIEW.md`, `BACKEND_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `DATA_FLOW.md`, `API_CONTRACTS.md`, `SECURITY.md`, `BUSINESS_RULES.md`, `MVP_SCOPE.md` | Tách **HTTP localhost AS-IS** vs **HTTPS Staging/Prod**; phân biệt **Zero Media Egress** với **3 lớp giới hạn kích thước** (HTTP / JS object / DB `jsonb`); chuẩn hóa **deterministic pseudonymization** (`participant_ref`); đồng bộ đầy đủ **Duplicate UUID & nhánh `SQLSTATE 23505`**; hiệu chỉnh chính xác bảo mật **PostgreSQL 17** (`SECURITY DEFINER` owner privileges, table owner vs `FORCE RLS`, superuser/`BYPASSRLS`, không áp `not_owner` cho trigger DML, `search_path`/`pg_temp`/trusted schemas, phân biệt missing `REVOKE` vs quyền hiệu lực); thêm **AI Capability Matrix** & 3 cột quản trị luật nghiệp vụ; gắn cờ mâu thuẫn mốc phạm vi `BE-P1-01`/`BE-P1-02`; thêm **Investigation Register** (`DOCUMENTATION DEFECT` / `REPORTED DEFECT` / `SUSPECTED RISK` / `VERIFIED DEFECT`). |
| **Nhóm C (ADRs & Closure)** | `docs/adr/README.md`, `docs/adr/0001`–`0006`, `BACKLOG.md`, `CURRENT_STATE.md` | **ADR-0001:** tách zero media egress vs payload cap; sửa mô tả JWT còn hạn không đồng nghĩa không thể thu hồi quyền truy cập.<br>**ADR-0002:** tách 3 tầng missing `REVOKE` vs effective SQL privileges vs exploitability qua PostgREST/RPC; đồng bộ PG17 với `SECURITY.md`.<br>**ADR-0003:** bổ sung open questions cho UUID trùng nhưng payload khác, retry sau khi buổi đóng, và **ambiguous commit**.<br>**ADR-0004:** hiệu chỉnh cơ chế khóa khóa ngoại `FOR KEY SHARE`, `FOR SHARE` vs `FOR UPDATE` theo PG17 và giới hạn bảo đảm concurrency đúng phạm vi đã kiểm chứng.<br>**ADR-0005:** không khẳng định loại bỏ mọi deadlock; ghi nhận giả thuyết thay đổi thuộc tính lớp (`classes.kind`/`under18`) ảnh hưởng consent; giữ mở `POL-01`.<br>**ADR-0006:** bổ sung browser storage/origin isolation, storage eviction, Web Locks fallback, station recovery sau reload/hết QR, phân loại lỗi retry & head-of-line blocking.<br>**Governance:** giữ nguyên nhãn `RECONSTRUCTED`/`AS-IS`/`REPORTED`/`UNKNOWN`; hợp nhất `INV-04`, `INV-06`, `INV-07`, `INV-08` và thêm `INV-09` (*ambiguous commit*) vào `BACKLOG.md`. |

### 15.2 Các vấn đề & Quyết định còn mở (chờ Owner / PO / Cố vấn)
1. **Đóng Foundation & Git:** Nghiệm thu cuối bộ tài liệu Foundation (Nhóm A + B + C) và quyết định cách lưu vào Git (tạo branch/commit hay giữ WIP).
2. **Mở khóa P0 (`BE-P0-02` & `BE-P0-01A`):** Phê duyệt chạy kiểm chứng Supabase local (xác nhận Docker/CLI có sẵn hay cho phép tải, và phê duyệt phạm vi `db reset` trên DB local thử nghiệm); chốt nguồn patch Codex Cloud hay tái triển khai TDD sạch.
3. **Thống nhất phạm vi trước Pilot (`BE-P1-01` & `BE-P1-02`):** Quyết định offline queue reconciliation (`INV-06`, `INV-08`, `INV-09`) và đổi học viên phía server sau khi đồng bộ là bắt buộc **trước Pilot** hay **hoãn sang Đ2**.
4. **Chính sách nghiệp vụ & y khoa:** `POL-01` (consent/retention/re-consent/CSV đã xuất/tái định danh `participant_ref`/retry UUID đã xóa), `MED-01` (`STATION_TEST_DANGER_MODE` & phụ lục y khoa), `SPEC-01` (ngưỡng 30 giây, câu chữ tự viết, 2 ảnh cầm máu).
5. **9 giả thuyết rủi ro chưa kiểm chứng runtime (`INV-01`..`INV-09`):** Chỉ là `SUSPECTED RISK` (trừ phần identity của `INV-07` là `REPORTED DEFECT`), cần kiểm chứng có kiểm soát sau khi xong P0.

### 15.3 Kế hoạch tối thiểu đề xuất cho `BE-P0-02` và `BE-P0-01` (`PROPOSED — CHƯA TRIỂN KHAI`)

> **Trạng thái:** Chỉ là đề xuất kế hoạch tối thiểu để Owner phê duyệt bước kế tiếp — **chưa tạo Spec chi tiết, chưa chạy Docker/DB và chưa sửa bất kỳ dòng code nào**.

| Bước | Task ID | Mục tiêu tối thiểu | Cổng kiểm chứng & Nghiệm thu độc lập |
|---|---|---|---|
| **Bước 1 (Tiên quyết)** | **`BE-P0-02`** | Xác minh baseline `668b7ce` trên Supabase local: kiểm tra công cụ Docker/CLI sẵn có, chạy `supabase start` → `test db` (pgTAP) → truy vấn `has_table_privilege` xác minh **quyền SQL hiệu lực** trên 8 bảng → chạy `be-station-function.test.mjs` live → giải mã sai lệch `plan(63)` vs `70/70`. | Xuất báo cáo baseline thực tế (`PASS`/`FAIL`, 0 test bắt buộc bị `SKIPPED`), chưa sửa code; Owner nghiệm thu mốc baseline trước khi đụng patch. |
| **Bước 2 (Song song Bước 1)** | **`BE-P0-01A`** | Thu hồi diff/patch thật của 4 batch Codex Cloud (Đ1 Hardening, Đ2A, Đ2B-mini, Đ2B) hoặc chốt quyết định Owner tái triển khai TDD sạch theo đúng đặc tả trong `docs/reports/codex-cloud/` và `docs/adr/`. | Có danh sách file, migration và kịch bản test rõ ràng cho từng batch; Owner phê duyệt Spec + Plan trước khi vào code. |
| **Bước 3 (Phụ thuộc 1 & 2)** | **`BE-P0-01B`** | Nhập hoặc tái triển khai tuần tự theo **Full 10-step Workflow** trên nhánh làm việc riêng (không chạm `main`):<br>1. **Đ1 Hardening:** `000300` quyền bảng/cột + `result-schema.ts` + `sessionId` queue/Web Locks/`storage.js` + `precache.mjs`.<br>2. **Đ2A:** `000400` `record_station_result` khóa `FOR SHARE` buổi học + test xen giữa.<br>3. **Đ2B:** `000500` tính `include_in_research` trong giao dịch khóa `students` + RPC D8 + khôi phục `station_transaction_checks.py` *(giữ nguyên ranh giới không tự chốt `POL-01`)*. | Mỗi batch có test-first (`FAIL` trước sửa → `PASS` sau sửa), Independent Review và Owner Acceptance riêng trước khi chuyển batch tiếp theo. |
| **Bước 4 (Phụ thuộc 3)** | **`BE-P0-01C`** | Chạy tổng kiểm thử local đầy đủ: `npx supabase@3.4.0 test db`, `be-station-function.test.mjs` live, `station_transaction_checks.py` (cả Đ2A và `--test-consent` Đ2B), 3 bộ Node tests (`web/`), `precache.mjs`; qua Independent Code Review và cập nhật toàn bộ **Doc Maintenance Matrix** (chuyển trạng thái `REPORTED` → `IMPLEMENTED` / `Local Verified`). | Đạt mức **`Local Verified`** (0 test bắt buộc `SKIPPED`/`NOT RUN`), lập Final Checkpoint cho P0, mở khóa hàng đợi P1 và `INV-01`..`INV-09`. |



