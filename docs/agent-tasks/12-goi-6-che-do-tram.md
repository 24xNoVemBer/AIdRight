# Việc 12 — Gói 6: chế độ trạm ở lớp (C1–C6)

- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High). Nhánh `ui/station-mode` (tách từ `ui/d1-tich-hop`, đã có bộ máy phiên tập Gói 4). Thư mục gói: `goi6`.
- Đọc `AGENTS.md`, `docs/agent-tasks/quy-uoc-goi-man.md`, mục 5.2 và 7 của kế hoạch `docs/plans/ui-d1-plan.md` (nhánh `ui/plan-d1`), spec mục C (chế độ trạm), `web/vision/README.md`.

## Màn (id đã có trong `manifest.js`, đang `module: null`)

C1 `c1-mo-tram`, C2 `c2-thiet-lap-tram`, C3 `c3-chon-ten`, C4 `c4-luot-tap`, C5 `c5-ket-qua-ngan`, C5t `c5t-da-ghi-lai`, C6 (xem manifest). Trạng thái và node Figma lấy đúng `figmaByState` trong manifest.

- Được sửa `manifest.js` **chỉ** ở các mục Gói 6: điền `module: "./js/screens/goi6/<file>.js"`. Không đụng mục gói khác.

## Hành vi

- **Chưa có máy chủ.** Mọi dữ liệu lớp, học viên, QR, PIN lấy từ `fixtures/goi6.js` qua một lớp `js/screens/goi6/station-api.js` (hàm async, sau này thay bằng API thật). Không gọi mạng.
- C1 quét QR: dùng camera sau nếu có `BarcodeDetector`; không có thì hiện ô nhập mã. QR hết hạn → chữ Figma "Xin mã mới từ giảng viên".
- C3: lớp thí điểm, học viên dưới 18 (chỉ mã HS, không hiện tên), chưa có học viên, "Tên chưa có" cho nhập tạm.
- C4 dùng lại bộ máy phiên tập `web/app/js/session/` và HUD Gói 4 (không sao chép, import). Lượt tập ở trạm cũng không hiện số lần ép.
- **C4 kiểm tra – lỗi nguy hiểm: chưa chốt.** Figma có 2 bản (`kiem-tra-ban-dung` 82:328, `kiem-tra-ban-chi-ghi` 82:336), đang chờ cố vấn y tế. Dựng **cả hai**, chọn bằng một cờ cấu hình `STATION_TEST_DANGER_MODE` (`"dung"` | `"chi-ghi"`) trong `station-api.js`, mặc định `"dung"`. Ghi rõ trong `check.md` là chờ quyết định.
- C5t "Đã ghi lại" không lộ điểm (đúng spec).
- C6 thoát trạm bằng PIN; mất mạng thì báo theo Figma, kết quả lượt giữ trong store chờ gửi.

## Xong khi

- Đủ màn và trạng thái, ảnh trong `web/app/docs/goi6/`, `check.md` theo quy ước.
- Test: QR hết hạn, lớp dưới 18 không lộ tên, cờ C4 đổi đúng hành vi, C5t không có điểm, thoát cần đúng PIN.
- Commit lên `ui/station-mode`: "Gói 6: chế độ trạm". Không push.
