# AIdRight — Backend Đ3 và Đ4-mini

## Chuyển nhánh ngày 27/11/2026

Workspace đã chuyển sang `handoff/20261127` tại `19797a0` và theo dõi `origin/handoff/20261127`. Bảng bên dưới ghi kết quả trên nền cũ. Nhánh handoff có các phiên bản Đ1–Đ2B riêng trong cùng các đường dẫn migration. Toàn bộ 24 tệp đang sửa trước khi chuyển được lưu trong `stash@{0}` với nhãn `AIdRight Cloud WIP before switching to handoff/20261127`. Bản sao và mã Đ3A nằm tại `/workspace/scratch/aidright-handoff.eTUvgT`.

Supabase local hiện có `mark_research_consent_submitted` và `create_class_with_roster` từ nền cũ. Nhánh handoff dùng `submit_consent`, hàm này chưa có trong DB local hiện tại. Bằng chứng kiểm thử Đ3A bên dưới chỉ áp dụng cho nền cũ. Bước tiếp theo của batch trên nhánh handoff là kiểm chứng Đ1–Đ2B với một DB local khớp migration của nhánh, rồi đối chiếu RPC và chuyển tiếp Đ3A. Đ3B và Đ4-mini chưa bắt đầu triển khai. GitHub và production chưa được cập nhật.

## Kết quả trước khi chuyển nhánh

| Mốc | Trạng thái |
|---|---|
| Phase 0 · Đ2B | DONE |
| Đ3A · Tạo lớp trong một giao dịch | DONE |
| Đ3B · Danh tính học viên | NOT STARTED |
| Đ4-mini · Hàng đợi offline | NOT STARTED |
| Hồi quy cuối | NOT STARTED |

Đ2B đã được áp dụng và kiểm thử trên Supabase local theo checkpoint Đ2B (`BACKEND_D2B_CHECKPOINT.md` không có trong cây mã này, xem [báo cáo Đ2B lưu trữ](docs/reports/codex-cloud/codex-d2b-report.md)). Workspace còn các thay đổi chưa commit từ các batch trước. Chính sách consent cuối cùng vẫn chờ PO.

## Đ3A

Web đang tạo lớp, học viên và lịch bằng ba yêu cầu. Nếu chèn học viên hoặc lịch lỗi, các bước trước đã commit. Cần một RPC cho thao tác tạo lớp hoàn chỉnh. Danh sách học viên có thể rỗng theo hành vi hiện có. Lịch được tạo trong cùng giao dịch.

- `create_class_with_roster` thực hiện cả ba thao tác trong một giao dịch, lấy chủ lớp từ `auth.uid()` và chạy `SECURITY INVOKER` qua RLS hiện có. Quyền thao tác độc lập ở tầng bảng vẫn áp dụng. Không tìm thấy luồng tạo lớp nháp riêng trong API tạo lớp hiện tại.
- Thay đổi [migration 00600](supabase/migrations/20261126000600_tao-lop-nguyen-tu.sql), [API tạo lớp](web/instructor/js/api-supabase.js#L861), [pgTAP](supabase/tests/03_tao-lop-nguyen-tu.test.sql) và [test Web](web/instructor/test/be-api-supabase.test.mjs).
- **PASS** 10/10 pgTAP, gồm lỗi học viên, lỗi lịch, rollback và tài khoản thiếu quyền. Test Web về dữ liệu dưới 18 đạt 1/1. Smoke qua PostgREST local tạo lớp và lịch, bắt đầu buổi, đổi QR và kết thúc buổi thành công.
