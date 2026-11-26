# Việc 18 — RPC cho giảng viên (N2, đợt 2)

- Người làm: Antigravity · **Gemini 4 Neon (Max)**. Worktree `be-rpc`, nhánh `be/rpc` (tách từ `be/tich-hop` **sau khi** đã gộp việc 17).
- Đọc: `AGENTS.md`, `docs/plans/2026-11-26-backend-d1.md` mục "Ràng buộc chung", "Hợp đồng dữ liệu" (bảng RPC), **Việc 3**.

## Làm

Việc 3 trong kế hoạch: viết test pgTAP trước, rồi viết hàm.

- Chỉ tạo migration `20261126000200`–`…000299` và `supabase/tests/02_*.sql`.
- Mọi hàm đều `security definer`, `set search_path = public`, và kiểm tra chủ lớp ngay dòng đầu (`not_owner`).
- Hạn QR 60 phút, ngưỡng trực tuyến 30 giây, `participant_ref` tính đúng công thức trong hợp đồng.
- Không sửa migration của việc 17.

## Xong khi

- `npx supabase@3.4.0 test db` qua hết, kể cả test của việc 17.
- Commit "Backend: RPC buổi học, QR, ghép tên tạm, đồng ý, xuất" lên `be/rpc`. Không push.
- Trả lời ngắn bằng tiếng Việt.
