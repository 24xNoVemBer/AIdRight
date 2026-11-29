# Progress Checkpoint · P0 và Đ3A trên Codex Cloud

**Nhánh** `handoff/20261127` tại `19797a0`. **P0 Local Verified**, Owner đã nghiệm thu và duyệt riêng Đ3A. Dùng bản sao riêng của `supabase/` trong `/workspace/scratch/aidright-p0.AzZ3CQ`, dự án local `aidright-p0-handoff`, API 55321 và DB 55322. Stack `aidright-dev` của nền trước vẫn ở các cổng cũ. Bản sao này xuất phát từ commit handoff, với ID dự án/cổng riêng, các test đã sửa và migration tiến của batch. Stash và checkpoint Đ3–Đ4 trước đó được bảo toàn.

## Điều phối và skills

- **Sol High** `gpt-6.2-sol` phụ trách quyết định kỹ thuật, lựa chọn kiểm chứng runtime cô lập, rà quyền PG17 và giới hạn bản sửa SQL.
- **Terra High** `gpt-6.1-terra` kiểm tra migrations và hợp đồng Edge, chạy pgTAP và kiểm tra tranh khóa. Terra đọc trực tiếp skill xác minh và debugging theo phạm vi được giao.
- **Luna High** `gpt-6-luna` kiểm kê runtime và xác minh khả năng nạp skill theo đường dẫn dự án. Tên `gpt-6.1-luna` không khả dụng. Điều phối viên phiên tích hợp, không tự nhận đã đổi model của phiên hiện tại.
- Chi tiết cài đặt sáu skill, SHA, giấy phép và giới hạn discovery tại [Skills dự án](../../.agents/skills/README.md). Không phát sinh thay đổi application code trong bước setup skills.

## RED và bản sửa kỹ thuật P0

1. `01_lop-hoc.test.sql` dừng sau 42/53 assertion vì `INSERT` nằm trong CTE lồng dưới scalar subquery. Di chuyển CTE ra cấp cao nhất, giữ phép kiểm tra giá trị mặc định. [Test](../../supabase/tests/01_lop-hoc.test.sql)
2. Audit thấy `anon` còn `EXECUTE` trên `has_research_consent(uuid)` do ACL riêng của Supabase. Đã thêm assertion, chạy RED với đúng ca thất bại trong 140 assertion, rồi áp dụng migration tiến. Sau migration, quyền hiệu lực `anon/authenticated/service_role` lần lượt là `false/true/true`. [Migration 00550](../../supabase/migrations/20261126000550_gioi-han-quyen-doc-dong-y.sql) · [Test quyền](../../supabase/tests/02_rpc-giang-vien.test.sql)
3. Bộ App chạy 72 test với Edge thật, ban đầu đạt 71 và lỗi đúng ca precache. Tái sinh bằng công cụ repo, chỉ đổi hash `a416d36e0fdf` thành `b0ec37e39057`. [Manifest](../../web/app/precache.json)

## Kết quả GREEN

| Kiểm chứng | Kết quả thực tế |
|---|---|
| `supabase@3.4.0 test db` trên stack cô lập | PASS 140/140, gồm 53 và 87 assertion |
| `station_transaction_checks.py --all` với DB 55322 | PASS 7/7 mục về quyền, hai thứ tự khóa buổi, hai thứ tự khóa consent và D8 |
| `npm --prefix web run test:app` với Edge live | PASS 72/72, bỏ qua 0 |
| `npm --prefix web run test:instructor` | PASS 15/15 |
| `npm --prefix web test` theo Gate P0 | PASS 14/14 |
| Smoke giảng viên qua PostgREST local | PASS đăng nhập, tạo lớp và lịch, bắt đầu buổi, đổi QR, kết thúc buổi |
| Quyền hiệu lực PostgreSQL 17.12 | PASS các tiêu chí ACL/RLS của P0. Sau `00550`, không có RPC nghiệp vụ trong `public` mà `anon` có thể thực thi. |

Terra High review độc lập diff SQL sau bản sửa, xác nhận test ở scratch trùng bản repo và chạy lại pgTAP cùng ca hai kết nối. Không phát hiện vấn đề phải sửa tiếp trong diff này. Sol High đề xuất giới hạn migration mới ở quyền gọi helper consent. Quyền PostgreSQL 17 `MAINTAIN` còn được cấp cho `anon` và `authenticated` trên tám bảng nghiệp vụ, nằm ngoài ba quyền bảng được đặc tả kiểm chứng P0.


## Bàn giao sang Đ3A

Owner trả lời “Nghiệm thu P0 và duyệt Đ3A”. Phạm vi triển khai là `BE-P1-03A` trên nhánh handoff. Luna High đối chiếu mã dự thảo Đ3A trong stash và xác nhận có thể tái sử dụng ca rollback cùng cách ánh xạ dữ liệu. Nhánh handoff dùng tên `create_class_atomic`, `SECURITY DEFINER`, `search_path = public, pg_temp` và cấp quyền rõ ràng. API Đ3A giữ nguyên `submit_consent` của P0. Các mục xóa hồ sơ, sửa danh tính sau khi gửi, giới hạn số trạm và đối soát offline thuộc quyết định riêng.

## Đ3A · Local Verified · chờ nghiệm thu

- Sol High triển khai migration và pgTAP. Terra High phụ trách Web API và test Node. Web giữ cách chuẩn hóa mã học viên, lên lịch nhóm can thiệp/đối chứng và metadata hiển thị đơn vị, địa điểm. RPC lấy chủ lớp từ `auth.uid()`, kiểm tra hồ sơ giảng viên, giữ lịch bắt buộc và buộc `display_name = NULL` cho học viên dưới 18. Lỗi khi chèn học viên hoặc lịch làm rollback cả lớp.
- **RED** pgTAP trên P0 cô lập ghi nhận `42883` vì thiếu RPC. Ba test API mới cũng thất bại trước khi đổi client. **GREEN** sau migration `00600`, pgTAP 163/163, gồm 23 ca Đ3A. API giảng viên đạt 10/10 và bộ Web giảng viên đạt 17/17. Smoke xác nhận Web API thật qua PostgREST local tạo lớp, học viên và lịch, bắt đầu buổi, đổi QR và kết thúc buổi.
- Sol High độc lập review quyền RPC, quyền sở hữu lớp, rollback, dữ liệu dưới 18 tuổi và tương thích consent. Không phát hiện lỗi chặn trong mã. Reviewer chạy riêng API giảng viên 10/10. Đã đồng bộ lược đồ, kiến trúc, luồng dữ liệu, hướng dẫn test, ADR, backlog và trạng thái theo ma trận tài liệu.
- Tạo lớp là một giao dịch. Nếu mất phản hồi sau khi giao dịch đã commit, lần gửi lại là một yêu cầu tạo lớp mới theo hợp đồng hiện tại. Thay đổi Đ3A áp dụng trên stack local cô lập. Nghiệm thu Đ3A và phạm vi Đ3B trở đi được theo dõi riêng.
- Tệp Đ3A gồm [migration 00600](../../supabase/migrations/20261126000600_tao-lop-nguyen-tu.sql), [pgTAP](../../supabase/tests/03_tao-lop-nguyen-tu.test.sql), [API Web](../../web/instructor/js/api-supabase.js), [test Web](../../web/instructor/test/be-api-supabase.test.mjs) và [hợp đồng](../architecture/API_CONTRACTS.md).

## Tệp bàn giao

- P0 gồm migration `00550`, hai tệp pgTAP `01` và `02`, manifest precache và ghi chú [quyền PostgreSQL](../engineering/SECURITY.md).
- Tài liệu đã đồng bộ gồm [trạng thái](../CURRENT_STATE.md), [backlog](../BACKLOG.md), [lược đồ](../architecture/DATABASE_SCHEMA.md), [kiến trúc backend](../architecture/BACKEND_ARCHITECTURE.md), [luồng dữ liệu](../architecture/DATA_FLOW.md), [hướng dẫn kiểm thử](../engineering/TESTING.md) và [ADR phân quyền](../adr/0002-rls-and-authorization-boundaries.md).
- Toàn bộ thay đổi hiện ở working tree của Cloud. Stash trước khi đổi nhánh vẫn có tên `AIdRight Cloud WIP before switching to handoff/20261127`.
