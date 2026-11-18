# Việc 06 — Gói 0b: vỏ app chung

- Người làm: 1 agent Antigravity · Gemini 4 Carbon (High). Nhánh `ui/app-shell` (đã có Gói 0).
- Đọc `AGENTS.md`, `docs/plans/ui-d1-plan.md`, `docs/agent-tasks/quy-uoc-goi-man.md`.
- Mục tiêu: dựng khung để các Gói 1, 3, 4, 5 làm song song mà **không đụng file của nhau**.

## Việc cần làm (trong `web/app/`)

1. **Router** `js/core/router.js`
   - Định tuyến bằng hash: `#/<id>?state=<trạng thái>`.
   - Mỗi màn là một module ES xuất `{ id, orientation: "portrait" | "landscape", render(ctx) → HTMLElement, destroy?() }`.
   - `ctx` gồm: `params`, `store`, `go(id, params)`, `back()`.
   - Màn chưa có file thì hiện màn chờ "Chưa làm: <id>", không lỗi.
2. **Danh mục màn** `js/screens/manifest.js`
   - Liệt kê **mọi màn Đ1** của khu A và B theo mục 5.1, 5.2 của kế hoạch (bỏ Đ2). Mỗi dòng: `id` (chữ thường không dấu, ví dụ `home`, `a0-chao-1`, `b6-cpr`), `figma` (node id), `goi` (1, 2, 3, 4, 5), `orientation`, `module` (đường dẫn file màn sẽ có), danh sách `states`.
   - Một màn Figma có nhiều trạng thái thì gộp thành một `id` với nhiều `states` (ví dụ `b6-cpr` có `dang-do`, `dung-nhip`, `cham`, `nhanh`, `tay-roi-nguc`, …).
   - Khu C, D: chỉ liệt kê, chưa cần đường dẫn.
   - CSS riêng từng gói `css/screens/<gói>.css` (tạo file rỗng sẵn cho gói 1–5), router tự nạp.
3. **Kho dữ liệu** `js/core/store.js` + `js/core/storage.js`
   - Lưu trên máy (IndexedDB, dự phòng localStorage, mọi lệnh bọc try/catch).
   - Dữ liệu: hồ sơ (đã qua chào/an toàn/quyền camera chưa, tên hiển thị), tiến độ theo module · biến thể · cấp, danh sách kết quả phiên.
   - Định nghĩa kiểu `SessionResult` (JSDoc) theo spec mục B7 và B6x: module, biến thể, cấp, thời điểm, thời lượng, đạt/chưa đạt/gián đoạn, điểm (cấp 3), từng bước (đúng / sai / không thấy / chưa chấm), chỉ số (nhịp trung bình, % trong 100–120, khoảng dừng dài nhất, số lần tay rời ngực, độ sâu "chưa đo"), lỗi nguy hiểm, dòng thời gian lỗi, tốc độ khung hình. Đây là hợp đồng giữa Gói 4 (ghi) và Gói 5 (đọc).
4. **Khung xem trên máy tính**
   - `index.html`: trên màn rộng thì đặt app trong khung điện thoại đúng kích thước theo `orientation`; `?frame=0` để tắt khung.
   - `dev.html`: danh sách mọi `id` × `state` trong manifest, mỗi dòng là link mở màn, kèm trạng thái "đã làm / chưa làm".
5. **Công cụ** `tools/`
   - `shoot.mjs [gói]`: dùng Chrome/Edge headless chụp mọi `id` × `state` của gói (hoặc tất cả) ra `docs/<gói>/<id>-<state>.png` đúng kích thước.
   - `precache.mjs`: quét `web/app/` sinh `precache.json`; `sw.js` đọc file này thay cho danh sách viết tay.
6. **Dữ liệu mẫu** `js/fixtures/`: tạo file rỗng `goi1.js` … `goi5.js` và `common.js` (người dùng mẫu "Lan", tiến độ CPR cấp 2 60%, một `SessionResult` đạt và một chưa đạt lấy đúng số từ Figma B7).
7. **Test**: router (màn thiếu, tham số), store (lưu/đọc, khi storage lỗi), manifest (không có màn Đ2, id không trùng).

## Không làm

- Không dựng nội dung màn nào. Không sửa component Gói 0 (cần thì ghi đề xuất vào `docs/goi0b/check.md`).

## Xong khi

- `dev.html` mở được, mọi link ra màn chờ hoặc màn đúng, không lỗi console.
- `npm test` và `npm run test:app` qua hết.
- Commit lên `ui/app-shell`: "Gói 0b: vỏ app, router, kho dữ liệu, công cụ chụp". Không push.
