# AGENTS.md — AIdRight (First AIde)

Điểm vào quy tắc cố định cho mọi agent (Antigravity, Codex, Claude...) làm việc trong repo này.
**AIdRight** là app huấn luyện sơ cứu (bắt đầu từ CPR và cầm máu) bằng camera trên thiết bị, giao diện tiếng Việt, kèm chế độ trạm lớp học và web giảng viên trên Supabase.

> Tài liệu này là **entry point ngắn gọn**. Agent **chỉ đọc đúng tài liệu liên quan trực tiếp đến task hiện tại** theo bảng điều hướng bên dưới — **không mặc định nạp toàn bộ thư mục `docs/`** để tránh loãng ngữ cảnh; luôn đối chiếu source code thực tế thay vì đoán từ trí nhớ hay báo cáo cũ.

---

## 1. Tổng quan Repository

| Thư mục / File | Vai trò | Trạng thái quyền sửa |
|---|---|---|
| `web/app/` | PWA học viên: tự tập (A0–A3, B1–B7) và chế độ trạm (C1–C6), chạy offline | Được sửa theo scope được duyệt |
| `web/instructor/` | Web giảng viên (D0–D8, 1440×900), chế độ `fixtures` mặc định và `live` | Được sửa theo scope được duyệt |
| `web/shared/` | Cấu hình kết nối Supabase (`api-config.js`) — chỉ URL & publishable key | Được sửa theo scope được duyệt |
| `web/vision/` | Thị giác máy trên trình duyệt (Han phụ trách). Đọc hợp đồng tại `web/vision/README.md` | **CẤM SỬA** |
| `supabase/` | Migrations SQL, RLS, RPC PostgreSQL, Edge Function `station`, pgTAP tests, `seed.sql` | Được sửa theo scope được duyệt |
| `docs/` | Spec sản phẩm/UI, kiến trúc, ADR, chuẩn engineering, kế hoạch, báo cáo | Cập nhật đồng bộ khi đổi hệ thống |
| `kill_test_1/` | Thử nghiệm đo nhịp Python | **CẤM đọc/dùng/đóng gói** `clips*`, `clips_raw`, `clips_timed` |
| `design/screens.html` | Bộ màn cũ 12/11 (đã thay thế bởi Figma MVP) | Bỏ qua (lịch sử) |

---

## 2. Bản đồ tài liệu (Chỉ đọc đúng phần liên quan đến task)

| Khi task liên quan đến | Đọc file nào |
|---|---|
| Trạng thái thực tế, HEAD/baseline & checkpoint mới nhất | `docs/CURRENT_STATE.md` và bản bàn giao sang Codex Cloud `docs/reports/CODEX_CLOUD_HANDOFF.md` (xem thêm `docs/BAN-GIAO.md`, `docs/backend-d1-check.md`, `docs/reports/codex-cloud/` chỉ khi cần tra lịch sử) |
| Hàng đợi công việc ưu tiên & phụ thuộc (P0 → Đ2) | `docs/BACKLOG.md` |
| Phạm vi MVP (Đ1 vs Đ2) & luật nghiệp vụ | `docs/specs/MVP_SCOPE.md`, `docs/specs/BUSINESS_RULES.md` |
| Spec gốc sản phẩm & UI/UX chi tiết (chỉ đọc mục cần thiết) | `docs/specs/2026-11-14-huong-c-design.md`, `docs/specs/2026-11-14-ui-ux-mvp-design.md` |
| Kiến trúc hệ thống, backend, schema, data flow, API | `docs/architecture/SYSTEM_OVERVIEW.md`, `BACKEND_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `DATA_FLOW.md`, `API_CONTRACTS.md` |
| Quyết định kiến trúc đã tái dựng (ADR) | `docs/adr/README.md` (chỉ mở ADR có liên quan) |
| Quy trình, DoD, Test, Security, Code Review | `docs/engineering/AGENT_WORKFLOW.md`, `DEFINITION_OF_DONE.md`, `TESTING.md`, `SECURITY.md`, `CODE_REVIEW.md` |
| Mẫu đặc tả task, plan, bug, review, checkpoint, ADR | `docs/templates/` |

---

## 3. Nguồn sự thật & Quy tắc UI/UX Đ1 (bảo toàn từ thiết kế gốc)

1. **Figma file `0R6q7yDNWMyeBdWrxbrrhP`** (chỉ 3 trang dưới đây là nguồn thiết kế sản phẩm; dùng node ID để nhận diện nếu tên trang thay đổi):
   - `"Design system"` (`71:2`)
   - `"MVP – App (A · B · C)"` (`71:3`)
   - `"MVP – Web giảng viên"` (`71:6`)
   - Chỉ đọc qua MCP `figma` (`get_file_nodes`, `get_image` hoặc công cụ read-only tương đương). **Không** ghi/bình luận/đổi key Figma. Bỏ qua các trang lưu trữ, poster, lab thử nghiệm và `design/screens.html` khi triển khai UI sản phẩm.
2. **`docs/specs/2026-11-14-ui-ux-mvp-design.md`** (mục 5 là UI/UX). Spec và Figma lệch nhau thì **DỪNG LẠI HỎI**, không tự chọn.

**Ràng buộc giao diện bắt buộc (phạm vi Đ1 — bỏ mọi thứ ghi `(Đ2)`):**
- **Token & Font:** dùng đúng biến Figma (`color/text/primary`, `color/brand/cobalt`, `color/session/bg`, `space/16`, `radius/12`...), font `Be Vietnam Pro` (`App/*`, `Session/*`). Không màu tím, không emoji, không chuỗi 🔥, không thẻ chia sẻ kết quả.
- **Chữ giao diện:** lấy nguyên văn từ Figma/spec, đủ dấu tiếng Việt, đúng bảng từ ngữ mục 5.1 (ví dụ `"búp bê tập CPR"`, không viết `"manikin"`). Không thêm nội dung y khoa ngoài spec (phụ lục chuyên môn chờ cố vấn y tế).
- **Nút gọi 115:** nút tròn nổi 64, nền trắng, logo ống nghe đỏ + bóng thoại xám chữ thập đỏ, không chữ trên nút, nhãn SR `"Gọi 115"`, cách mép phải 16 và thanh tab 16, **chỉ có ở Trang chủ** (chừa đáy ~84), bấm mở hộp xác nhận `"Gọi 115 ngay bây giờ?"`, chỉ nút trong hộp mới gọi `tel:115`.
- **Màn phiên tập (ngang 844×390, nền tối):** giữ thanh trên; giữa màn chỉ vòng nhịp + **MỘT** lời nhắc (`✓`/`‖` chỉ khi đúng/tạm dừng); **không** hiện số lần ép hay số hơi thổi; cảnh báo hiện dải hổ phách trên viền tiến độ (dải ghi tên lỗi, chữ trắng ghi cách sửa, ẩn ngay khi sửa xong — không có trạng thái `"đã sửa"` cho cảnh báo); viền tiến độ 6px toàn chiều ngang chia 5 đoạn không chữ (bước 1–4 theo bước, ép tim theo chu kỳ và chỉ cập nhật xong chu kỳ); lỗi nguy hiểm phủ đỏ toàn màn (`"đã sửa"` chỉ dùng sau lỗi nguy hiểm); nền là camera thật + lớp tối 74% (**KHÔNG** dùng ảnh mẫu Figma có mặt người thật).
- **Trợ năng:** vùng chạm ≥ 44×44, tương phản chữ ≥ 4.5:1, mọi nút/biểu tượng có nhãn cho trình đọc màn hình.
- **Nghiệm thu UI:** liệt kê màn + component và chờ duyệt trước khi code; mỗi màn xong chụp đúng kích thước (`390×844` dọc hoặc `844×390` ngang), đối chiếu Figma và ghi điểm lệch.

---

## 4. Quy trình làm việc của Agent

Chi tiết tại `docs/engineering/AGENT_WORKFLOW.md` (áp dụng theo mức rủi ro):
- **Task rủi ro cao** (database, migration, RLS/quyền, RPC, Edge Function, concurrency, consent, API contract, kiến trúc): bắt buộc đủ 10 bước `Inspect → Diagnose → Specify → Plan → Owner Approval → Implement → Verify → Review → Owner Acceptance → Checkpoint` (kèm Independent Reviewer).
- **Task nhỏ / rủi ro thấp** (sửa chữ đã duyệt, tài liệu nhỏ, bug UI cô lập): dùng luồng rút gọn trong `AGENT_WORKFLOW.md`, vẫn phải verify trước khi báo xong.
- **Kỷ luật bắt buộc:**
  - Không mặc định báo cáo ngoài workspace (như Codex Cloud) là code đã tồn tại — luôn kiểm chứng bằng source code thực tế.
  - Bug tái hiện được phải có test-first và phân tích nguyên nhân gốc (RCA) trước khi sửa.
  - Không mở rộng scope, không xóa test hay làm yếu assertion, không tự đổi API contract.
  - Bảo toàn work-in-progress (WIP) giữa các phiên; lập **Progress Checkpoint** khi task bị ngắt/blocked và **Final Checkpoint** sau Owner Acceptance.
  - Cập nhật tài liệu liên quan theo **Doc Maintenance Matrix** trong `docs/engineering/AGENT_WORKFLOW.md` khi đổi backend.
  - Trả lời bằng tiếng Việt (giữ nguyên thuật ngữ kỹ thuật & identifier của code).

---

## 5. Lệnh kiểm thử thực tế (Local)

Chi tiết điều kiện môi trường, ranh giới local/staging/production và tách biệt Software Testing vs AI Evaluation tại `docs/engineering/TESTING.md`:

```powershell
# Chạy từ thư mục web/ (không cần Docker)
cd web
npm test                # Vision signal regression (web/vision/test/*.test.mjs)
npm run test:app        # App PWA + chế độ trạm client (tích hợp Edge tự skip nếu chưa đặt SUPABASE_LOCAL_URL)
npm run test:instructor # Web giảng viên (fixture + Supabase client mock)

# Chạy từ thư mục gốc repo (root)
node web/app/tools/precache.mjs   # Cập nhật precache manifest sau khi thêm/đổi file trong web/app/
npx supabase@3.4.0 test db        # pgTAP DB tests (cần Docker + Supabase local; lưu ý npx có thể tải package nếu chưa cache)
```

- Không báo test `PASS` khi chưa tự chạy; **test bắt buộc ở trạng thái `SKIPPED` hoặc `NOT RUN` không được coi là acceptance criteria đã đạt**.
- Không tự chạy `db reset` khi chưa xác minh đúng DB local thử nghiệm có thể hủy bỏ **và** chưa được Owner phê duyệt.
- Không đánh đồng `Local Verified` với `Staging Verified`, `Pilot-ready` hay `Production-ready` (`docs/engineering/DEFINITION_OF_DONE.md`).

---

## 6. Ràng buộc kỹ thuật & Bảo mật

Phân biệt rõ **chính sách bảo mật mục tiêu** với **cơ chế thực thi đã kiểm chứng** tại `docs/engineering/SECURITY.md`:
- **Zero media egress (chính sách kiến trúc) vs Giới hạn payload `<= 64 KiB` (`65536` bytes):** video/ảnh phải được xử lý cục bộ trên thiết bị và không bao giờ gửi lên server; giới hạn `<= 64 KiB` chỉ là lớp phòng vệ kích thước (defense-in-depth), không tự nó bảo đảm zero media egress.
- **Giảm thiểu định danh lớp dưới 18 tuổi (`under18 = true`):** tuyệt đối chỉ lưu/hiển thị mã số (`code`), `display_name` luôn `NULL` (không đồng nghĩa "zero personal data" vì mã gắn với lớp/trường/ngày tập vẫn có thể tái định danh ngoài hệ thống).
- **Bí mật & môi trường:** không đưa `service_role`, mã QR, mã trạm hay mật khẩu vào repo, log hay ảnh chụp; trình duyệt chỉ dùng URL + publishable key; không dùng production credentials ở local/test.
- **Toàn vẹn dữ liệu & phân quyền:** bảo toàn RLS 8 bảng, nguyên tắc đặc quyền tối thiểu, kiểm tra chủ lớp (`not_owner`), giao dịch/khóa hợp lý và UUID idempotency.
- **Mã nội bộ giữ nguyên:** không đổi tên `first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1` (đổi sẽ làm mất dữ liệu và mô hình đã tải trên thiết bị).

---

## 7. GitHub Protection & Ranh giới phê duyệt của Owner

- **GitHub Protection:** không commit thẳng lên `main`; chỉ thao tác trong workspace hiện tại; **mọi thao tác làm thay đổi Git history, branch, commit, merge, push, PR, GitHub Actions hoặc lệnh Git phá hủy đều bắt buộc có yêu cầu/phê duyệt tường minh của Owner**; luôn bảo toàn uncommitted changes (WIP).
- **Bắt buộc dừng xin Owner Approval trước khi:**
  - Triển khai thay đổi kiến trúc, migration, RLS, RPC, Edge Function hoặc API contract.
  - Chạy `db reset` hoặc thao tác phá hủy dữ liệu cục bộ.
  - Thay đổi chính sách consent, retention, xuất/xóa dữ liệu nghiên cứu hoặc quy trình y khoa.
  - Chốt nội dung y khoa hoặc câu chữ chưa có trong Figma/spec.
  - Cài/tải thêm dependency, công cụ CLI (kể cả qua `npx` nếu chưa có sẵn), skill, MCP server, kết nối staging/production hoặc deploy.
