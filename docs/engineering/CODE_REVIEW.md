# Quy chuẩn Independent Code Review — AIdRight (`CODE_REVIEW.md`)

Code review là chốt chặn chất lượng bắt buộc ở **Bước 8** của Luồng đầy đủ (và khuyến nghị khi thay đổi ảnh hưởng logic ở Luồng rút gọn). Người review phải đánh giá **độc lập** dựa trên diff và source code thực tế, không mặc nhiên tin tóm tắt của tác giả hay báo cáo ngoài workspace.

---

## 1. Nguyên tắc Independent Review

1. **Đối chiếu với nguồn sự thật:** Đọc trực tiếp diff/file thay đổi, đối chiếu với `TASK_SPEC`, `IMPLEMENTATION_PLAN`, `AGENTS.md`, `API_CONTRACTS.md` và `SECURITY.md`.
2. **Kiểm chứng bằng chứng chạy thật:** Xác nhận các lệnh kiểm thử tác giả báo cáo khớp với lệnh thực tế trong `TESTING.md` và phạm vi thay đổi; không chấp nhận kết luận `PASS` mơ hồ không có lệnh + số liệu.
3. **Phân loại mức độ phát hiện:**
   - **Blocker:** Vi phạm Auto-Reject, lỗ hổng bảo mật/RLS/u18/race condition, vỡ hợp đồng API hoặc mất dữ liệu. **Bắt buộc sửa trước khi chấp nhận.**
   - **Major:** Sai hành vi nghiệp vụ, thiếu test cho nhánh quan trọng, thiếu đồng bộ tài liệu bắt buộc theo Doc Maintenance Matrix. **Bắt buộc sửa trước khi chấp nhận.**
   - **Minor:** Cải thiện độ rõ ràng, edge case nhỏ, đặt tên/cấu trúc. Có thể sửa ngay hoặc ghi nhận vào backlog nếu Owner đồng ý.
   - **Nit:** Góp ý phong cách không ảnh hưởng hành vi.

---

## 2. Điều kiện Tự động Từ chối (Auto-Reject)

Phát hiện **bất kỳ** điều kiện nào sau đây → **REJECT ngay lập tức**, yêu cầu sửa trước khi review tiếp:

1. **Chạm vùng cấm:** Sửa bất kỳ file nào trong `web/vision/*`, hoặc đọc/dùng/đóng gói `kill_test_1/clips*`, `clips_raw`, `clips_timed`, hay ảnh mẫu Figma có mặt người thật.
2. **Lộ bí mật hoặc định danh trực tiếp lớp dưới 18 tuổi:** Đưa `service_role`, QR token, station token, mật khẩu hay production credentials vào code/repo/log/ảnh chụp/local test; hoặc gửi/lưu/xuất `display_name` cho lớp `under18 = true`.
3. **Phá kỷ luật test:** Xóa test, comment bỏ test, skip test vô cớ, làm yếu assertion để ép xanh, hoặc coi test bắt buộc bị `SKIPPED`/`NOT RUN` là acceptance criteria đã đạt.
4. **Tự ý vượt ranh giới phê duyệt:** Thay đổi API contract, lược đồ DB/RLS/RPC, chính sách consent/retention, nội dung y khoa, tự chạy `db reset` chưa được duyệt, tự cài/tải công cụ (`npx`/dependency/skill), hoặc tự bịa câu chữ UI ngoài Figma/spec khi chưa có Spec + Owner Approval.
5. **Báo cáo không trung thực:** Tuyên bố `PASS` / `VERIFIED` mà chưa chạy lệnh thực tế; hoặc đánh đồng `Local Verified` với `Staging Verified` / `Pilot-ready` / `Production-ready` (`DEFINITION_OF_DONE.md`).
6. **Trộn lẫn `REPORTED` thành `AS-IS`:** Trình bày 4 batch Codex Cloud (`Đ1 Hardening`, `Đ2A`, `Đ2B-mini`, `Đ2B`) hoặc file chưa tồn tại (như `station_transaction_checks.py`) như thể đang chạy trong workspace khi code thực tế chưa có.
7. **Vi phạm GitHub Protection hoặc hỏng PWA precache:** Commit thẳng lên `main`, thay đổi Git history/branch/commit/push/merge/PR không có yêu cầu của Owner; sửa file trong `web/app/` mà không chạy `node web/app/tools/precache.mjs` từ gốc repo; đổi tên khóa nội bộ (`first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`).

---

## 3. Checklist Review theo Phân hệ

### 3.1 Backend (SQL / Migration / RLS / RPC / Edge Function)
- [ ] **Migration an toàn:** Tạo migration mới thay vì sửa ngược migration đã tồn tại; kiểm chứng trên DB local thử nghiệm (chỉ chạy `db reset` khi đã xác minh môi trường local và được Owner duyệt).
- [ ] **RLS & Least Privilege:** 8 bảng còn bật RLS; `anon` 0 quyền; không mở rộng quyền `TRUNCATE`/`REFERENCES`/`TRIGGER` hay ghi cột nhạy cảm cho `authenticated`; mọi **RPC `SECURITY DEFINER` gọi từ client** kiểm tra `not_owner` đầu hàm và giới hạn quyền `EXECUTE` *(không áp dụng `not_owner` máy móc cho trigger DML)*; mọi hàm `SECURITY DEFINER` kiểm soát chặt `search_path` (lưu ý `pg_temp`, trusted schemas và schema qualification).
- [ ] **Concurrency & Locking:** Ranh giới giao dịch nguyên tử; thứ tự khóa (`FOR SHARE` / `FOR UPDATE`) nhất quán để giảm thiểu rủi ro deadlock giữa đóng buổi, rút/cấp đồng ý, ghép tên tạm và ghi kết quả.
- [ ] **UUID Idempotency:** Gửi trùng cùng `SessionResult.id` xử lý đúng (đối chiếu buổi + học viên, xử lý `23505` an toàn, không nhân đôi dòng).
- [ ] **API Contract & Error Codes:** Giữ đúng đường dẫn, status HTTP, mã lỗi JSON (`API_CONTRACTS.md`) hoặc có bản cập nhật đồng bộ đã được Owner duyệt.
- [ ] **Consent, `under18` & Zero Media Egress:** Không ghi `include_in_research = true` khi chưa đủ phiếu hoặc đã rút đồng ý; không chấp nhận `display_name` cho `under18 = true`; giữ kiến trúc zero media egress cùng lớp phòng vệ payload `<= 64 KiB`.
- [ ] **Test-first & Regression:** Có test chứng minh lỗi/kịch bản mới (pgTAP / Edge integration / Concurrency / Node); không còn test bắt buộc bị `SKIPPED`/`NOT RUN`; ghi rõ lệnh, thư mục chạy và kết quả thực tế.

### 3.2 Frontend & PWA (`web/app/`, `web/instructor/`, `web/shared/`)
- [ ] **Phạm vi Đ1 & Figma/Spec:** Không đưa hạng mục `(Đ2)` vào; chữ nguyên văn từ Figma/spec; dùng đúng token (`tokens.css`) và font `Be Vietnam Pro`; không emoji, không màu tím.
- [ ] **Nút 115 & Màn phiên tập (nếu đụng):** Đúng ràng buộc `AGENTS.md` mục 3 (nút 115 chỉ ở Trang chủ + hộp xác nhận; màn tập 844×390 không hiện số lần ép/số hơi thổi; nền camera thật + lớp tối 74%).
- [ ] **Trợ năng (a11y):** Vùng chạm ≥ 44×44, tương phản chữ ≥ 4.5:1, đủ nhãn cho trình đọc màn hình.
- [ ] **Offline, Storage & Precache:** Đã chạy `node web/app/tools/precache.mjs` từ gốc repo; chế độ `fixtures` mặc định không bị vỡ; giữ nguyên định danh `first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`; hàng đợi offline không mất dữ liệu hoặc nuốt lỗi ghi bền.
- [ ] **Bảo vệ u18 & Bí mật:** Không gửi `display_name` khi `under18 = true`; `api-config.js` chỉ chứa URL + publishable key; không log token ra console.

### 3.3 Tài liệu & Kiến trúc (`docs/`)
- [ ] **Doc Maintenance Matrix:** Đã cập nhật đủ các tài liệu bắt buộc tương ứng với loại thay đổi code (`AGENT_WORKFLOW.md` mục 7).
- [ ] **Tính xác thực:** Mọi dẫn chiếu file, tên hàm, tên bảng, lệnh CLI (kèm thư mục chạy) khớp chính xác với source code hiện tại; phân tách rõ `AS-IS` và `REPORTED`, mục tiêu bảo mật và cơ chế đã kiểm chứng.

---

## 4. Đầu ra của Review

Sử dụng mẫu `docs/templates/CODE_REVIEW.md` để ghi lại kết quả review và kết luận một trong ba trạng thái:
- **`APPROVE`:** Không còn `Blocker` hay `Major`; đủ điều kiện sang bước Owner Acceptance.
- **`REQUEST CHANGES`:** Có `Major` hoặc `Blocker` có thể khắc phục; liệt kê rõ từng điểm cần sửa.
- **`REJECT`:** Vi phạm điều kiện Auto-Reject hoặc sai hướng thiết kế đã duyệt.
