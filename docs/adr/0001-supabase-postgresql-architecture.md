# ADR-0001: Kiến trúc Supabase/PostgreSQL & Edge Function `station` cho máy trạm không tài khoản

- **Status:** `RECONSTRUCTED` · `AS-IS` (Baseline Backend Đ1 tại commit `668b7ce`)
- **Date:** 2026-11-26
- **Scope:** Kiến trúc backend tổng thể (`supabase/`, `web/shared/api-config.js`, `web/instructor/`, `web/app/js/screens/goi6/`)

---

## Context

AIdRight cần hỗ trợ 3 chế độ hoạt động trên cùng bộ sản phẩm MVP Đ1:
1. **Tự tập cá nhân trên PWA (Khu A, B):** chạy hoàn toàn offline trên thiết bị, xử lý camera/thị giác máy cục bộ (`web/vision/`), không cần tài khoản hay máy chủ.
2. **Web giảng viên (Khu D):** giảng viên của đơn vị thí điểm đăng nhập để tạo lớp, quản lý buổi học, phát mã QR, theo dõi trạm thời gian thực, quản lý phiếu đồng ý nghiên cứu và xuất CSV.
3. **Chế độ trạm lớp học trên PWA (Khu C):** điện thoại dùng chung đặt tại trạm (1–6 trạm/buổi). **Học viên không có tài khoản**; thiết bị chỉ quét mã QR của buổi học để tham gia và gửi kết quả số `SessionResult` (chính sách zero media egress; kết hợp 3 lớp giới hạn kích thước `<= 64 KiB` làm phòng vệ kích thước).

Ngoài ra, toàn bộ ứng dụng web và PWA cần giữ chế độ dữ liệu mẫu (`fixtures`, mặc định) song song với chế độ máy chủ thật (`live`) để bảo toàn bộ ảnh chụp UI Đ1 và test hiện có.

---

## Decision

### Đang thực thi (`AS-IS` tại `668b7ce`)

1. **Dùng Supabase làm nền tảng backend duy nhất** gồm PostgreSQL (8 bảng nghiệp vụ trong schema `public`), Supabase Auth (GoTrue), PostgREST và Supabase Edge Functions (Deno).
2. **Tách đôi mô hình truy cập theo tác nhân:**
   - **Web giảng viên (Khu D):** xác thực bằng Supabase Auth email + mật khẩu (`signInWithPassword`, `jwt_expiry = 3600s`, không có màn tự đăng ký UI), gọi trực tiếp PostgREST (qua RLS) và 8 hàm PostgreSQL RPC qua `@supabase/supabase-js@2.119.2` đóng gói nội bộ tại `web/instructor/vendor/supabase-js.mjs`.
   - **Máy trạm (Khu C):** không dùng Supabase Auth; toàn bộ 6 thao tác trạm (`/open`, `/roster`, `/heartbeat`, `/temp-students`, `/results`, `/close`) đi qua **một Supabase Edge Function duy nhất mang tên `station`** có cấu hình `verify_jwt: false`.
   - **Vòng đời credential máy trạm:** trạm gửi `qrToken` (24 byte base64url, hạn 10 phút) tới `POST /station/open` để đổi lấy `stationToken` (32 byte base64url). Máy chủ chỉ lưu mã băm SHA-256 hex (`class_sessions.qr_token_hash`, `stations.token_hash`). `stationToken` chỉ giữ trong biến bộ nhớ JS phiên chạy (`station-remote.js:133`), không lưu vào `localStorage`/`IndexedDB`.
3. **Cấu hình phía trình duyệt và chuyển chế độ `fixtures` / `live`:**
   - Tập trung tại `web/shared/api-config.js`, chỉ chứa `SUPABASE_URL` và `SUPABASE_PUBLISHABLE_KEY` (local `AS-IS` chạy qua **HTTP localhost** `http://127.0.0.1:54321`; Staging/Production bắt buộc **HTTPS**).
   - `getApiMode()` mặc định trả `"fixtures"`, chỉ bật `"live"` khi URL có `api=live` hoặc `localStorage["aidright.api"] === "live"`.
4. **Zero media egress vs 3 lớp giới hạn kích thước payload (`<= 64 KiB`):** toàn bộ xử lý camera giữ cục bộ trên trình duyệt (`web/vision/` — chính sách kiến trúc zero media egress); các lớp giới hạn kích thước ở Edge Function (`Content-Length > 1 MiB`, raw HTTP body `> 64 KiB`, JS `resultObj`/`payload` `> 64 KiB`) và `CHECK (octet_length(payload::text) <= 65536)` ở DB là lớp phòng vệ kích thước (defense-in-depth), **không tự nó bảo đảm zero media egress**.

### Đã báo cáo (`REPORTED — Codex Cloud`, chưa có trong workspace)

- Các đợt Đ1 Hardening, Đ2A, Đ2B-mini, Đ2B trên Codex Cloud giữ nguyên kiến trúc Supabase + Edge Function `station` này; chỉ tăng cường lớp validation, quyền bảng và chuyển một số thao tác ghi sang PostgreSQL RPC (xem ADR-0002, ADR-0004, ADR-0005).

---

## Alternatives

1. **Dùng Supabase Anonymous Auth cho máy trạm và cho phép gọi PostgREST trực tiếp qua RLS:**
   - Tránh phải viết Edge Function định tuyến 6 endpoint, nhưng làm tăng phức tạp quản lý bản ghi người dùng ẩn danh, gán claim trạm vào JWT và viết policy RLS phức tạp cho `stations`/`turn_results`. *(Lưu ý kỹ thuật: một JWT còn hạn **không** đồng nghĩa không thể thu hồi quyền truy cập — RLS/RPC vẫn có thể kiểm tra trạng thái `class_sessions.status` và `stations.closed_at` trong DB ở mỗi request; điểm đánh đổi thực sự là vẫn phải truy vấn DB để thu hồi tức thời thay vì dựa vào JWT stateless, đồng thời phải bảo vệ thêm bề mặt PostgREST cho trạm.)*
2. **Xây backend REST tùy biến độc lập (Node.js/Fastify hoặc Python/FastAPI + PostgreSQL tự quản lý):**
   - Toàn quyền kiểm soát transaction/connection pooling, nhưng phải tự dựng Auth, quên mật khẩu, quản lý mật khẩu, phân quyền và hạ tầng vận hành riêng — vượt quá quy mô đội ngũ MVP Đ1.
3. **Dùng Firebase (Firestore + Cloud Functions):**
   - Khó cưỡng chế các ràng buộc quan hệ chặt (partial unique index 1 buổi đang diễn ra/lớp, unique số trạm đang mở, khóa dòng `FOR UPDATE` giữa buổi/học viên/consent, truy vấn tổng hợp xuất CSV).

---

## Rationale

### `EVIDENCED`
- **Học viên không cần tài khoản & cần máy chủ nhỏ cho giảng viên:** `docs/specs/2026-11-14-huong-c-design.md:142` xác định MVP cần máy chủ nhỏ cho giảng viên đăng nhập xem lớp, còn học viên không cần tài khoản.
- **Tách luồng giảng viên (Auth + PostgREST/RPC) vs máy trạm (QR → `stationToken` qua Edge Function):** quy định trực tiếp trong `docs/plans/2026-11-26-backend-d1.md:7-13,102-116`.
- **Không gửi video/ảnh, chỉ lưu số liệu kết quả:** `docs/specs/2026-11-14-huong-c-design.md:140`, `docs/plans/2026-11-26-backend-d1.md:19`, cưỡng chế tại `20261126000100_lop-hoc.sql:108-109` và `handlers.ts:17,638,666`.
- **Giữ mặc định `fixtures`:** `docs/plans/2026-11-26-backend-d1.md:11` yêu cầu không phá vỡ danh mục màn, ảnh chụp và test UI Đ1 cũ.
- **Định hướng region Singapore (`ap-southeast-1`):** ghi tại `docs/plans/2026-11-26-backend-d1.md:26` (chưa triển khai Cloud thực tế).

### `INFERRED`
- Việc chọn PostgreSQL giúp tận dụng ràng buộc mức CSDL (`CHECK`, `UNIQUE`, partial unique index, trigger `under18_name_forbidden`, `FOR UPDATE`, `sha256` giả danh hóa `participant_ref`) thay vì chỉ dựa vào kiểm tra ở tầng ứng dụng.
- Giữ `stationToken` trong RAM phiên JS thay vì lưu bền giúp hạn chế lộ token dùng lại trên thiết bị dùng chung sau khi đóng tab/tải lại trang.

### `UNKNOWN`
- Lý do chọn Deno Edge Function gọi PostgREST qua HTTP (`createSupabaseRestClient` trong `handlers.ts:144-209`) thay vì kết nối PostgreSQL trực tiếp từ Edge Function không được ghi rõ trong tài liệu lịch sử; hệ quả trực tiếp là phát sinh bài toán đa yêu cầu rời rạc (xem ADR-0004).

---

## Consequences

### Tích cực
- Triển khai nhanh toàn bộ MVP Đ1 (Auth, 8 bảng, RLS, 8 RPC, 6 lệnh trạm) với hạ tầng local tái lập được bằng `npx supabase@3.4.0`.
- Thu hồi quyền máy trạm tức thời khi đóng trạm hoặc kết thúc buổi nhờ kiểm tra trạng thái `stations.closed_at` + `class_sessions.status` trong DB tại `authenticateStation` ở mỗi request.
- Giữ nguyên khả năng chạy offline cho tự tập (Khu A, B) và chế độ `fixtures` cho phát triển/kiểm thử UI.

### Đánh đổi
- Edge Function `station` sử dụng HTTP PostgREST từng bước khiến nghiệp vụ nhiều bước phải chuyển xuống PostgreSQL RPC mới đảm bảo tính nguyên tử.
- Mỗi lệnh trạm đều cần ít nhất 1 truy vấn `authenticateStation` kiểm tra `token_hash` + `class_sessions.status` trong DB.
- Tải lại trang app làm mất `stationToken` trong RAM; trạm phải quét QR mở lại để tiếp tục đồng bộ hàng đợi.

### Rủi ro còn tồn tại (`AS-IS` tại `668b7ce`)
- `supabase/config.jsonc:206` đang để `"enable_signup": true` (mặc định local), trái với yêu cầu không có tự đăng ký khi đưa lên môi trường thật.
- `web/shared/api-config.js:6-7` vẫn trỏ local (`http://127.0.0.1:54321`); chưa có dự án Supabase Cloud, SMTP quên mật khẩu hay cấu hình CORS giới hạn theo origin thật (hiện `handlers.ts:12` đang là `Access-Control-Allow-Origin: *`).
- `handleRoster` (`handlers.ts:429-431`) đang gọi `rpc/has_research_consent` theo mô hình N+1 trên từng học viên; `createClass` (`api-supabase.js:899-983`) vẫn là 3 lệnh PostgREST rời không bọc giao dịch.

---

## Evidence

- `supabase/config.jsonc:195-206, 468-472` (cấu hình Auth `jwt_expiry`, `enable_signup`, `functions.station.verify_jwt = false`)
- `supabase/migrations/20261126000100_lop-hoc.sql:4-124` (8 bảng `public` và các ràng buộc `CHECK`/partial unique index)
- `supabase/functions/station/index.ts:27-95` (định tuyến 6 lệnh và khởi tạo REST client với `SUPABASE_SERVICE_ROLE_KEY`)
- `supabase/functions/station/handlers.ts:11-18, 104-120, 144-274, 280-374, 429-431` (CORS, SHA-256, sinh token 32 byte, `authenticateStation`, `handleOpen`, N+1 roster)
- `web/shared/api-config.js:6-103` (cấu hình URL/publishable key và `getApiMode`)
- `web/app/js/screens/goi6/station-remote.js:133, 265-303` (giữ `stationToken` trong bộ nhớ phiên)
- `docs/plans/2026-11-26-backend-d1.md:5-28, 66-122`

---

## Open questions

1. **Owner / DevOps:** Khi dựng dự án Supabase Cloud (`ap-southeast-1`), cấu hình chính thức cho `enable_signup = false`, danh sách origin CORS cho Edge Function `station`, SMTP gửi email quên mật khẩu và rate limiting (chống brute-force `/station/open`) sẽ áp dụng thế nào?
2. **Owner / Kỹ thuật:** Ngưỡng trực tuyến trạm **30 giây** (`handlers.ts:18`, `20261126000200_rpc-giang-vien.sql:234`) là giá trị tạm — cần xác nhận giữ nguyên hay điều chỉnh sau thử nghiệm mạng thực tế tại trường/nhà máy.
3. **Kỹ thuật (P1):** Có gom `createClass` (3 lệnh PostgREST) sang 1 RPC nguyên tử và tối ưu N+1 `has_research_consent` trong `handleRoster` trước khi mở rộng quy mô lớp hay không?
