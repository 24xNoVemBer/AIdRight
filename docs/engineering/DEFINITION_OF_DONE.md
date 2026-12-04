# Tiêu chí Hoàn thành — AIdRight (`DEFINITION_OF_DONE.md`)

Tài liệu xác định chuỗi mức độ trưởng thành (**Maturity Ladder**) và tiêu chí hoàn thành (**Definition of Done — DoD**) cho từng phân hệ của AIdRight. Mục tiêu là chặn việc đánh đồng code chạy cục bộ với khả năng triển khai thí điểm hoặc vận hành production.

---

## 1. Năm mức độ trưởng thành bắt buộc

```text
Implemented → Local Verified → Staging Verified → Pilot-ready → Production-ready
```

| Mức độ | Ý nghĩa | Điều kiện bắt buộc để đạt | Những gì KHÔNG được suy diễn |
|---|---|---|---|
| **1. `Implemented`** | Code, migration hoặc tài liệu đã tồn tại trong workspace theo đúng Spec & Plan được duyệt. | Hoàn thành viết code/docs đúng phạm vi file ownership; chưa hoàn tất đủ cổng kiểm thử bắt buộc hoặc mới chỉ chạy một phần test. | Không được gọi là đã kiểm chứng (`Verified`) hay sẵn sàng nghiệm thu cuối. |
| **2. `Local Verified`** | Đã được kiểm chứng đầy đủ trên môi trường cục bộ cho toàn bộ phạm vi thay đổi. | Toàn bộ test **bắt buộc** trong phạm vi task đều đã chạy trực tiếp và `PASS` (**0 test bắt buộc ở trạng thái `SKIPPED`, `NOT RUN` hoặc `BLOCKED`**); qua Independent Code Review (`CODE_REVIEW.md`); cập nhật đủ Doc Maintenance Matrix. | Không suy diễn là đã chạy ổn qua mạng thực/HTTPS, trên điện thoại thật, hay sẵn sàng thí điểm/production. |
| **3. `Staging Verified`** | Đã triển khai và xác minh trên môi trường Staging tách biệt hoàn toàn với Production. | Đạt `Local Verified` + deploy đồng bộ migration/Edge/web lên Staging (`ap-southeast-1`, **không dùng production credentials hay dữ liệu người dùng thật**); kiểm thử E2E luồng 5–7 qua HTTPS thật, xác minh Auth/SMTP quên mật khẩu, RLS & quyền bảng, khóa giao dịch trên môi trường mạng thực. | Không đồng nghĩa đã đủ điều kiện y khoa/pháp lý cho thí điểm hay đã có hạ tầng vận hành production. |
| **4. `Pilot-ready`** | Đủ điều kiện vận hành cho **đợt thí điểm có kiểm soát** (nhóm đối chứng ~30+ học viên, phạm vi giới hạn). | Đạt `Staging Verified` + hoàn tất kiểm chứng chuyên môn, an toàn & quyền riêng tư cho phạm vi thí điểm: (1) Duyệt chuyên môn y khoa & `STATION_TEST_DANGER_MODE` (`MED-01`), (2) Chốt chính sách consent/retention & bảo vệ dữ liệu học sinh dưới 18 (`POL-01`), (3) Xác minh quy trình phiếu đồng ý & xuất bản ghi luyện tập/nghiên cứu giả danh, (4) Kiểm thử E2E trên điện thoại thật (iOS Safari, Android Chrome) cho kịch bản lớp học, (5) Đánh giá AI/Vision tối thiểu đủ an toàn cho kịch bản thí điểm, (6) Owner + cố vấn phê duyệt mở thí điểm. | Không đồng nghĩa sẵn sàng mở rộng vận hành đại trà (`Production-ready`). |
| **5. `Production-ready`** | Đủ điều kiện vận hành đại trà, ổn định và có khả năng ứng phó sự cố lâu dài. | Đạt `Pilot-ready` + năng lực vận hành đầy đủ: (1) Monitoring & alerting (DB, Edge Function, Auth, tỷ lệ lỗi sync/client), (2) Chính sách **backup định kỳ và đã diễn tập restore** PostgreSQL, (3) Quy trình **lockstep release** (migration + Edge + web/PWA) và **kế hoạch rollback / incident response** đã kiểm chứng, (4) Hardening Cloud (tắt `enable_signup` công khai, kiểm soát truy cập quản trị, quản lý/xoay vòng secrets), (5) Hoàn tất **AI Evaluation** độc lập đạt ngưỡng trên thiết bị thật. | Không được rút gọn các yêu cầu backup/restore, monitoring hay rollback để đốt cháy giai đoạn. |

---

## 2. DoD cho Backend (SQL / Migration / RLS / RPC / Edge Function)

Một task backend chỉ đạt **`Local Verified`** khi thỏa mãn đủ các mục sau:

- [ ] **Spec & Approval:** Có `TASK_SPEC` + `IMPLEMENTATION_PLAN` đã được Owner phê duyệt trước khi viết code.
- [ ] **An toàn lược đồ & phân quyền:**
  - Không sửa ngược migration cũ đã merge; mọi thay đổi CSDL tạo migration mới theo đúng thứ tự timestamp.
  - RLS 8 bảng được bảo toàn; `anon` không đọc/ghi được bất kỳ bảng hay thực thi RPC nào; không mở rộng quyền mức bảng vượt RLS (`TRUNCATE`, `REFERENCES`, `TRIGGER`) cho `authenticated`.
  - Mọi **RPC `SECURITY DEFINER` gọi từ client** kiểm tra quyền sở hữu lớp (`not_owner`) ngay đầu hàm và giới hạn quyền `EXECUTE` *(không áp dụng `not_owner` máy móc cho trigger DML hay helper nội bộ)*. Mọi hàm `SECURITY DEFINER` kiểm soát chặt `search_path` (lưu ý `pg_temp` đặt cuối hoặc `SET search_path = ''` + qualification rõ schema `public.`/`pg_catalog.`/`extensions.` trên trusted schemas — xem `SECURITY.md` mục 1.4).
  - Bảo toàn cơ chế giảm thiểu định danh cho lớp `under18 = true` (`display_name` luôn `NULL`, chỉ lưu/trả `code`).
  - Bảo toàn kiến trúc **zero media egress** và lớp phòng vệ giới hạn payload `<= 64 KiB` (`65536` bytes).
- [ ] **Giao dịch, Khóa & Idempotency:** Không tạo race condition mới; nêu rõ ranh giới giao dịch, thứ tự khóa (`FOR SHARE` / `FOR UPDATE`) giúp giảm thiểu deadlock và hành vi retry theo UUID.
- [ ] **Kiểm thử thực tế (Software Testing):**
  - Bug/lỗ hổng có test-first (chứng minh `FAIL` trước sửa, `PASS` sau sửa).
  - Áp migration trên DB local thử nghiệm (chỉ chạy `db reset` khi đã xác minh môi trường local hủy bỏ được **và** được Owner phê duyệt) và chạy `npx supabase@3.4.0 test db` (từ gốc repo) → toàn bộ pgTAP `PASS`.
  - Chạy tích hợp Edge Function `station` với `SUPABASE_LOCAL_URL` → toàn bộ test tích hợp `PASS`.
  - Khi script concurrency (`station_transaction_checks.py`) đã được khôi phục: chạy kiểm thử tranh chấp khóa liên quan → `PASS`.
  - Chạy 3 bộ test Node từ `web/` (`npm test`, `npm run test:app`, `npm run test:instructor`) → không vỡ regression.
  - **Quy tắc nghiêm ngặt:** Nếu bất kỳ test bắt buộc nào bị `SKIPPED`, `NOT RUN` hoặc `BLOCKED` (ví dụ thiếu Docker) → task chỉ dừng ở `Implemented` / `PARTIAL` / `BLOCKED`, **KHÔNG đạt `Local Verified`**.
- [ ] **Review & Đồng bộ tài liệu:** Qua Independent Code Review (`CODE_REVIEW.md`), cập nhật đủ Doc Maintenance Matrix (`AGENT_WORKFLOW.md` mục 7) và lập checkpoint đúng loại (**Progress** trước nghiệm thu / **Final** sau Owner Acceptance).

---

## 3. DoD cho Frontend / PWA (`web/app/`, `web/instructor/`, `web/shared/`)

Một task frontend/PWA chỉ đạt **`Local Verified`** khi thỏa mãn đủ các mục sau:

- [ ] **Đúng phạm vi Đ1 & nguồn sự thật:** Không thêm tính năng `(Đ2)`; câu chữ nguyên văn từ Figma (`0R6q7yDNWMyeBdWrxbrrhP`) và `docs/specs/2026-11-14-ui-ux-mvp-design.md`; chữ chưa có nguồn phải ghi rõ và hỏi Owner.
- [ ] **Không chạm vùng cấm:** Không sửa `web/vision/*`; không đưa ảnh mặt người thật hoặc dữ liệu `kill_test_1/clips*` vào app; không đổi tên `first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`.
- [ ] **Bảo vệ dữ liệu & u18 phía client:** Lớp `under18 = true` không gửi `display_name` lên server và không hiển thị tên; trình duyệt chỉ chứa `SUPABASE_URL` và `SUPABASE_PUBLISHABLE_KEY`, không lộ `service_role`/QR/station token vào repo hay log.
- [ ] **PWA & Precache (BẮT BUỘC khi thêm/sửa/xóa file trong `web/app/`):**
  - Chạy `node web/app/tools/precache.mjs` từ **thư mục gốc repo** để cập nhật `web/app/precache.json` và version hash.
  - Không làm hỏng chế độ `fixtures` mặc định (trừ khi task có chủ đích thay đổi và được duyệt).
- [ ] **Trợ năng & đối chiếu giao diện (khi có thay đổi UI):**
  - Vùng chạm ≥ 44×44, tương phản chữ ≥ 4.5:1, mọi nút/biểu tượng có nhãn cho trình đọc màn hình.
  - Chụp màn hình đúng kích thước (`390×844` dọc, `844×390` ngang cho app; `1440×900` cho web giảng viên), đối chiếu Figma và ghi rõ điểm lệch (nếu có).
  - Không có lỗi console trên các màn hình thuộc phạm vi sửa.
- [ ] **Kiểm thử tự động:** Chạy `npm test`, `npm run test:app`, `npm run test:instructor` từ `web/` và ghi nhận kết quả thực tế.
- [ ] **Đồng bộ tài liệu:** Nếu thay đổi luồng client API/offline hoặc hợp đồng gọi server, cập nhật đúng Doc Maintenance Matrix.

---

## 4. DoD cho Tài liệu & Kiến trúc (`docs/`)

Một task tài liệu/kiến trúc hoàn thành khi thỏa mãn đủ các mục sau:

- [ ] **Căn cứ thực tế:** Mọi khẳng định về hành vi hiện tại (`AS-IS`) đều đã kiểm chứng trực tiếp trên source code workspace (ghi rõ file/dòng và baseline commit).
- [ ] **Phân tách trạng thái trung thực:** Ghi nhãn rõ ràng `IMPLEMENTED` / `VERIFIED` / `REPORTED` / `PARTIAL` / `PLANNED` / `UNKNOWN`. Không trình bày thay đổi `REPORTED` (như 4 batch Codex Cloud) thành hành vi đang chạy.
- [ ] **Độ chính xác kỹ thuật:** Không khẳng định tuyệt đối hóa các biện pháp phòng vệ một phần (ví dụ `SECURITY DEFINER`, `SET search_path`, giới hạn 64 KiB, giả danh `under18`/`participant_ref`, thứ tự khóa chống deadlock).
- [ ] **Không bịa lệnh & kết quả:** Mọi lệnh CLI/test khớp 100% với file thật trong repo và ghi rõ thư mục chạy (CWD).
- [ ] **Đúng phạm vi quyền sở hữu:** Không sửa lẫn application code hay file ngoài phạm vi task.
