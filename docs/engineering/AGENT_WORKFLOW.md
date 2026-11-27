# Quy trình Làm việc của Agent — AIdRight (`AGENT_WORKFLOW.md`)

Tài liệu quy định luồng thực thi bắt buộc cho mọi agent làm việc trong repo AIdRight. Mọi hành động đều phải bám sát source code thực tế trong workspace hiện tại, `AGENTS.md`, `docs/CURRENT_STATE.md` và `docs/BACKLOG.md`.

> **Nguyên tắc Context có chọn lọc:** Agent chỉ đọc đúng tài liệu liên quan trực tiếp đến task đang làm theo bảng điều hướng ở `AGENTS.md`, không mặc định nạp toàn bộ `docs/`.

---

## 1. Phân tầng quy trình theo mức độ rủi ro

Không áp dụng một khuôn máy móc cho mọi việc. Chọn đúng luồng dựa trên phạm vi ảnh hưởng trước khi bắt đầu:

| Tiêu chí | Luồng đầy đủ (Full 10-step) | Luồng rút gọn (Lightweight) |
|---|---|---|
| **Áp dụng cho** | Thay đổi database/migration, RLS/quyền bảng, PostgreSQL RPC, Edge Function, concurrency/locking, idempotency, chính sách consent/retention, API contract, cấu trúc offline/storage, kiến trúc hệ thống, hoặc khôi phục/nhập batch Codex Cloud (`BE-P0-01*`, `BE-P0-02`). | Task nhỏ, rủi ro thấp, cô lập: sửa tài liệu nhỏ, cập nhật câu chữ đã được Owner/Figma duyệt, sửa bug UI cục bộ không đụng hợp đồng dữ liệu hay logic bảo mật/storage. |
| **Luồng bắt buộc** | Đủ 10 bước ở mục 2 (kèm Independent Reviewer ở Bước 8). | Tối thiểu 4 bước không được bỏ qua: **`Inspect → Implement → Verify → Report`**. |
| **Cổng phê duyệt** | Bắt buộc dừng tại **Bước 5 (Owner Approval)** và **Bước 9 (Owner Acceptance)**. | Không cần Spec/Plan đầy đủ, nhưng **vẫn phải dừng hỏi Owner** nếu đụng bất kỳ ranh giới nào ở `AGENTS.md` mục 7 (chữ chưa có trong Figma/spec, nội dung y khoa, hợp đồng dữ liệu, `db reset`, Git/GitHub). |
| **Template dùng kèm** | `TASK_SPEC.md`, `IMPLEMENTATION_PLAN.md`, `BUG_INVESTIGATION.md` (nếu là bug), `CODE_REVIEW.md`, `ENGINEERING_CHECKPOINT.md`. | Ghi ngắn gọn trong câu trả lời hoặc `check.md` (với gói màn hình theo `docs/agent-tasks/quy-uoc-goi-man.md`). |

> **Quy tắc nâng cấp tự động:** Nếu đang chạy luồng rút gọn mà phát hiện thay đổi lan sang migration, RLS, RPC, Edge Function, API contract, consent, ràng buộc `under18` hoặc cấu trúc storage/precache → **dừng ngay và chuyển sang Luồng đầy đủ**.

---

## 2. Quy trình 10 bước chuẩn (Full 10-step)

```text
1. Inspect → 2. Diagnose → 3. Specify → 4. Plan → 5. Owner Approval
→ 6. Implement → 7. Verify → 8. Review → 9. Owner Acceptance → 10. Checkpoint
```

1. **Inspect (Khảo sát thực tế):** Kiểm tra `git rev-parse --short HEAD`, `git status -sb` và đọc trực tiếp source code/tài liệu liên quan. Không coi báo cáo ngoài workspace (như 4 batch `REPORTED` của Codex Cloud) là code đã tồn tại.
2. **Diagnose (Chẩn đoán & RCA):** Với bug hoặc lỗ hổng, tái hiện vấn đề và phân tích nguyên nhân gốc (Root Cause Analysis) bằng `docs/templates/BUG_INVESTIGATION.md` trước khi thiết kế bản sửa.
3. **Specify (Đặc tả task):** Lập đặc tả đủ 9 mục theo `docs/templates/TASK_SPEC.md`.
4. **Plan (Lập kế hoạch):** Lập kế hoạch triển khai theo `docs/templates/IMPLEMENTATION_PLAN.md` (hoặc tại `docs/plans/`), chỉ rõ file ownership, thứ tự phụ thuộc, kế hoạch test-first và tài liệu cần cập nhật.
5. **Owner Approval (Cổng phê duyệt trước khi code):** Dừng lại trình bày Spec + Plan + các quyết định mở. **Không viết code, không chạy migration hay `db reset`** khi chưa có phê duyệt rõ ràng từ Owner.
6. **Implement (Triển khai):**
   - Thực hiện **test-first** với mọi bug tái hiện được và thay đổi logic backend/storage (chứng minh test `FAIL` trước khi sửa, `PASS` sau khi sửa).
   - Bám sát phạm vi đã duyệt; không sửa ngoài quyền sở hữu file.
7. **Verify (Kiểm chứng thực tế):** Chạy các lệnh test phù hợp trong `docs/engineering/TESTING.md`. Ghi lại lệnh chính xác, thư mục chạy và kết quả trung thực (`PASS` / `FAIL` / `SKIPPED` / `NOT RUN` / `BLOCKED`). **Test bắt buộc ở trạng thái `SKIPPED` hoặc `NOT RUN` không được tính là acceptance criteria đã đạt.**
8. **Review (Đánh giá độc lập):** Kiểm tra độc lập theo `docs/engineering/CODE_REVIEW.md` và điền `docs/templates/CODE_REVIEW.md` (bắt buộc cho mọi task Full 10-step).
9. **Owner Acceptance (Cổng nghiệm thu):** Báo cáo thay đổi, bằng chứng kiểm thử, giới hạn còn lại và quyết định mở để Owner nghiệm thu.
10. **Checkpoint (Chốt trạng thái):** Thực hiện **Final Checkpoint** (xem mục 3) và đồng bộ tài liệu theo **Doc Maintenance Matrix** (mục 7).

---

## 3. Phân biệt Progress Checkpoint & Final Checkpoint

| Loại Checkpoint | Khi nào bắt buộc lập | Nội dung trọng tâm |
|---|---|---|
| **Progress Checkpoint** | Khi task bị ngắt giữa phiên, gặp trạng thái `BLOCKED`, đang chờ quyết định Owner/PO, hoặc đã triển khai xong nhưng **chưa qua Owner Acceptance**. | Ghi rõ đã hoàn thành bước nào, danh sách file thay đổi dở dang (WIP) trong working tree, kết quả test đã/chưa chạy, điểm chặn/lỗi và bước kế tiếp để phiên sau nối tiếp an toàn. Cập nhật snapshot `Working tree status` và `Owner acceptance status` trong `CURRENT_STATE.md` nếu cần. |
| **Final Checkpoint** | **Chỉ lập sau khi có Owner Acceptance** (Bước 9) cho phạm vi đã nghiệm thu. | Chốt kết quả cuối bằng `docs/templates/ENGINEERING_CHECKPOINT.md`, cập nhật đầy đủ **Doc Maintenance Matrix** (`CURRENT_STATE.md`, `BACKLOG.md`, tài liệu kiến trúc/ADR/testing/security tương ứng) và ghi rõ nhiệm vụ tiếp theo. |

---

## 4. Failure Recovery (Khôi phục khi gặp sự cố)

Khi xảy ra bất kỳ sự cố nào (test `FAIL` ngoài dự kiến, migration lỗi, worker thất bại hoặc xung đột, thiếu Docker/biến môi trường, phát hiện lệch giữa spec và Figma/code):

1. **Dừng mở rộng thay đổi ngay lập tức** — không chắp vá mù quáng, không xóa test hay làm yếu assertion để ép xanh.
2. **Bảo toàn hiện trạng và bằng chứng lỗi** — tuyệt đối **không** tự chạy lệnh phá hủy như `git reset --hard`, `git checkout -- .`, `git clean -fd`, hay `npx supabase db reset` khi chưa được Owner cho phép.
3. **Phân loại nguyên nhân:**
   - Lỗi kỹ thuật tái hiện được → ghi RCA vào `BUG_INVESTIGATION.md` trước khi đề xuất bản sửa.
   - Lỗi thiếu môi trường / thiếu quyền / thiếu công cụ → ghi rõ trạng thái `BLOCKED` (kèm lệnh & thông báo lỗi chính xác).
   - Worker thất bại hoặc xung đột trong Selective Swarm → Lead Agent dừng worker lỗi, kiểm tra diff thực tế và tự tiếp quản hoặc phân công lại sạch sẽ.
4. **Lập Progress Checkpoint** và báo cáo trung thực cho Owner để xin quyết định hướng xử lý tiếp theo.

---

## 5. Selective Swarm (Điều phối đa Agent có chọn lọc)

Chỉ sử dụng đa agent khi thực sự mang lại giá trị về song song hóa độc lập hoặc kiểm định chéo; mặc định dùng đơn agent cho task nhỏ/tập trung:

- **Duy nhất 1 Lead Agent:** Chịu trách nhiệm điều phối, quản lý context, kiểm soát kiến trúc, tích hợp và chịu trách nhiệm cuối cùng về chất lượng.
- **File Ownership & Dependency rõ ràng:** Mỗi worker chỉ được cấp quyền ghi trên một tập file/thư mục tách biệt và nêu rõ phụ thuộc trước khi chạy. **Tuyệt đối không để nhiều agent chỉnh sửa cùng một file đồng thời.**
- **Không spawn dư thừa:** Không tạo quá 2 worker ghi song song; worker phụ không được tự mở rộng scope hay tự spawn thêm subagent không cần thiết.
- **Independent Reviewer bắt buộc cho task rủi ro cao:** Với mọi task Full 10-step, sau khi hợp nhất đầu ra, sử dụng 1 reviewer độc lập (ưu tiên chế độ chỉ đọc) để kiểm tra đối chiếu với source code, spec và checklist `CODE_REVIEW.md`.
- **Kiểm chứng đầu ra thực tế:** Lead Agent bắt buộc đọc diff/file thực tế và xác minh bằng chứng kiểm thử, không chỉ tin báo cáo `DONE` từ worker; chủ động tiếp quản nếu worker thất bại hoặc môi trường không hỗ trợ Swarm.

---

## 6. Kỷ luật kỹ thuật, Bảo toàn WIP & GitHub Protection

Áp dụng cho mọi luồng (Full 10-step, Lightweight và Selective Swarm):

- **Bảo toàn Work In Progress (WIP) giữa các phiên:** Luôn chạy `git status -sb` trước khi sửa file; không ghi đè, xóa, `stash` hoặc hoàn tác uncommitted changes của phiên trước/người khác khi chưa được Owner cho phép. Ghi nhận trạng thái WIP trong Progress Checkpoint nếu chưa hoàn tất.
- **GitHub Protection (tuyệt đối):** Không commit thẳng lên `main`. **Mọi thao tác làm thay đổi Git history, branch, commit, merge, push, tạo/cập nhật PR, sửa GitHub Actions hoặc lệnh Git phá hủy đều bắt buộc có yêu cầu/phê duyệt tường minh của Owner.**
- **Không bịa trạng thái & kết quả:** Phân biệt rõ `IMPLEMENTED` / `VERIFIED` / `REPORTED` / `PARTIAL` / `PLANNED` / `UNKNOWN`; không báo `PASS` khi chưa tự chạy; không coi test bắt buộc bị `SKIPPED`/`NOT RUN` là đạt.
- **Không tự ý mở rộng scope / đổi hợp đồng / cài công cụ:** Không tự thay đổi chữ ký RPC/Edge/JSON, chính sách consent/retention, nội dung y khoa, câu chữ ngoài Figma/spec; không tự cài thêm dependency/skill/MCP hay để `npx` tải công cụ chưa có sẵn khi chưa được phép.
- **Bảo vệ vùng cấm & định danh nội bộ:** Cấm sửa `web/vision/*`; cấm đọc/dùng/đóng gói `kill_test_1/clips*`, `clips_raw`, `clips_timed`, ảnh mẫu Figma có mặt người thật; không đổi tên `first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`.
- **Ngôn ngữ giao tiếp:** Trả lời và viết tài liệu bằng tiếng Việt, giữ nguyên thuật ngữ kỹ thuật và identifier của code.

---

## 7. Doc Maintenance Matrix (Ma trận đồng bộ tài liệu)

Khi thay đổi hệ thống thuộc các nhóm dưới đây, **bắt buộc** cập nhật đồng bộ các tài liệu tương ứng ngay trong cùng task (trước bước Owner Acceptance / Final Checkpoint) để tránh context lỗi thời:

| Loại thay đổi | `CURRENT_STATE.md` | `DATABASE_SCHEMA.md` | `API_CONTRACTS.md` | `BACKEND_ARCHITECTURE.md` | `DATA_FLOW.md` | `docs/adr/` | `TESTING.md` | `BACKLOG.md` |
|---|---|---|---|---|---|---|---|---|
| **Migration / Bảng / Index / Trigger / RLS / Grants** | Bắt buộc | Bắt buộc | Nếu đổi cột/shape trả về | Bắt buộc | Nếu đổi luồng dữ liệu | Nếu đổi thiết kế nền | Nếu thêm/đổi bộ pgTAP | Nếu đổi trạng thái task |
| **PostgreSQL RPC (thêm/sửa chữ ký, khóa, lỗi)** | Bắt buộc | Nếu thêm hàm/trigger | Bắt buộc | Bắt buộc | Nếu đổi luồng nghiệp vụ | Nếu đổi mô hình khóa/giao dịch | Nếu đổi test pgTAP/concurrency | Nếu đổi trạng thái task |
| **Edge Function `station` (endpoint, auth, schema, lỗi)** | Bắt buộc | — | Bắt buộc | Bắt buộc | Bắt buộc | Nếu đổi ranh giới giao dịch | Bắt buộc (nếu đổi kịch bản tích hợp) | Nếu đổi trạng thái task |
| **Client API / Offline Queue / Storage (`station-remote.js`, `storage.js`, `api-supabase.js`)** | Bắt buộc | — | Nếu đổi payload/hợp đồng | Bắt buộc (phần client/concurrency) | Bắt buộc | Nếu đổi chiến lược offline/lock | Nếu thêm/đổi lệnh test | Nếu đổi trạng thái task |
| **Quy tắc nghiệp vụ / Consent / Retention / Y khoa** | Bắt buộc | Nếu đổi ràng buộc DB | Nếu đổi hành vi RPC/API | Nếu đổi bảo mật/quyền | Bắt buộc | Bắt buộc (ADR mới hoặc cập nhật) | Nếu thêm test luật mới | Bắt buộc |
| **Hoàn tất batch / milestone / khôi phục Codex batch** | Bắt buộc (cập nhật snapshot & chuyển `REPORTED` → `IMPLEMENTED`/`VERIFIED`) | Cập nhật nếu có migration mới | Cập nhật bỏ mục `REPORTED` đã lên code | Cập nhật bảng `AS-IS` vs `REPORTED` | Cập nhật nếu đổi luồng | Nếu có quyết định mới | Cập nhật file test & concurrency plan | Bắt buộc (chuyển `DONE` / mở khóa task phụ thuộc) |

> **Liên kết thực thi:** Quy ước dựng gói màn hình UI tuân thủ bổ sung `docs/agent-tasks/quy-uoc-goi-man.md` (chụp màn hình, `check.md`, `precache.mjs`). Kế hoạch triển khai theo đợt đặt tại `docs/plans/`.
