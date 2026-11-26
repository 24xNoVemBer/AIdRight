# Bàn giao phần app và backend (26/11/2026)

Người bàn giao chuyển sang làm phần AI (thị giác máy, module). Vinh nhận tiếp phần app, web giảng viên và backend. File này ghi lại đã làm gì, chạy thế nào và việc tiếp theo là gì.

Luật làm việc trong repo vẫn theo [AGENTS.md](../AGENTS.md): Figma và spec là nguồn sự thật, chỉ làm màn Đ1, không commit thẳng lên `main`.

## 1. Đã có gì trên `main`

| Phần | Ở đâu | Trạng thái |
|---|---|---|
| App học viên (PWA, tiếng Việt) | `web/app/` | Đủ 103 trạng thái màn Đ1: mở đầu và Trang chủ (A0–A3), module và kỹ năng (A1), chuẩn bị và phiên tập (B1–B7), chế độ trạm (C1–C6). Có ảnh minh hoạ Figma, chạy được ngoại tuyến. |
| Web giảng viên | `web/instructor/` | Đủ các màn D0–D8 Đ1, màn 1440×900. |
| Thị giác máy | `web/vision/` | Han phụ trách. App chỉ đọc hợp đồng JSON trong `web/vision/README.md`, **không sửa** thư mục này. |
| Backend | `supabase/` | Supabase: 8 bảng và RLS, 8 hàm RPC cho giảng viên, Edge Function `station` cho máy trạm. **Mới chạy trên máy**, chưa có dự án trên mây. |

Lịch sử theo PR: [#9 giao diện Đ1](https://github.com/24xNoVemBer/AIdRight/pull/9), [#10 sửa vặt](https://github.com/24xNoVemBer/AIdRight/pull/10), [#11 backend](https://github.com/24xNoVemBer/AIdRight/pull/11).

## 2. Chạy thử trên máy

Cần: Node 24, Python 3, Docker (cho backend).

**Giao diện với dữ liệu mẫu** (mặc định, không cần backend):

```powershell
python web/serve.py 8126 .
```

- Danh mục mọi màn: http://localhost:8126/web/app/dev.html. Bấm từng dòng để mở đúng màn và trạng thái.
- Web giảng viên: http://localhost:8126/web/instructor/dev.html
- Trình duyệt chặn camera thì thêm `&fake=1` vào địa chỉ màn B4/B6/C4 để chạy phiên tập giả.

**Với backend Supabase trên máy:**

```powershell
npx supabase@3.4.0 start
```

- Lệnh in ra URL và khoá. Ghi vào `.env.local` (đã nằm trong `.gitignore`, không commit).
- Thêm `?api=live` vào địa chỉ app hoặc web để dùng máy chủ thay cho dữ liệu mẫu.
- Hai giảng viên mẫu là `gv1@aidright.test` và `gv2@aidright.test`. Mật khẩu đặt qua `SEED_PASSWORD` trước khi chạy `npx supabase@3.4.0 db reset`, xem đầu `supabase/seed.sql`.
- Edge Function: `npx supabase@3.4.0 functions serve station`.
- Tắt: `npx supabase@3.4.0 stop`.

**Test:**

```powershell
cd web; npm test; npm run test:app; npm run test:instructor
```

- Kết quả lúc bàn giao: vision 14/14, app 55/55, web giảng viên 15/15.
- Test cơ sở dữ liệu (pgTAP): `npx supabase@3.4.0 test db`. Lúc bàn giao: 39/39 và 70/70.
- Test tích hợp của Edge Function chỉ chạy khi có biến `SUPABASE_LOCAL_URL`, không có thì tự bỏ qua.
- Sau khi thêm hoặc đổi file trong `web/app`, chạy `node web/app/tools/precache.mjs` để cập nhật danh sách ngoại tuyến, không thì test `app-shell` báo lỗi.

## 3. Tài liệu cần đọc

| File | Để làm gì |
|---|---|
| `docs/specs/2026-11-14-ui-ux-mvp-design.md` | Spec màn hình, mục 5 là UI/UX |
| `docs/plans/2026-11-26-backend-d1.md` | Kế hoạch backend và **hợp đồng dữ liệu** (bảng, RPC, lệnh của trạm) |
| `docs/backend-d1-check.md` | Báo cáo kiểm tra backend, luồng 5–7 đã đi tay |
| `docs/review-notes-d1.md` | Ghi chú review từng gói giao diện, gồm các câu chữ agent tự viết |
| `docs/agent-tasks/` | Đề bài đã giao cho agent (01–20) và quy ước chung `quy-uoc-goi-man.md` |
| `web/app/docs/`, `web/instructor/docs/` | Ảnh chụp từng màn và bảng đối chiếu với Figma |

## 4. Việc tiếp theo

### 4.1 Đưa lên mạng (ưu tiên)

Chưa làm bước này thì giảng viên và máy trạm chưa dùng thật được.

1. Tạo dự án Supabase trên mây, region Singapore (`ap-southeast-1`). Đưa migration lên bằng `npx supabase@3.4.0 link` rồi `db push`, và deploy function `station`.
2. Đặt khoá `service_role` làm secret của function. Khoá này **không bao giờ** được vào repo hay vào trình duyệt.
3. Đổi URL và khoá publishable trong `web/shared/api-config.js`. Hiện file này trỏ tới Supabase trên máy.
4. Chọn nơi host tĩnh có HTTPS (Cloudflare Pages, Vercel hoặc GitHub Pages), vì app là PWA và cần camera.
5. Cấu hình SMTP để email quên mật khẩu gửi được. Tạo tay tài khoản giảng viên cho 2 đơn vị thí điểm.
6. Thử lại luồng 5, 6, 7 trên điện thoại thật.

### 4.2 Test trên điện thoại

Chưa có danh sách lỗi từ lần test điện thoại. Nên test trên bản đã đưa lên mạng ở mục 4.1, rồi sửa theo từng nhóm màn, mỗi nhóm một PR.

### 4.3 Chờ nhóm quyết

- **Chế độ nguy hiểm C4:** trong bài kiểm tra ở trạm, gặp lỗi nguy hiểm thì dừng để sửa, hay chỉ ghi lại rồi cho làm tiếp. Chờ cố vấn y tế. Cờ `STATION_TEST_DANGER_MODE` trong `web/app/js/screens/goi6/station-api.js`.
- **Khoảng 15 câu chữ do agent tự viết** vì Figma/spec chưa có. Danh sách ở `docs/review-notes-d1.md`.
- **Các bước tự xác nhận:** cần Han xác nhận vision có hỗ trợ không.
- **Rút đồng ý:** hiện chỉ xoá dữ liệu nghiên cứu (`include_in_research = true`), giữ bản ghi luyện tập cho hồ sơ Thông tư 19. Cần nhóm nghiên cứu xác nhận.
- **Ngưỡng 30 giây** để coi một trạm là mất kết nối: giá trị tạm, spec chưa ghi.
- **Hai thẻ kỹ năng cầm máu** chưa có ảnh trong Figma nên vẫn dùng hình cũ.

### 4.4 Đợt 2

Các màn ghi "(Đ2)" trong spec, ví dụ Trang chủ "đến hạn ôn", web giảng viên Tổng quan, Ôn lại và Tổ chức. Làm sau đợt thí điểm.

## 5. Lưu ý

- Mã nội bộ vẫn mang tên cũ (`first-aide-db`, cache `first-aide-app-*`, `first-aide-vision-v1`). **Đừng đổi**, đổi thì máy đã cài mất dữ liệu và mô hình đã tải.
- Không đưa video `kill_test_1/clips*` hay ảnh nền camera mẫu trong Figma (có mặt người thật) vào app.
- Lớp dưới 18 tuổi chỉ lưu mã số. Cơ sở dữ liệu đã có trigger chặn, nhưng phía giao diện cũng không được gửi tên lên.
- Mỗi lần merge, `web/app/precache.json` hay bị xung đột. Lấy bản nào cũng được, rồi chạy lại `node web/app/tools/precache.mjs`.
