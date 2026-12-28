# Lưu trữ Báo cáo Codex Cloud (`REPORTED` — Chưa đồng bộ vào Workspace)

> [!WARNING]
> **Trạng thái:** **`REPORTED — Codex Cloud, chưa có trong workspace `668b7ce` và chưa có trên GitHub `main`.**
>
> 4 file trong thư mục này là **bản lưu** các báo cáo do Owner cung cấp từ phiên làm việc Codex Cloud (Đ1 Hardening, Đ2A, Đ2B-mini, Đ2B). Chúng được lưu lại làm tài liệu tham chiếu kỹ thuật cho nhiệm vụ **P0** (`BE-P0-01` trong `docs/BACKLOG.md`) và **KHÔNG** được dùng làm bằng chứng rằng source code tương ứng đã tồn tại trong repository hiện tại.

Bản nguyên văn ở commit `3bb3d1f`. Chỉ dẫn tương đối được cập nhật ngày 28/12/2026 để mở được từ thư mục này. Các kết luận cũ vẫn giữ nguyên phạm vi.

| File | Batch | Trạng thái trong workspace `668b7ce` |
|---|---|---|
| `codex-d1-hardening-report.md` | Báo cáo gia cố backend AIdRight Đ1 | `REPORTED` (thiếu migration `000300`, `result-schema.ts`, sửa offline queue/storage) |
| `codex-d2a-report.md` | Backend Đ2A (Khóa buổi khi ghi kết quả) | `REPORTED` (thiếu migration `000400`, RPC `record_station_result`, `BACKEND_D2A_CHECKPOINT.md`) |
| `codex-d2b-mini-report.md` | Backend Đ2B-mini (Audit race condition consent) | `REPORTED` (thiếu `supabase/tests/station_transaction_checks.py`, `BACKEND_D2B_MINI_CHECKPOINT.md`) |
| `codex-d2b-report.md` | Backend Đ2B (Đồng bộ giao dịch consent & D8 RPC) | `REPORTED` (thiếu migration `000500`, cập nhật D8 RPC, `BACKEND_D2B_CHECKPOINT.md`) |
