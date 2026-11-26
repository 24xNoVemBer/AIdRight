# Việc 08 — Gói 3: chuẩn bị phiên tập B1–B5

- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High). Nhánh `ui/session-setup`. Thư mục gói: `goi3`.
- Đọc `AGENTS.md`, `docs/agent-tasks/quy-uoc-goi-man.md`, mục 5.2 của kế hoạch, spec mục B1–B5, `web/vision/README.md`.

## Màn

| Màn | Figma | Hướng |
|---|---|---|
| B1 Chọn đạo cụ (CPR, Cầm máu) | 79:6, 79:29 | dọc |
| B2 Đặt máy (CPR, Cầm máu), loa đang tắt, pin yếu | 79:50, 79:67, 79:83, 79:98 | dọc |
| B3 Xoay ngang, tải bộ nhận diện, lỗi mạng | 79:113, 79:122, 79:131 | dọc |
| B4 Căn chỉnh: chưa đạt, đang khoá, Cầm máu | 80:59, 80:84, 80:109 | ngang |
| B5 Mục tiêu cấp 1, tình huống cấp 3, đếm ngược | 80:134, 80:148, 80:162 | ngang theo Figma |

## Hành vi

- **B3 tải bộ nhận diện:** `web/vision/pose.js` tải thư viện MediaPipe và file model từ mạng. Không sửa `pose.js`. Gói này tải trước các URL đó vào Cache Storage (thanh tiến độ thật theo byte), để `sw.js` phục vụ lại khi mất mạng. Ghi cách làm vào `check.md`. Mất mạng → màn lỗi mạng, nút "Thử lại".
- **B3 xoay ngang:** thử `screen.orientation.lock("landscape")`; không được (iOS) thì hiện màn nhắc xoay và chờ `orientation` đổi.
- **B4 căn chỉnh:** mở camera trước, chạy `createVision()`. Điều kiện CPR: thấy người (`person_found`), thấy vai (`debug.shoulders_visible`), đủ sáng (tự đo độ sáng khung hình). Đủ liên tục 2 giây thì khoá rồi sang B5. Câu sửa đọc bằng giọng (`speechSynthesis`, giọng `vi-VN` nếu có) mỗi 6 giây. Cầm máu: chỉ dựng giao diện, điều kiện để người tập tự xác nhận (camera chưa chấm được tay và khăn).
- Có chế độ giả `?fake=1` để chụp ảnh và test mà không cần camera.
- Nền B4 là **luồng camera thật** + lớp tối 74%; khi chụp ảnh dùng `camera-room-neutral.svg`. Không dùng ảnh mẫu trong Figma.
- B5 đếm ngược xong → `ctx.go("b6-cpr" | "b6-cam-mau", {...})` (đúng id trong manifest). Truyền sẵn đối tượng `vision` đã khởi động qua store để B6 dùng tiếp, không mở camera lần hai.

## Xong khi

- Đủ màn và trạng thái, ảnh trong `web/app/docs/goi3/`, `check.md` theo quy ước, ghi rõ đã thử camera thật trên máy tính chưa.
- Test: điều kiện căn chỉnh 2 giây, chế độ giả, tải trước khi mất mạng.
- Commit lên `ui/session-setup`: "Gói 3: chuẩn bị phiên tập B1–B5". Không push.
