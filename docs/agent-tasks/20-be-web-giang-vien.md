# Việc 20 — Nối web giảng viên với Supabase (N4, đợt 1 và đợt 2)

- Người làm: Antigravity · **Gemini 4 Neon (Max)**. Worktree `be-web`, nhánh `be/web` (tách từ `be/tich-hop`).
- Đọc: `AGENTS.md`, `docs/plans/2026-11-26-backend-d1.md` mục "Ràng buộc chung", "Hợp đồng dữ liệu", **Việc 2** và **Việc 5**. Code hiện có: `web/instructor/js/api.js` (bản fixture, giữ nguyên làm chuẩn về dạng dữ liệu).

## Đợt 1 — Việc 2 (song song với việc 17)

- Dựng `createSupabaseInstructorApi(client)` có đúng tên hàm và dạng dữ liệu trả về như `createInstructorApi()`. Test bằng client giả, chưa cần máy chủ.
- Bản ESM `supabase-js` đặt trong `web/instructor/vendor/`, dòng đầu ghi phiên bản. Không tải từ CDN lúc chạy.
- Mặc định vẫn là chế độ `fixtures`. Danh mục màn và các test cũ không đổi.
- Commit "Web giảng viên: lớp dữ liệu Supabase (chưa nối máy chủ)".

## Đợt 2 — Việc 5 (sau khi việc 17 và 18 đã gộp)

- Rebase lên `be/tich-hop`, chạy thật với `?api=live`, đi tay luồng 7, sửa lỗi, chụp D0, D2, D4, D6.
- Commit "Web giảng viên: nối Supabase, đã thử luồng 7".

## Luật

- Không đổi chữ và giao diện của các màn D. Chỉ đổi lớp dữ liệu.
- Lớp dưới 18 tuổi: không bao giờ gửi tên lên máy chủ.
- Không push. Trả lời ngắn bằng tiếng Việt.
