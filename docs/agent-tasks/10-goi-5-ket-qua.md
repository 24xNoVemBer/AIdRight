# Việc 10 — Gói 5: kết quả B7, Tiến độ, Cá nhân

- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High). Nhánh `ui/results-tabs`. Thư mục gói: `goi5`.
- Đọc `AGENTS.md`, `docs/agent-tasks/quy-uoc-goi-man.md`, mục 5.1, 5.2 của kế hoạch, spec mục B7, A2, A3.

## Màn

| Màn | Figma | Hướng |
|---|---|---|
| B7 Tóm tắt đạt, chưa đạt (ngang) | 92:992, 92:1012 | ngang |
| B7 Kết quả đạt, chưa đạt, Cầm máu, gián đoạn | 79:143, 79:199, 79:274, 79:311 | dọc |
| A2 Tiến độ, A2 trống | 77:150, 77:207 | dọc |
| A3 Cá nhân, A3.1 Cài đặt phiên tập, A3.2 Quyền riêng tư, A3.2 xác nhận xoá, A3.3 Trợ giúp & an toàn, A3.4 Mở chế độ trạm | 77:295, 77:335, 77:378, 91:707, 77:396, 77:471 | dọc |

## Hành vi

- B7 đọc `SessionResult` mới nhất từ store (kiểu trong `js/core/store.js`). Bản ngang hiện ngay khi phiên xong; người tập xoay dọc hoặc bấm thì sang bản chi tiết. Theo đúng `design/hifi/final/screens/b7-ket-qua-dat.html`.
- Lỗi nguy hiểm đặt lên đầu. "So với lần trước" là thẻ riêng. Mở khoá cấp mới theo spec. Nút "Tập lại" → B1 cùng bài; "Về module" → A1 (Gói 2, màn chờ).
- A2 đọc danh sách kết quả, nhóm theo ngày; trống thì hiện A2 trống. Không làm phần Đ2 (Tổng quan, lỗi hay mắc, lịch ôn).
- A3.1 lưu cài đặt vào store (âm lượng, tiếng bíp, …) đúng các mục trong Figma.
- A3.2 xoá dữ liệu: hộp xác nhận, xoá thật toàn bộ store.
- A3.3 không có nút 115 nổi (nút 115 chỉ ở Trang chủ).
- Dữ liệu mẫu cho `?state=` lấy đúng số trên Figma.

## Xong khi

- Đủ màn và trạng thái, ảnh trong `web/app/docs/goi5/`, `check.md` theo quy ước.
- Test: B7 đúng thứ tự (lỗi nguy hiểm trước), gián đoạn không tính chưa đạt, xoá dữ liệu xoá hết.
- Commit lên `ui/results-tabs`: "Gói 5: kết quả B7, Tiến độ, Cá nhân". Không push.
