# Tổng quan Kiến trúc Hệ thống — AIdRight (`SYSTEM_OVERVIEW.md`)

**Audit baseline source code:** Commit `668b7ce` (`main`, Baseline Backend Đ1). Xem `docs/CURRENT_STATE.md` mục 0 để đối chiếu `Current HEAD`, `Working tree status` và phạm vi kiểm chứng hiện tại.  
**Nguyên tắc:** Tài liệu này mô tả kiến trúc **AS-IS** đang tồn tại trong source code baseline. Mọi cải tiến chỉ có trong báo cáo Codex Cloud được gắn nhãn **`REPORTED`** ở mục riêng và không được trình bày như code đã triển khai.

---

## 1. Kiến trúc tổng thể (`AS-IS`)

AIdRight gồm 4 thành phần chính vận hành theo định hướng **privacy-by-design** (video và ảnh xử lý cục bộ trên thiết bị, không gửi lên máy chủ):

1. **App học viên (PWA — `web/app/`):**
   - Chạy trên trình duyệt điện thoại, hỗ trợ offline bằng Service Worker (`web/app/sw.js`, cache app theo version `precache.json` `first-aide-app-*`, cache riêng MediaPipe/model `first-aide-vision-v1`) và lớp lưu trữ bền `web/app/js/core/storage.js` (`IndexedDB first-aide-db` → dự phòng `localStorage` → bộ nhớ phiên).
   - **Chế độ tự tập (Khu A–B):** lưu hoàn toàn trên thiết bị qua `web/app/js/core/store.js`, **không gọi backend**.
   - **Chế độ trạm lớp học (Khu C):** giao tiếp với backend thông qua `web/app/js/screens/goi6/station-api.js` → `station-remote.js` khi `getApiMode() === "live"` (`web/shared/api-config.js:90-103`). Mặc định chạy `fixtures`.
2. **Thị giác máy tính trên trình duyệt (`web/vision/`, chỉ đọc — Han phụ trách):**
   - Chạy MediaPipe Pose + xử lý tín hiệu 1–3 Hz (`signal.js`, `rate.js`, `pose.js`) ngay trên máy; phát JSON frame ~15 Hz cho app (`web/vision/README.md`).
3. **Web giảng viên (`web/instructor/`):**
   - Giao diện 1440×900 (màn D0–D8), đóng gói sẵn ESM `@supabase/supabase-js@2.119.2` (`web/instructor/vendor/supabase-js.mjs`, không gọi CDN).
   - Chế độ `live` dùng `web/instructor/js/api-supabase.js` gọi Supabase Auth (email/mật khẩu), PostgREST (có RLS) và 8 PostgreSQL RPC `SECURITY DEFINER`.
4. **Backend Supabase (`supabase/`):**
   - **PostgreSQL 17** (`supabase/config.jsonc:48`): 8 bảng `public`, 2 trigger `SECURITY DEFINER` chặn `display_name` ở lớp `under18`, hàm helper `has_research_consent`, RLS trên cả 8 bảng, 8 hàm RPC giảng viên.
   - **Supabase Auth (GoTrue):** xác thực giảng viên (tài khoản tạo tay, không có màn tự đăng ký UI).
   - **Edge Function `station` (Deno 2 — `supabase/functions/station/`):** cổng duy nhất cho máy trạm (máy trạm không có tài khoản Supabase Auth; `verify_jwt: false` trong `supabase/config.jsonc:469-471`). Dùng `SUPABASE_SERVICE_ROLE_KEY` ở server-side để truy cập PostgREST.

```mermaid
flowchart LR
    subgraph Device["Thiết bị học viên / Máy trạm (Trình duyệt PWA)"]
        CAM["Camera thiết bị (Local Only)"] --> VIS["web/vision (MediaPipe + FFT/Peak)"]
        VIS -->|"JSON ~15 Hz (không gửi video)"| APP["web/app (Khu A-B Tự tập & Khu C Trạm)"]
        APP --> IDB["core/storage.js (IndexedDB first-aide-db)"]
        APP -->|"Khu C live: Bearer stationToken"| SR["station-remote.js + Hàng đợi FIFO"]
    end

    subgraph InstructorBrowser["Trình duyệt Giảng viên (1440x900)"]
        WEB["web/instructor (Màn D0-D8)"] --> SUPAJS["api-supabase.js (supabase-js ESM)"]
    end

    subgraph Supabase["Supabase Backend (Local HTTP ở 668b7ce / HTTPS Staging-Prod)"]
        AUTH["Supabase Auth (GoTrue)"]
        PGRST["PostgREST API (RLS + JWT)"]
        EDGE["Edge Function: station (Deno, verify_jwt=false)"]
        PG[("PostgreSQL 17: 8 bảng, Triggers, RLS, 8 RPC")]

        AUTH -.->|"JWT authenticated"| PGRST
        PGRST --> PG
        EDGE -->|"service_role qua PostgREST"| PG
    end

    SUPAJS -->|"Email + Mật khẩu"| AUTH
    SUPAJS -->|"JWT: CRUD bảng + 8 RPC"| PGRST
    SR -->|"HTTP local (AS-IS) / HTTPS Staging-Prod · JSON <= 64 KiB"| EDGE
```

---

## 2. Ranh giới Dữ liệu, Giao thức & Cô lập Đặc quyền (`AS-IS`)

| Ranh giới | Cơ chế hiện tại trong baseline `668b7ce` | Bằng chứng |
|---|---|---|
| **Zero media egress vs 3 lớp giới hạn kích thước** | **Kiến trúc:** camera chỉ nối tới `web/vision/pose.js`, không tải ảnh/video lên server. **Lớp phòng vệ kích thước (defense-in-depth, không tự chứng minh zero media egress):** HTTP request (`Content-Length > 1 MiB` / raw body `> 64 KiB`), JS `resultObj` & stripped `payload` (`> 64 KiB`), và DB `CHECK (octet_length(payload::text) <= 65536)` | `web/vision/README.md`, `handlers.ts:17,628-640,665-668,743-745`, `000100_lop-hoc.sql:109` |
| **Giảm thiểu định danh `under18` & Giả danh nghiên cứu** | Lớp `under18 = true` không lưu `display_name` (không phải "zero personal data"); xuất nghiên cứu dùng mã **giả danh tất định (`pseudonymous`)** `participant_ref` (10 hex đầu SHA-256, không khẳng định "ẩn danh hoàn toàn") | `000100_lop-hoc.sql:129-183`, `000200_rpc-giang-vien.sql:592`, `SECURITY.md` mục 1.2 |
| **Cách ly quyền `service_role`** | Trình duyệt chỉ chứa `SUPABASE_URL` và `SUPABASE_PUBLISHABLE_KEY`; chỉ Edge Function đọc `Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")` | `web/shared/api-config.js:6-7`, `supabase/functions/station/index.ts:28-29` |
| **Cách ly dữ liệu theo giảng viên** | `ENABLE ROW LEVEL SECURITY` trên 8 bảng theo `instructor_id = auth.uid()` và kiểm tra `not_owner` ở đầu **8 RPC giảng viên** (không áp dụng cho triggers DML) | `000110_rls.sql`, `000200_rpc-giang-vien.sql`, `SECURITY.md` mục 1.4 |
| **Chế độ mặc định an toàn** | `getApiMode()` mặc định trả `"fixtures"`, chỉ gọi backend khi bật `?api=live` hoặc `localStorage["aidright.api"] === "live"` | `web/shared/api-config.js:90-103` |
| **Giao thức & Môi trường triển khai** | **AS-IS Local:** chạy qua **HTTP localhost** (`http://127.0.0.1:54321`, `tls.enabled = false`, `project_id = "aidright-dev"`). **Staging / Production (`PLANNED`, `OPS-01`..`OPS-04`):** bắt buộc **HTTPS** và tách biệt hoàn toàn credentials. | `supabase/config.jsonc:7,12,32`, `web/shared/api-config.js:6`, `BACKLOG.md` |

---

## 3. Khoảng cách Kiến trúc đã được báo cáo (`REPORTED — Codex Cloud`)

Các thay đổi kiến trúc sau **chỉ mới được báo cáo ở Codex Cloud** và **chưa tồn tại trong workspace `668b7ce`**:
- **Đ1 Hardening (`REPORTED`):** Thu hồi quyền mức bảng `TRUNCATE`/`REFERENCES`/`TRIGGER` và giới hạn cột `INSERT` trên `class_sessions`; bổ sung validator `result-schema.ts` và kiểm tra `sessionId` tại Edge Function; lọc hàng đợi offline theo `sessionId` + Web Locks + sửa `storage.js` báo lỗi ghi bền.
- **Đ2A (`REPORTED`):** Chuyển thao tác ghi `turn_results` từ PostgREST trực tiếp sang RPC `record_station_result` (`SECURITY INVOKER`, khóa `FOR SHARE` buổi học).
- **Đ2B (`REPORTED`):** Chuyển tính cờ `include_in_research` vào trong giao dịch RPC ghi (khóa buổi → học viên → trạm) và chuyển D8 ghi phiếu đồng ý từ upsert trực tiếp sang RPC khóa dòng `students` (`FOR UPDATE`).
