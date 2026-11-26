# Việc 16 — Điều phối backend Đ1

- Người làm: Antigravity · **Gemini 4 Carbon**. Điều phối 4 agent Gemini 4 Neon (Max) theo dạng swarm.
- Đọc: `AGENTS.md`, `docs/plans/2026-11-26-backend-d1.md` (kế hoạch, hợp đồng dữ liệu), các đề bài 17–20.

## Làm

1. Việc 0 trong kế hoạch: nhánh `be/tich-hop` từ `plan/backend-d1`, 4 worktree `be-csdl`, `be-rpc`, `be-tram`, `be-web`, `supabase init`, `supabase start` (dùng chung), `.env.local` (không commit).
2. Đợt 1: giao đề 17 cho N1 và đề 20 phần việc 2 cho N4, chạy song song.
3. Khi N1 xong, review theo mục "Trọng tâm khi review" rồi gộp `be/csdl` vào `be/tich-hop` và `db reset`. Sau đó giao đợt 2: đề 18 (N2), đề 19 (N3), đề 20 phần việc 5 (N4), chạy song song.
4. Việc 6: gộp lần lượt, chạy đủ test sau mỗi lần gộp, đi tay luồng 5, 6, 7, viết `docs/backend-d1-check.md`.

## Luật

- Chỉ Carbon chạy `db reset` và gộp nhánh. Agent khác chỉ `migration up --local`.
- Agent cần đổi hợp đồng dữ liệu (bảng, RPC, lệnh của trạm) thì **dừng lại hỏi**, không tự sửa. Bạn quyết nếu thay đổi chỉ thêm, không phá; còn lại thì ghi vào "Còn mở" và hỏi người dùng.
- Không tạo dự án Supabase trên mây, không deploy, không push, không merge vào `main`.
- Không đưa khoá `service_role`, mã QR hay mã trạm vào commit, log hay ảnh chụp.

## Xong khi

- `be/tich-hop` có đủ 4 nhánh đã gộp, `npx supabase@3.4.0 test db` và 3 bộ test web qua hết.
- Luồng 5, 6, 7 đã đi tay, có ảnh chụp, và `docs/backend-d1-check.md` đã viết.
- Trả lời ngắn bằng tiếng Việt: đã gộp gì, test nào qua, còn gì mở.
