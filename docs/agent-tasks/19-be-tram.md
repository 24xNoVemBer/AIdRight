# Việc 19 — Edge Function `station` và nối chế độ trạm (N3, đợt 2)

- Người làm: Antigravity · **Gemini 4 Neon (Max)**. Worktree `be-tram`, nhánh `be/tram` (tách từ `be/tich-hop` **sau khi** đã gộp việc 17).
- Đọc: `AGENTS.md`, `docs/agent-tasks/quy-uoc-goi-man.md`, `docs/plans/2026-11-26-backend-d1.md` mục "Ràng buộc chung", "Hợp đồng dữ liệu" (Edge Function), **Việc 4**. Code hiện có: `web/app/js/screens/goi6/station-api.js`, `web/app/js/core/store.js` (`SessionResult`).

## Làm

Việc 4 trong kế hoạch: test trước, rồi code.

- Edge Function chạy trên máy bằng `npx supabase@3.4.0 functions serve station`. Khoá `service_role` chỉ lấy từ biến môi trường.
- `station-api.js`: giữ nguyên tên, tham số và dạng trả về của mọi hàm đang có, vì màn C1–C6 không được đổi. Chỉ rẽ sang `station-remote.js` khi `getApiMode() === "live"`.
- Hàng đợi kết quả khi mất mạng phải lưu bền trên máy (dùng `web/app/js/core/storage.js`), để tắt app rồi mở lại vẫn còn.
- Không đổi chữ trên màn. Lỗi `qr_expired` dùng đúng câu "Xin mã mới từ giảng viên".
- Không sửa `web/vision/*`, không sửa file màn của gói khác.

## Xong khi

- Test của việc 4 qua. `cd web && npm test && npm run test:app` vẫn qua. Đã chạy `node web/app/tools/precache.mjs`.
- Commit "Chế độ trạm: Edge Function station và hàng đợi gửi kết quả" lên `be/tram`. Không push.
- Trả lời ngắn bằng tiếng Việt.
