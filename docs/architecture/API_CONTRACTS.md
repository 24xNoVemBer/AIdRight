# Hợp đồng API & Giao diện Dữ liệu — AIdRight (`API_CONTRACTS.md`)

**Audit baseline source code:** Commit `668b7ce` (`supabase/functions/station/*`, `supabase/migrations/20261126000200_rpc-giang-vien.sql`, `web/instructor/js/api-supabase.js`, `web/app/js/core/store.js`, `web/vision/README.md`). Xem `docs/CURRENT_STATE.md` mục 0 để đối chiếu `Current HEAD` và `Working tree status`.

> **Quy tắc bất biến:** Không tự ý thay đổi chữ ký API, tên trường JSON hay mã lỗi khi chưa có Spec và Owner Approval. Mọi thay đổi chỉ tồn tại ở Codex Cloud được ghi rõ là **`REPORTED`** ở mục 5.

---

## 1. Edge Function `station` (`supabase/functions/station/index.ts`, `handlers.ts`)

- **Base URL theo môi trường:**
  - **Local (`AS-IS`):** **HTTP localhost** `http://127.0.0.1:54321/functions/v1/station` (`web/shared/api-config.js:6`, `station-remote.js:20-26`).
  - **Staging / Production (`PLANNED`):** **HTTPS** `<SUPABASE_URL>/functions/v1/station` (`OPS-01`, `OPS-03`).
- **CORS:** `Access-Control-Allow-Origin: *`, cho phép `GET, POST, OPTIONS` và headers `authorization, x-client-info, apikey, content-type` (`handlers.ts:11-15`).
- **Auth:** Mọi endpoint trừ `/open` yêu cầu `Authorization: Bearer <stationToken>`. Token không hợp lệ, trạm đã đóng (`closed_at != null`) hoặc buổi không ở `dang-dien-ra` đều trả `401 { "error": "station_closed" }` (`handlers.ts:227-274`).

| Method & Path | Request Body | Success Response | Error Responses (`AS-IS`) |
|---|---|---|---|
| `POST /open` | `{ qrToken: string, stationNumber: 1..6 }` | `200 { stationToken, stationId, class: { id, name, kind, under18 }, session: { id, kind }, assignment: { module, level, prop } }` | `400 invalid_json`, `400 invalid_station_number`, `404 qr_invalid`, `410 qr_expired`, `409 station_taken`, `500 db_error / station_open_failed` |
| `GET /roster` | — | `200 { students: [{ id, code, displayName, done, consent, busyAtStation }] }` (`displayName` luôn `null` nếu `under18`) | `401 station_closed`, `500 roster_query_failed` |
| `POST /heartbeat` | `{ currentStudentId: uuid \| null, pendingCount: number }` | `204` (empty) | `400 invalid_json / invalid_student_id`, `401 station_closed`, `500 heartbeat_failed` |
| `POST /temp-students` | `{ label: string }` | `201 { student: { id, code, displayName, isTemp: true, done: false, consent: false, busyAtStation: null } }` | `400 invalid_json / invalid_label`, `401 station_closed`, `409 student_code_taken` (lớp u18 trùng mã), `422 under18_code_only` (lớp u18 sai regex `^[A-Z]{1,4}-?\d{1,4}$`), `500 temp_student_failed` |
| `POST /results` | `{ studentId: uuid, isTest?: boolean, result: SessionResult }` *(xem 3 lớp kích thước & 2 nhánh duplicate UUID bên dưới)* | `201 { id, includeInResearch }` (mới) · `200 { id, duplicate: true, includeInResearch }` (trùng `result.id`) | `400 invalid_json / invalid_student_id / invalid_result / invalid_result_id / invalid_outcome`, `401 station_closed`, `404 student_not_found`, `409 result_id_conflict` (trùng UUID khác buổi ở bước pre-check), `413 payload_too_large`, `500 result_query_failed / consent_check_failed / result_insert_failed` |
| `POST /close` | — | `204` (empty) | `401 station_closed`, `500 close_failed` |

### Chi tiết bắt buộc cho `POST /station/results` (`AS-IS` tại `668b7ce`)
1. **Ba lớp giới hạn kích thước tách biệt (tất cả ánh xạ về `413 payload_too_large`):**
   - *HTTP request size:* `Content-Length > 1_048_576` bytes (`handlers.ts:628-635`) và `rawBytes.byteLength > 65536` bytes (`handlers.ts:637-640`).
   - *JS object serialized size:* `JSON.stringify(resultObj)` `> 65536` bytes (`handlers.ts:665-668`) và `JSON.stringify(payload)` sau khi bỏ 5 trường top-level `> 65536` bytes (`handlers.ts:743-745`).
   - *DB JSONB canonical size:* `CHECK (octet_length(payload::text) <= 65536)` (`000100:109`) → SQLSTATE `23514` → `413 payload_too_large` (`handlers.ts:779-781`).
   - *(Lưu ý: giới hạn kích thước là defense-in-depth, không tự chứng minh zero media egress.)*
2. **Hai nhánh xử lý Duplicate UUID (`handlers.ts:686-714, 775-778`):**
   - *Pre-insert `GET turn_results` (`:686-714`):* chỉ so sánh `existing.class_session_id === session.id` (**không kiểm tra `student_id` hay payload**). Khác buổi → `409 result_id_conflict`; cùng buổi → `PATCH stations` và trả `200 { id, duplicate: true, includeInResearch }` theo cờ trong DB.
   - *Concurrent race chạm khóa chính (`SQLSTATE 23505` / HTTP `409`, `:775-778`):* Edge trả thẳng `200 { id: resultId, duplicate: true, includeInResearch }` dùng cờ `includeInResearch` cục bộ vừa tính, **không truy vấn lại DB** để đối chiếu `class_session_id` / `student_id` / payload / cờ thật của bản ghi thắng cuộc, và **không `PATCH stations`**.

---

## 2. PostgreSQL RPC cho Web Giảng viên (`20261126000200_rpc-giang-vien.sql`)

Gọi qua `POST /rest/v1/rpc/<fn_name>` với JWT `authenticated`. **Cả 8 RPC giảng viên** này (không áp dụng cho triggers DML trong `000100`) báo lỗi SQLSTATE `42501` (`not_owner`) nếu không phải chủ lớp.

| Hàm RPC | Tham số | Kiểu trả về | Ghi chú hành vi (`AS-IS`) |
|---|---|---|---|
| `start_class_session` | `p_session_id uuid` | `TABLE (qr_token text, qr_expires_at timestamptz)` | Hạn QR 10 phút; lớp đã có buổi đang chạy → `23505 session_already_live`. |
| `refresh_session_qr` | `p_session_id uuid` | `TABLE (qr_token text, qr_expires_at timestamptz)` | Đổi hash QR mới (hạn 10 phút), vô hiệu hóa mã cũ ngay. |
| `end_class_session` | `p_session_id uuid` | `void` | Đổi buổi → `da-xong`, xóa QR, đặt `closed_at` cho mọi trạm đang mở. |
| `live_session_view` | `p_class_id uuid` | `jsonb { session, stations[], students[] }` | Trạm `online` nếu `last_seen_at >= now() - 30s`; `students[].status ∈ ('chua-tap','dang-tap','dat','chua-dat')`; lớp `under18` → `displayName = null`. |
| `resolve_temp_student` | `p_temp_id uuid, p_target_id uuid` | `void` | Chuyển `turn_results` (tính lại `include_in_research`) và `stations.current_student_id` sang đích, đặt `merged_into`. Trùng id → `22023 invalid_merge`. |
| `withdraw_consent` | `p_student_id uuid` | `void` | Upsert `consents.withdrawn_at = now()`, xóa vật lý mọi `turn_results` có `include_in_research = true` của học viên. |
| `export_practice_rows` | `p_class_id uuid` | `TABLE (code, display_name, session_kind, recorded_on, module, level, outcome, main_errors)` | 1 dòng/HV chính thức (`not is_temp and merged_into is null`), `under18` → `display_name = null`. |
| `export_research_rows` | `p_class_id uuid` | `TABLE (participant_ref, study_group, session_kind, recorded_on, outcome, score, metrics)` | Chỉ lớp thí điểm; lọc `include_in_research = true` và `has_research_consent = true`; `participant_ref` = mã **giả danh tất định (`pseudonymous`)** 10 hex đầu SHA-256 (không khẳng định ẩn danh hoàn toàn). |

### Thao tác PostgREST trực tiếp của Web Giảng viên (`web/instructor/js/api-supabase.js`)
Ngoài 8 RPC trên, `createSupabaseInstructorApi` thực hiện truy vấn bảng trực tiếp dưới RLS:
- `SELECT`: `instructors`, `orgs`, `classes`, `students`, `class_sessions`, `turn_results`, `consents`.
- `INSERT`: `classes`, `students` (lớp `under18` không gửi `display_name`), `class_sessions` (hiện vẫn gửi `status: "chua-bat-dau"`, dòng 975).
- `UPDATE`: `students` (`is_temp: false` khi chọn `"Thêm học viên mới"` ở D4, dòng 1213-1216).
- `UPSERT`: `consents` (`markConsentSubmitted`, dòng 1382-1384 — hiện đặt `withdrawn_at: null`).

---

## 3. Hợp đồng `SessionResult` (`web/app/js/core/store.js:70-92`)

- **Cột top-level tách ra bảng `turn_results`:** `id` (UUID), `module` (`"cpr" | "cam-mau"`), `level` (`1 | 2 | 3`), `outcome` (`"pass" | "fail" | "interrupted"`), `timestamp` (ISO 8601 → `recorded_at`).
- **Phần còn lại lưu vào `turn_results.payload` (DB `jsonb::text <= 65536` bytes):** `variant`, `skillId`, `prop`, `durationSec`, `interruptionReason`, `score` (`number | null`), `steps[]`, `metrics` (`meanRateBpm`, `inTargetPct`, `longestPauseSec`, `handsOffCount`, `depth: "chưa đo"`, và trường cầm máu), `dangerErrors[]`, `timeline[]`, `fps`, `comparisonText`, `unlockedLevel`, `recommendedSkill`.

> **Ranh giới Schema Validation vs Độ tin cậy AI:** Kiểm tra cấu trúc/kiểu/kích thước JSON của `SessionResult` ở Edge/DB chỉ bảo đảm tính hợp lệ của hợp đồng API — **không chứng minh** các chỉ số đo (`meanRateBpm`, `dangerErrors`, `outcome`) là chính xác về mặt thị giác máy hay y khoa (xem `docs/specs/BUSINESS_RULES.md` mục 5 và `docs/engineering/TESTING.md` mục 5).

---

## 4. Hợp đồng Thị giác máy tính (`web/vision/README.md`, chỉ đọc)

`createVision({ onFrame })` phát thông điệp ~15 Hz trên trình duyệt:
- `t` (giây), `person_found` (`boolean`), `doll_found` (`null`),
- `signals`: `{ doll_lifted, hands_on_chest, head_tilted, mouth_to_mouth, object_in_mouth }`,
- `compression`: `{ active, rate_bpm, count, zone: "slow" | "ok" | "fast" | null }`,
- `debug`: `{ wrists, shoulders_visible, raw_bpm }`.

---

## 5. Thay đổi Hợp đồng mới chỉ được `REPORTED` (Codex Cloud — chưa có trong workspace `668b7ce`)

> **Cảnh báo:** Các thay đổi sau **chưa tồn tại trong code hiện tại** và yêu cầu đồng bộ cùng đợt (migration + Edge Function + web/PWA) khi triển khai P0:
1. `POST /station/results` (Đ1 Hardening `REPORTED`): yêu cầu thêm `sessionId` trong body (sai trả `409 session_mismatch`), máy chủ tự suy `is_test` từ `class_sessions.kind` (bỏ nhận `isTest` từ client), validate cấu trúc sâu bằng `result-schema.ts`, đối chiếu cả `class_session_id` + `student_id` khi retry.
2. `POST /rest/v1/class_sessions` (Đ1 Hardening `REPORTED`): web giảng viên bỏ cột `status` khỏi payload insert (để DB tự đặt default `chua-bat-dau`).
3. RPC mới (Đ2A & Đ2B `REPORTED`): `record_station_result` (được `service_role` gọi từ Edge, không nhận cờ `p_include_in_research` ở bản Đ2B) và RPC ghi phiếu đồng ý D8 (thay thế `UPSERT consents` trực tiếp từ web giảng viên).
