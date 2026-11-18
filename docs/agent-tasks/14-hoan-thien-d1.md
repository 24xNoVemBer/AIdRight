# Việc 14 — Hoàn thiện Đ1 sau khi gộp

- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High). Nhánh `ui/hoan-thien` (tách từ `ui/d1-tich-hop`, đã đủ Gói 1–7).
- Đọc `AGENTS.md`, `docs/agent-tasks/quy-uoc-goi-man.md`, `docs/review-notes-d1.md`.
- Việc này **được sửa** các file dùng chung ghi ở từng mục dưới đây. Ngoài các mục đó thì giữ nguyên. Không sửa `web/vision/*`.

## 1. App luôn nhận bản mới (`web/app/sw.js`, `web/app/tools/precache.mjs`)

- Lỗi: `sw.js` lấy từ cache trước, tên cache cố định `first-aide-app-v1`, nên sau khi cập nhật code, người dùng vẫn chạy bản cũ.
- Sửa: `precache.mjs` ghi thêm trường `version` (băm nội dung mọi file trong danh sách) vào `precache.json`. `sw.js` đặt tên cache theo `version`, xoá cache cũ khi `activate` (giữ cache vision `first-aide-vision-v1`). Dùng `skipWaiting` + `clients.claim`. Trang tự tải lại một lần khi có service worker mới (`controllerchange`), không tải lại giữa phiên tập B4–B6.
- Test: đổi một file → `version` đổi; cache cũ bị xoá; cache vision còn nguyên.

## 2. B4 chế độ giả không mở camera (`web/app/js/screens/goi3/b4-can-chinh.js`)

- Lỗi: `?fake=1` vẫn gọi `getUserMedia`.
- Sửa: khi `fake` có giá trị thì không gọi `getUserMedia` và không gọi `createVision`; dùng nền `camera-room-neutral.svg`.
- Test: chế độ giả không chạm `navigator.mediaDevices`.

## 3. Ảnh minh hoạ thật ở A0/A0c (`web/app/js/screens/goi1/*`, `web/app/css/screens/goi1.css`)

- Lỗi: khung minh hoạ đang hiện chữ mô tả chỗ đặt hình của bản low-fi (ví dụ "Điện thoại trên chân máy, nhìn người đang tập").
- Sửa: dùng component `Illustration` có sẵn (`js/components/illustration.js`) với hình tương ứng. Chữ mô tả chuyển vào `aria-label`, không hiện trên màn. Nếu chưa có hình phù hợp thì ghi vào `check.md`, **không tự vẽ hình mới có người thật**.
- Chụp lại ảnh Gói 1 bị ảnh hưởng.

## 4. "Đã sửa" giữ đúng khi hiện liên tiếp (`web/app/js/components/session-hud.js`, `web/app/js/screens/goi4/session-view.js`)

- Hiện `session-hud.js` hạ `resolved` về `ok` nếu lần render liền trước không phải `danger`, nên Gói 4 phải mồi qua `danger` để giữ "đã sửa".
- Sửa: cho phép `resolved` liên tiếp sau một lần `danger`; bỏ đoạn mồi trong `session-view.js`.
- Vẫn giữ quy tắc: "đã sửa" chỉ có sau lỗi nguy hiểm, không có sau cảnh báo.

## Xong khi

- `cd web && npm test && npm run test:app && npm run test:instructor` qua hết.
- Chạy `node web/app/tools/precache.mjs`, chụp lại ảnh các màn bị ảnh hưởng.
- Ghi `web/app/docs/hoan-thien/check.md`: từng mục đã sửa, cách kiểm, ảnh trước/sau.
- Commit lên `ui/hoan-thien`: "Hoàn thiện Đ1: cập nhật bản mới, B4 giả, minh hoạ A0, đã sửa B6". Không push.
