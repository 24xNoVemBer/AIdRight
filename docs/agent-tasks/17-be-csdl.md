# Việc 17 — Lược đồ, RLS, dữ liệu mẫu (N1)

- Người làm: Antigravity · **Gemini 4 Neon (Max)**. Worktree `be-csdl`, nhánh `be/csdl` (tách từ `be/tich-hop`).
- Đọc: `AGENTS.md`, `docs/plans/2026-11-26-backend-d1.md` mục "Ràng buộc chung", "Hợp đồng dữ liệu", **Việc 1**.

## Làm

Việc 1 trong kế hoạch, đúng từng bước: test pgTAP trước, chạy cho FAIL, viết migration, rồi chạy cho PASS.

- Chỉ tạo file trong phạm vi của N1: migration `20261126000100`–`…000199`, `supabase/seed.sql`, `supabase/tests/01_*.sql`.
- Tên bảng, cột, giá trị và tên lỗi (`under18_name_forbidden`) phải đúng như trong hợp đồng. Thiếu gì thì hỏi Carbon, không tự thêm.
- Mật khẩu dữ liệu mẫu đọc từ biến `SEED_PASSWORD`, không ghi cứng.

## Xong khi

- `npx supabase@3.4.0 migration up --local` và `npx supabase@3.4.0 test db` qua hết.
- Commit "Backend: lược đồ lớp học, RLS và dữ liệu mẫu" lên `be/csdl`. Không push.
- Trả lời ngắn bằng tiếng Việt: test nào qua, điểm nào còn chưa chắc.
