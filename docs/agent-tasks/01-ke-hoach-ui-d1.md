# Việc 01 — Kế hoạch dựng UI Đ1 (chưa code)

Người giao: Claude (review). Người làm: Antigravity · Gemini 4 Carbon (High).
Đọc `AGENTS.md` trước. Mọi quy tắc trong đó là bắt buộc.

## Mục tiêu

Viết một bản kế hoạch để dựng UI các màn Đ1. **Đợt này không viết code app.**
Sau khi review xong bản này, mình sẽ giao các việc code tiếp theo, có thể cho nhiều agent chạy song song.

## Việc cần làm

1. Đọc:
   - `AGENTS.md`;
   - mục 5 của `docs/specs/2026-11-14-ui-ux-mvp-design.md`;
   - `web/vision/README.md` (phần hợp đồng JSON).
2. Đọc Figma file `0R6q7yDNWMyeBdWrxbrrhP` (3 trang ghi trong AGENTS.md) qua MCP `figma`.
   - Bắt đầu bằng `check_api_key`. Sau đó dùng `get_file_nodes` cho các node 71:2, 71:3, 71:6.
   - Không gọi `get_file` cho cả file vì quá nặng.
   - Nếu MCP lỗi hoặc không có quyền, ghi rõ lỗi đó trong kế hoạch.
   - Khi đó dừng lại, **không đoán** giao diện.
3. Viết `docs/plans/ui-d1-plan.md` gồm các mục sau.
   - **Nền tảng:**
     - So sánh (a) Expo/React Native, nhúng `web/vision` qua WebView, với (b) PWA.
     - Tiêu chí: chạy camera + MediaPipe trên Android/iOS, màn ngang khi tập, gọi `tel:115`, offline, thời gian làm đến 25/11.
     - Đề xuất MỘT hướng, kèm lý do và rủi ro.
   - **Cấu trúc thư mục** của app (chỉ mô tả, chưa tạo).
   - **Token:** bảng ánh xạ biến Figma (màu, khoảng cách, bo góc, kiểu chữ) sang token trong code.
   - **Component:** danh sách lấy từ trang Design system, mỗi component kèm các biến thể.
   - **Màn hình:** danh sách các màn Đ1, mỗi màn ghi node id Figma, trạng thái và component dùng.
   - **Chia việc song song:** chia thành các gói độc lập, mỗi gói một nhánh `ui/<tên>`.
     - Ghi gói nào phụ thuộc gói nào.
     - Gói token + component phải làm trước.
   - **Câu hỏi:** những chỗ spec và Figma lệch nhau, hoặc chưa rõ.
4. Commit file kế hoạch lên nhánh hiện tại, với thông điệp "Kế hoạch UI Đ1".
   - Không push.
   - Không tạo file nào khác.

## Xong khi

- `docs/plans/ui-d1-plan.md` đã có đủ các mục trên và đã được commit.
- Trả lời ngắn bằng tiếng Việt, gồm: nền tảng đề xuất, số gói việc, và các câu hỏi còn mở.
