# Báo cáo kiểm tra tích hợp Backend Đ1 (`be/tich-hop`)

Ngày thực hiện: 26/11/2026  
Nhánh tích hợp: `be/tich-hop` (tách từ `plan/backend-d1`, **chưa push**, **chưa merge vào `main`**)  
Điều phối: Antigravity · Gemini 4 Carbon (`16-be-dieu-phoi.md`) cùng swarm 4 worker Gemini 4 Neon (Max) (`n1`..`n4`).

---

## 1. Tổng hợp các việc và nhánh đã gộp

| Thứ tự gộp | Nhánh | Người làm | Đề bài / Việc | Commit nhánh | Nội dung chính |
|---|---|---|---|---|---|
| 0 | `be/tich-hop` | Carbon | Việc 0 (`16-be-dieu-phoi.md`) | `3c7660c` | Khởi tạo `supabase/config.jsonc` (`project_id = "aidright-dev"`), thêm `.env*` vào `.gitignore`, chạy Supabase local bằng Docker, tạo `.env.local` (ngoài git) và 4 worktree `be-csdl`, `be-rpc`, `be-tram`, `be-web`. |
| 1 | `be/csdl` | `n1` (Neon Max) | Đề 17 · Việc 1 | `b2ce601` (gộp: `5bc62a8`) | 8 bảng `public` (`orgs`, `instructors`, `classes`, `students`, `class_sessions`, `stations`, `turn_results`, `consents`), partial unique index, giới hạn `payload <= 64 KB`, trigger chặn tuyệt đối `display_name` ở lớp `under18` (`under18_name_forbidden`), hàm `has_research_consent`, RLS cho cả 8 bảng, `supabase/seed.sql` (đọc mật khẩu qua GUC `app.seed_password` từ `SEED_PASSWORD`, không ghi cứng) và 39 assertion pgTAP. |
| 2 | `be/rpc` | `n2` (Neon Max) | Đề 18 · Việc 3 | `ea643f7` (gộp: `0435e42`) | 8 hàm RPC `security definer` (`set search_path = public`, kiểm tra chủ lớp `not_owner` ngay dòng đầu): `start_class_session`, `refresh_session_qr`, `end_class_session`, `live_session_view`, `resolve_temp_student`, `withdraw_consent`, `export_practice_rows`, `export_research_rows` cùng 63 assertion pgTAP. |
| 3 | `be/tram` | `n3` (Neon Max) | Đề 19 · Việc 4 | `e1ec7ba` (gộp: `b4c9c1c`) | Edge Function `supabase/functions/station/` (`index.ts`, `handlers.ts` với đủ 6 lệnh, chỉ dùng `service_role` từ biến môi trường, CORS đầy đủ), `station-remote.js` (hàng đợi kết quả lưu bền qua `core/storage.js`, chuẩn hoá UUID `SessionResult.id`), nối `station-api.js` ở chế độ `api=live` mà không sửa màn C1–C6, cập nhật `precache.json`. |
| 4 | `be/web` | `n4` (Neon Max) | Đề 20 · Việc 2 & 5 | `f523d67`, `69bce98` | `web/shared/api-config.js`, bundle ESM đơn tệp `web/instructor/vendor/supabase-js.mjs` (`@supabase/supabase-js@2.119.2`, không gọi CDN), `web/instructor/js/api-supabase.js` khớp chữ ký 19 hàm của bản fixture, chọn chế độ cuối `api.js`, đi tay Luồng 7 live và chụp D0, D2, D4, D6 ở `1440×900`. |

---

## 2. Kết quả kiểm thử tự động trên `be/tich-hop`

Sau mỗi bước gộp (`be/csdl` → `be/rpc` → `be/tram` → `be/web`) đều đã chạy `npx supabase@3.4.0 db reset`, nạp seed và chạy toàn bộ các bộ test:

| Bộ kiểm thử | Lệnh chạy | Kết quả | Chi tiết trọng tâm đã phủ |
|---|---|---|---|
| **CSDL & RLS (pgTAP 01)** | `npx supabase@3.4.0 test db` | **39/39 PASS** | `duoi-18-tu-choi-ten` (INSERT/UPDATE `students` và đổi `classes.under18` → `under18_name_forbidden`), `mot-buoi-dang-dien-ra`, partial unique trạm đang mở, giới hạn `payload <= 64 KB`, `dong-y-duoi-18-can-hai-phieu`, `rls-khong-doc-lop-nguoi-khac` (8 bảng), `anon-khong-doc-gi` (8 bảng trả 0 dòng). |
| **RPC giảng viên (pgTAP 02)** | `npx supabase@3.4.0 test db` | **63/63 PASS** (tổng **102/102 PASS**) | `qr-60-phut` (24 byte base64url, lưu SHA-256 hex), `doi-qr-vo-hieu-ma-cu`, `ket-thuc-dong-tram`, `khong-phai-chu-lop` (cả 8 hàm + `anon`), `ghep-ten-tam`, `rut-dong-y-xoa-du-lieu-nghien-cuu` (xoá dòng `include_in_research = true`, giữ bản ghi luyện tập), `xuat-duoi-18-khong-ten`, `trang-thai-truc-tuyen` (ngưỡng 30 giây). |
| **Thị giác máy tính (Vision)** | `cd web && npm test` | **14/14 PASS** | Toàn bộ test `web/vision/test/*.test.mjs` giữ nguyên không chạm. |
| **App & Chế độ trạm (Client + PWA)** | `cd web && npm run test:app` | **55/55 PASS** (1 suite tích hợp tự skip khi không đặt `SUPABASE_LOCAL_URL`) | Toàn bộ 51 test cũ Gói 0–6 + `mat-mang-vao-hang-doi`, `co-mang-gui-lai` (FIFO, idempotent 200/201), `qr-het-han-bao-loi-dung-chu` (`"Xin mã mới từ giảng viên..."`), thăm dò/chuyển số trạm ở chế độ live, kiểm tra `precache.json`. |
| **Edge Function `station` (Tích hợp live)** | `SUPABASE_LOCAL_URL=http://127.0.0.1:54321 node --test web/app/test/be-station-function.test.mjs` | **8/8 PASS** | CORS `OPTIONS`, `qr-het-han` (`410`), `qr-sai` (`404`), `trung-so-tram` (`409`), `ket-qua-gui-trung-khong-nhan-doi` (`201` rồi `200`, đúng 1 dòng DB), `nghien-cuu-can-dong-y`, `tram-ten-tam-duoi-18-chi-ma` (`422 under18_code_only`), `khong-luu-anh` (`413` khi > 64 KB), `ma-tram-sau-ket-thuc` (`401 station_closed`). |
| **Web giảng viên (Fixture + Supabase client)** | `cd web && npm run test:instructor` | **15/15 PASS** | 7 test cũ Gói 7 + `login-goi-auth`, `quen-mat-khau-goi-reset`, `bat-dau-buoi-goi-rpc`, `duoi-18-khong-gui-ten`, `xuat-csv-tu-rpc`, `che-do-mac-dinh-fixtures`, ghép tên tạm, phiếu đồng ý dưới 18 và kiểm chứng bundle ESM. |

---

## 3. Kết quả đi tay E2E Luồng 5, 6, 7 (Chrome Headless CDP + Supabase local + Edge Function `station`)

Chạy đồng thời 2 tab trình duyệt thật (Web Giảng viên `1440×900` với `?api=live` và Điện thoại Trạm `390×844` / `844×390` với `?frame=0&api=live`), 0 lỗi console, mọi buổi thử nghiệm đều bấm `"Kết thúc buổi"` sau khi chụp để vô hiệu mã QR/mã trạm và cuối cùng reset CSDL về trạng thái seed sạch:

1. **Luồng 7 (Web giảng viên — lớp thí điểm):**
   - Đăng nhập tại `D0` bằng tài khoản GoTrue (`gv1@aidright.test`) → `D2` hiển thị đúng các lớp của `gv1` qua RLS (`CTĐ-07`, `CLB-PTIT`, `THPT-A2`, ẩn hoàn toàn lớp của `gv2`) → tạo lớp thí điểm ở `D3` → bắt đầu buổi ở `D2.1` → điều hành trên `D4` (đổi mã QR mới, theo dõi trạm & học viên, kết thúc buổi) → xuất CSV bản ghi luyện tập (`export_practice_rows`) và dữ liệu nghiên cứu ẩn danh (`export_research_rows`) ở `D6`.
   - Ảnh chụp (`1440×900`):
     - `web/instructor/docs/backend/d0-dang-nhap-live.png`
     - `web/instructor/docs/backend/d2-danh-sach-lop-live.png`
     - `web/instructor/docs/backend/d4-buoi-hoc-live.png`
     - `web/instructor/docs/backend/d4-ket-qua-tu-tram-live.png`
     - `web/instructor/docs/backend/d6-xuat-live.png`

2. **Luồng 5 (Trạm — mở trạm, lượt tập `&fake=1`, đồng bộ <= 10 giây & mất mạng giữa lượt):**
   - Web mở `Buổi Tập` lớp `CTĐ-07` trên `D4` (chu kỳ làm mới thật 10 giây) → Điện thoại ở `C1` (`390×844`) nhập mã QR, chọn `Trạm 2` + PIN `2468` → qua `C2` → xoay ngang `844×390` vào `C3` tải đúng danh sách học viên từ `GET /station/roster` → chọn `"Phạm Dung"` → chạy `C4` với `&fake=1` → sang `C5` (`"Đã gửi về lớp"`, `"✓ ĐẠT"`) → màn `D4` trên Web tự động cập nhật thẻ `Trạm 2` (`Trực tuyến`) và ô `"Phạm Dung"` sang `"✓ Đạt"` sau ~7,6 giây (<= 10 giây).
   - **Mất mạng giữa lượt:** Chọn `"Đỗ Khánh"` vào `C4`, ngắt mạng giữa lượt tập → hoàn tất lượt tập, `C5` hiện `"Chờ gửi về lớp"`, `C3` hiện `"Mất mạng · 1 kết quả chờ gửi"` (hàng đợi lưu bền trong `core/storage.js`, trên `D4` chưa đổi) → bật mạng lại và đồng bộ hàng đợi → hàng đợi về `0` và ô `"Đỗ Khánh"` trên `D4` tự chuyển sang `"✓ Đạt"` trong vòng <= 10 giây.
   - Ảnh chụp:
     - `web/app/docs/backend/luong5-c2-thiet-lap-tram-live.png` (`390×844`)
     - `web/app/docs/backend/luong5-c3-chon-ten-live.png` (`844×390`)
     - `web/app/docs/backend/luong5-c4-luot-tap-fake-live.png` (`844×390`)
     - `web/app/docs/backend/luong5-c5-ket-qua-ngan-live.png` (`844×390`)
     - `web/app/docs/backend/luong5-c3-mat-mang-cho-gui-live.png` (`844×390`)

3. **Luồng 6 (Trạm — lượt kiểm tra nghiên cứu):**
   - Web bắt đầu buổi `"Kiểm tra sau"` của `CTĐ-07` → Điện thoại quét QR mới vào `C3` (`"Ai làm bài lượt này?"`), chọn `"Nguyễn An"`, hoàn tất lượt kiểm tra ở `C4` (`data-assessment="true"`) → sang `C5t` hiển thị đúng `"Đã ghi lại"` và `"Cảm ơn bạn. Màn này tự đóng sau ít giây."`, tuyệt đối không lộ điểm số, kết luận Đạt/Chưa đạt hay chỉ số nhịp ép.
   - Ảnh chụp:
     - `web/app/docs/backend/luong6-c5t-da-ghi-lai-live.png` (`844×390`)

---

## 4. Điểm điều chỉnh nhỏ & lệch ghi nhận so với kế hoạch / Figma

1. **`supabase/config.jsonc` thay cho `supabase/config.toml`:**
   - Bản `npx supabase@3.4.0 init` sinh định dạng cấu hình mới `supabase/config.jsonc` (thay cho `config.toml` của CLI v1/v2). Mọi lệnh `start`, `db reset`, `migration up --local`, `test db`, `functions serve` đều chạy trực tiếp trên `supabase/config.jsonc` với `project_id = "aidright-dev"`.
2. **Sửa 1 dòng lỗi DOM ở `web/instructor/js/screens/d4-buoi-hoc.js:147` và cờ `turnInProgress` trong `station-api.js`:**
   - Ở code Gói 7 cũ, `studentSection.replaceChildren(h2, grid, tempBanner)` truyền thẳng `null` khi lớp chưa có học viên tên tạm khiến trình duyệt tự ép kiểu thành chuỗi chữ `"null"` dưới lưới học viên khi tạo lớp mới ở Luồng 7. Đã đổi thành `...(tempBanner ? [tempBanner] : [])` (được điều phối duyệt trên bảng swarm #11).
   - Khi đi tay E2E kịch bản mất mạng → bật lại mạng (Việc 6), phát hiện `retrySyncPendingResults` và vòng `heartbeat` gửi lại `session.activeLearner.id` dù lượt tập đã kết thúc khiến `live_session_view` trên D4 hiện `"Đang tập"` trong 30 giây thay vì `"Đạt"` ngay sau khi xả hàng đợi. Đã thêm cờ `turnInProgress` trong `station-api.js` để `heartbeat` gửi `currentStudentId: null` ngay khi lượt tập đã kết thúc.
3. **Dòng chữ chú thích thời hạn QR trên màn D4 (`"Mã hết hạn sau 10 phút."`) so với hạn máy chủ 60 phút:**
   - Chữ trên giao diện D4 đang giữ nguyên văn theo Figma `83:573` (`"Quét bằng app để mở trạm. Mã hết hạn sau 10 phút."` — tuân thủ quy tắc không tự sửa chữ giao diện), trong khi kế hoạch backend đặt hạn token trên máy chủ là **60 phút** (giá trị tạm). Cần chốt thống nhất giữa thiết kế và backend trước đợt thí điểm.
4. **Cơ chế nạp `SEED_PASSWORD` cho `supabase/seed.sql`:**
   - Vì `supabase db reset` chạy `seed.sql` qua kết nối SQL thuần (không qua `psql` nên không có `\getenv`), `seed.sql` đọc mật khẩu từ biến phiên Postgres `current_setting('app.seed_password', true)`. Nếu không đặt (mặc định khi `db reset`), mật khẩu `gv1@aidright.test` và `gv2@aidright.test` được sinh ngẫu nhiên 24 byte an toàn (không có mật khẩu cứng trong repo); khi phát triển trên máy, truyền `SET app.seed_password` từ `SEED_PASSWORD` trong `.env.local`.
5. **`classes.station_count` (1–6) cho lớp đối chứng:**
   - Hợp đồng bảng `classes` quy định `station_count smallint` trong miền `1–6` (khác `fixtures.js` nơi lớp đối chứng mẫu `ctd-08` để `stationCount: 0`). Lớp đối chứng vẫn dùng máy trạm để thu 3 bài kiểm tra (trước, sau, sau 2 tuần) nên giữ ràng buộc `1–6` theo hợp đồng CSDL là hợp lý.

---

## 5. Câu hỏi còn mở (chờ nhóm / chủ dự án quyết định)

1. **Dự án Supabase thật trên mây (`aidright-dev`, region `ap-southeast-1`) và SMTP quên mật khẩu:** chưa tạo theo đúng ràng buộc Đ1; chờ chủ dự án khởi tạo, cấu hình SMTP và tạo tay tài khoản giảng viên cho 2 đơn vị thí điểm.
2. **Thời hạn mã QR (10 phút trên chữ Figma D4 hay 60 phút trong hợp đồng RPC) và ngưỡng trực tuyến 30 giây:** hiện là giá trị tạm trên backend, cần chốt chính thức trong spec để đồng bộ câu chữ trên màn D4 nếu giữ 60 phút.
3. **Quy tắc xoá dữ liệu nghiên cứu khi rút đồng ý (`withdraw_consent`):** hiện xoá vĩnh viễn mọi dòng `turn_results` có `include_in_research = true` và giữ lại danh sách/bản ghi luyện tập của lớp theo Thông tư 19; chờ nhóm nghiên cứu xác nhận lần cuối trước thí điểm tháng 3/2027.
4. **Chính sách đọc bảng `orgs`:** hiện RLS giới hạn giảng viên chỉ đọc đơn vị của chính mình (`instructors.org_id = orgs.id`); nếu sau này một giảng viên dạy cho nhiều đơn vị thì cần mở rộng bảng liên kết hoặc policy `orgs`.

---

## 6. Cập nhật sau review (Claude)

- Hạn mã QR đổi từ 60 phút về **10 phút** cho khớp chữ Figma D4 `83:573` ("Mã hết hạn sau 10 phút."). Sửa `start_class_session` và `refresh_session_qr` trong `20261126000200_rpc-giang-vien.sql`, test `qr-10-phut` và `doi-qr-vo-hieu-ma-cu`. Câu hỏi mở số 2 chỉ còn ngưỡng trực tuyến 30 giây.
- Chạy lại pgTAP: 01 là 39/39, 02 là 70/70.
