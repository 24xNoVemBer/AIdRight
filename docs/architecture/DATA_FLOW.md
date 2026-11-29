# Luồng Dữ liệu Hệ thống — AIdRight (`DATA_FLOW.md`)

**Audit baseline source code:** Commit `668b7ce` (`supabase/migrations/20261126000200_rpc-giang-vien.sql`, `supabase/functions/station/handlers.ts`, `web/app/js/screens/goi6/station-remote.js`, `station-api.js`, `web/app/js/core/storage.js`, `web/instructor/js/api-supabase.js`). Xem `docs/CURRENT_STATE.md` mục 0 để đối chiếu `Current HEAD` và `Working tree status`.

> Mục 1 cập nhật điểm tạo lớp trên `handoff/20261127`. Các mục 2–4 mô tả baseline `668b7ce`. [Trạng thái P0 và Đ3A trên handoff](../reports/2026-11-27-codex-p0-runtime-checkpoint.md)

Trên handoff hiện tại, retry tạo lớp tái sử dụng UUID yêu cầu tới khi xác nhận ID lớp. Mở trạm và đọc roster đi qua hai RPC riêng ở DB. D6 lặp từng trang CSV, gom lại theo mã giả danh cho dữ liệu nghiên cứu. [Hợp đồng hiện hành](API_CONTRACTS.md)

---

## 1. Vòng đời Lớp, Buổi học & Trạm trên nhánh handoff

```mermaid
stateDiagram-v2
    [*] --> ChuaBatDau : RPC create_class_atomic
    ChuaBatDau --> DangDienRa : RPC start_class_session - sinh QR 10 phut
    DangDienRa --> DangDienRa : RPC refresh_session_qr - vo hieu ma QR cu
    DangDienRa --> DangDienRa : POST /station/open - mo tram 1..6, cap stationToken
    DangDienRa --> DangDienRa : POST /station/close - dong 1 tram closed_at=now
    DangDienRa --> DaXong : RPC end_class_session - xoa QR, dong moi tram
    DaXong --> [*]
```

**Bằng chứng:**
- Web giảng viên chuẩn hóa danh sách và lịch rồi gọi `create_class_atomic`. RPC xác thực giảng viên, chèn lớp, gắn học viên và tạo các buổi ở trạng thái `chua-bat-dau` trong cùng giao dịch. Sau khi thành công, Web dùng ba nhóm dữ liệu trả về để hiển thị lớp. [Hợp đồng RPC](API_CONTRACTS.md)
- Chuyển trạng thái buổi & đóng trạm: `20261126000200_rpc-giang-vien.sql:10-175`.
- Mở/đóng từng trạm & heartbeat 15 giây (ngưỡng online 30 giây): `handlers.ts:280-374, 449-494, 797-817`, `station-api.js:67, 110-120`.
- *Rủi ro giả thuyết chưa kiểm chứng (`INV-02`, `INV-06` ở `BACKLOG.md`):* `handleOpen` đọc `class_sessions` rồi `POST stations` trong 2 request rời (race với `end_class_session`); `stationToken` chỉ sống trong RAM nên reload trình duyệt làm mất credential trong khi trạm cũ vẫn giữ `closed_at IS NULL`.

---

## 2. Luồng Gửi kết quả tại Trạm (`AS-IS` tại `668b7ce`)

```mermaid
sequenceDiagram
    autonumber
    participant App as App Tram - station-remote.js
    participant Edge as Edge Function - handlers.ts
    participant DB as PostgreSQL - PostgREST service_role

    App->>Edge: POST /station/results (Bearer stationToken, studentId, isTest, result)
    Edge->>DB: GET stations + class_sessions by token_hash
    alt Token khong khop / closed_at != null / session != dang-dien-ra
        Edge-->>App: 401 station_closed
    else Tram hop le tai thoi diem doc
        Edge->>Edge: Kiem tra 2 lop kich thuoc Edge (HTTP <= 64 KiB, result/payload <= 64 KiB), JSON, UUID, outcome
        Edge->>DB: GET students (kiem tra thuoc class_id, KHONG check merged_into)
        Edge->>DB: GET turn_results by result.id (pre-check trung UUID)
        alt Da co cung class_session_id (KHONG check student_id / payload)
            Edge->>DB: PATCH stations (last_seen_at, current_student_id=null)
            Edge-->>App: 200 duplicate=true (dung include_in_research trong DB)
        else Da co nhung khac class_session_id
            Edge-->>App: 409 result_id_conflict
        else Chua ton tai
            Edge->>DB: POST rpc/has_research_consent(student_id)
            Note over Edge,DB: GAP AS-IS: Doc consent va xac thuc buoi nam NGOAI transaction ghi
            Edge->>DB: POST turn_results (DB CHECK jsonb::text <= 65536 -> 23514)
            alt Tranh chap dong thoi cham khoa chinh (SQLSTATE 23505 / HTTP 409)
                Note over Edge,DB: GAP AS-IS: Tra 200 mu voi includeInResearch cuc bo, KHONG doc lai DB & KHONG PATCH stations
                Edge-->>App: 200 duplicate=true
            else Chen thanh cong
                Edge->>DB: PATCH stations (last_seen_at, current_student_id=null)
                Edge-->>App: 201 id, includeInResearch
            end
        end
    end
```

**Ghi chú đối chiếu nguồn (`handlers.ts:621-791`):**
- **3 lớp kích thước tách biệt:** (1) HTTP `Content-Length > 1 MiB` (`:628-635`) + raw HTTP body `> 65536` bytes (`:637-640`); (2) `JSON.stringify(resultObj)` (`:665-668`) & `JSON.stringify(payload)` (`:743-745`) `> 65536` bytes; (3) DB `CHECK (octet_length(payload::text) <= 65536)` → SQLSTATE `23514` (`:779-781` → `413`).
- **2 nhánh duplicate UUID (`AS-IS`):** Pre-check (`:686-714`) chỉ so sánh `class_session_id` (không kiểm tra `student_id` hay payload). Nhánh race **`SQLSTATE 23505`** (`:775-778`) trả thẳng `200` bằng cờ `includeInResearch` cục bộ mà không đọc lại bản ghi thắng cuộc trong DB và không `PATCH stations` (khớp `BACKEND_ARCHITECTURE.md` mục 4.1 và `API_CONTRACTS.md` mục 1).
- **Race condition đóng buổi & rút đồng ý:** vì các bước 2, 4, 5, 6, 7, 8 là HTTP PostgREST rời, `end_class_session` hoặc `withdraw_consent` có thể xen ngang trước bước 7 (mới ở trạng thái `REPORTED` ở Đ2A/Đ2B trên Codex Cloud).

---

## 3. Luồng Đồng ý Nghiên cứu (Consent) & Xuất Dữ liệu (`AS-IS`)

```mermaid
sequenceDiagram
    autonumber
    participant Web as Web Giang vien - D8 / D6
    participant PGRST as PostgREST - JWT authenticated
    participant DB as PostgreSQL - RLS + RPC

    Note over Web,DB: Luong A: Ghi nhan phieu dong y (D8 - AS-IS chua qua RPC)
    Web->>PGRST: UPSERT consents (adult_on hoac school_on+parent_on, withdrawn_at=null)
    PGRST->>DB: Kiem tra RLS consents_all_own (KHONG khoa students)
    DB-->>PGRST: OK
    PGRST-->>Web: OK

    Note over Web,DB: Luong B: Rut dong y (D8 - Co khoa FOR UPDATE tren students)
    Web->>PGRST: RPC withdraw_consent(p_student_id)
    PGRST->>DB: Kiem tra not_owner + FOR UPDATE students
    DB->>DB: UPSERT consents.withdrawn_at = now()
    DB->>DB: DELETE turn_results WHERE student_id AND include_in_research = true
    DB-->>PGRST: void
    PGRST-->>Web: void (luu y: cung xoa dong chung bang khoi export luyen tap)

    Note over Web,DB: Luong C: Xuat CSV (D6)
    Web->>PGRST: RPC export_practice_rows(p_class_id)
    PGRST->>DB: Thuc thi export_practice_rows (under18 -> display_name=null)
    DB-->>PGRST: Bang ket qua luyen tap
    PGRST-->>Web: 1 dong / HV chinh thuc
    Web->>PGRST: RPC export_research_rows(p_class_id)
    PGRST->>DB: Loc lop thi diem + include_in_research=true + has_research_consent=true
    DB-->>PGRST: Bang gia danh tat dinh (pseudonymous participant_ref)
    PGRST-->>Web: Du lieu CSV nghien cuu gia danh
```

**Bằng chứng:**
- Ghi phiếu D8: `web/instructor/js/api-supabase.js:1362-1388` (lưu ý: ghi `withdrawn_at: null`, có thể vô tình cấp lại đồng ý; chuyển sang RPC có khóa mới ở trạng thái `REPORTED` ở Đ2B).
- Rút đồng ý & xuất CSV: `20261126000200_rpc-giang-vien.sql:401-627` (`participant_ref` là mã giả danh tất định 10 hex đầu SHA-256, không khẳng định ẩn danh hoàn toàn — xem `SECURITY.md` mục 1.2).

---

## 4. Luồng Đồng bộ Offline & Hàng đợi Kết quả

Trên handoff, queue gửi với session, UUID và học viên của mục gốc. ACK xác nhận cùng UUID trước khi bỏ mục khỏi hàng đợi. Lỗi vĩnh viễn từng mục được ghi bền thành metadata trên chính mục đó, rồi lượt hợp lệ phía sau tiếp tục. Lỗi mạng hoặc dịch vụ giữ thứ tự và áp dụng backoff. Khi đọc queue lỗi, người dùng có thể thử lại. Lựa chọn xác nhận thoát đóng trạm và giữ queue tại máy. Sơ đồ dưới đây ghi lại baseline `668b7ce`. [ADR Đ4](../adr/0006-offline-queue-strategy.md)

```mermaid
sequenceDiagram
    autonumber
    participant C4 as Man C4/C5 - station-api.js
    participant Remote as station-remote.js
    participant Store as core/storage.js - first-aide-db
    participant Edge as Edge Function - station

    C4->>Remote: sendResult(studentId, isTest, result)
    Remote->>Remote: ensureResultUuid(result.id)
    Remote->>Edge: POST /station/results
    alt 200 hoac 201
        Edge-->>Remote: Thanh cong (hoac trung UUID)
        Remote-->>C4: ok=true, queued=false
    else Mat mang / 5xx / 401 / 429 hoac mat stationToken
        Remote->>Store: enqueueResult -> ghi station_pending_queue_v1 (IDB -> localStorage -> RAM)
        Note over Remote,Store: GAP AS-IS: storage.js:223 tra true ca khi chi ghi RAM; queue loc theo classId
        Remote-->>C4: ok=false, queued=true, pendingCount
    else Loi 4xx vinh vien (400 / 404 / 409 / 413)
        Remote-->>C4: ok=false, queued=false (KHONG xep vao hang doi khi gui truc tiep)
    end

    Note over C4,Edge: Khi co mang tro lai / mo lai tram
    C4->>Remote: flushQueue(classId)
    Remote->>Store: Doc danh sach hang doi FIFO
    loop Tung phan tu khop classId
        Remote->>Edge: POST /station/results (cung UUID goc)
        alt 200 hoac 201
            Remote->>Remote: Xoa khoi hang doi
        else Bat ky loi nao khac (mang / 5xx / 401 / 4xx vinh vien)
            Remote->>Remote: Dung toan bo vong lap (abort) -> head-of-line blocking neu la 4xx vinh vien
        end
    end
    Remote->>Store: Ghi lai phan tu con lai
```

**Hạn chế & Rủi ro trong baseline `668b7ce` (xem thêm `INV-06`, `INV-08` ở `BACKLOG.md`):**
- `station-remote.js:205-213, 444-513`: hàng đợi lọc theo `classId` thay vì `sessionId` (nguy cơ gửi nhầm lượt tập sang buổi kiểm tra mới cùng lớp), chưa tuần tự hóa Web Locks, và `flushQueue` dừng toàn bộ vòng lặp khi gặp lỗi vĩnh viễn (`400`/`404`/`409`/`413`) gây **head-of-line blocking** cho mọi lượt hợp lệ đứng sau.
- Lượt thuộc buổi đã đóng (`401 station_closed`) hoặc thiết bị bị mất `stationToken` sau reload (`station-remote.js:133`) bị giữ kẹt trên thiết bị mà chưa có quy trình đối soát/thu hồi (`BE-P1-01`).
- `core/storage.js:223`: `return savedLocal || true;` trả `true` ngay cả khi cả IndexedDB lẫn localStorage đều lỗi và chỉ ghi được trên RAM.
- `station-api.js:1259-1265`: đổi học viên `"Không phải tôi"` chỉ cập nhật được khi lượt chưa gửi (`!prevRecord.synced`).
- *(Các sửa đổi lọc theo `sessionId`, Web Locks và xác nhận ghi bền mới ở trạng thái `REPORTED` ở Đ1 Hardening trên Codex Cloud).*


## F03 Teacher-approved Late Recovery

Owner JWT → đánh giá từng mirror → giảng viên chọn bằng chứng và lý do → ghi hold bền trên máy → RPC review → kiểm ACK theo UUID/fingerprint/disposition → lưu receipt. Queue gốc được giữ. Mất ACK hoặc lưu lỗi tiếp tục đối soát trên profile cũ. [Contract và biên thời gian](OFFLINE_RECOVERY.md)
