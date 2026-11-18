# Việc 07 — Gói 1: chào, quyền camera, Trang chủ, nút 115

- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High). Nhánh `ui/home-onboarding`. Thư mục gói: `goi1`.
- Đọc `AGENTS.md`, `docs/agent-tasks/quy-uoc-goi-man.md`, mục 5.1 của `docs/plans/ui-d1-plan.md`.

## Màn (dọc 390×844)

| Màn | Figma | Ghi chú |
|---|---|---|
| A0 Chào 1/3, 2/3, 3/3 | 76:6, 76:19, 76:32 | Có pictogram; nút bỏ qua/tiếp theo đúng Figma |
| A0 An toàn | 76:45 | Phải bấm "Tôi hiểu" mới đi tiếp |
| A0c Quyền camera | 76:71 | Giải thích trước, bấm mới gọi `getUserMedia` |
| A0c bị từ chối (iOS, Android) | 76:84, 76:99 | Chọn bản theo `navigator.userAgent`, `?state=` để xem cả hai |
| Trang chủ người mới, đang học | 76:114, 76:146 | Theo đúng `design/hifi/final/screens/trang-chu-*.html` |
| Hộp gọi 115 | 177:778 | Mở từ nút nổi 115 |

## Hành vi

- Lần đầu mở app: A0 → An toàn → Quyền camera → Trang chủ. Lưu cờ vào store; lần sau vào thẳng Trang chủ.
- Trang chủ đọc tiến độ từ store: chưa có phiên nào là "người mới", có phiên dở là "đang học". Dòng "Lần trước chưa đạt: …" chỉ hiện khi phiên gần nhất của bài đó chưa đạt (spec mục Trang chủ).
- "Tập ngay" → `ctx.go("b1-dao-cu", { module, cap })` (id lấy đúng từ manifest). Thẻ module → id màn A1 (Gói 2, hiện là màn chờ).
- Thanh tab: Tập (Trang chủ), Tiến độ, Cá nhân (Gói 5, hiện là màn chờ).
- Nút 115 chỉ có ở Trang chủ, đúng quy tắc trong AGENTS.md. Chỉ nút trong hộp là `tel:115`. Danh sách chừa đáy `--space-88`.

## Xong khi

- Đủ màn và trạng thái trên, ảnh chụp trong `web/app/docs/goi1/`, `check.md` theo quy ước.
- Test: luồng lần đầu/lần sau, nút 115 chỉ ở Trang chủ, dòng "Lần trước chưa đạt" ẩn/hiện đúng.
- Commit lên `ui/home-onboarding`: "Gói 1: chào, quyền camera, Trang chủ, nút 115". Không push.
