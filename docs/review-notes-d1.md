## Gói 1 (3db756a) — duyệt
- Nên sửa lúc hoàn thiện: chữ trong khung "minh hoạ" của A0/A0c (ví dụ "Điện thoại trên chân máy, nhìn người đang tập") là mô tả chỗ đặt hình trong low-fi; nên thay bằng Illustration/* thật (h4-dat-may.svg…) và đưa chữ vào aria-label, không hiện như chú thích.

## Gói 4 cb41e73 — DUYỆT
- 15 ảnh đúng 844×390; nhanh = "Ép chậm hơn" + dải NHANH; nhấc tay cầm máu = phủ đỏ chữ 80:384; không đếm ép/hơi.
- Chữ tự ghép cần hỏi: lệnh phủ đỏ cho long_pause / skipped_compressions; "Thực hiện theo tình huống" (cấp 3); "Thổi 5 hơi" (đuối nước).
- Đề xuất Gói 0: SessionHud giữ trạng thái resolved liên tiếp (vòng gộp).

## Gói 3 ab8ce14 — DUYỆT
- 15 ảnh; sw.js thêm cache vision riêng (đúng brief); đã thử camera thật.
- Chữ tự ghép trong luồng động: tay trái, tên đạo cụ, "Bật thêm đèn để camera nhìn rõ hơn".

## Gói 5 18b4b13 — DUYỆT
- 14 ảnh; lỗi nguy hiểm đặt đầu; chữ tự ghép: "Đã mở cấp 2", "Chưa tải · 9 MB", "Đã xoá toàn bộ lịch sử trên máy."

## Tích hợp
- ui/d1-tich-hop = Gói 1+3+4+5: 36+14 test qua; luồng Home→B1..B6(fake)→B7 đọc đúng kết quả.
- LỖI cần sửa (Gói 0b): sw.js cache-first với CACHE_NAME cố định → sau cập nhật vẫn chạy bản cũ. Đổi tên cache theo hash precache.json.
- B4 ?fake=1 vẫn xin quyền camera.

## Gói 6 025fe58 — DUYỆT
- 19 ảnh; C4 có cờ STATION_TEST_DANGER_MODE mặc định "dung" (chờ cố vấn y tế); lớp dưới 18 chỉ mã HS; C5t không điểm. Chữ tự ghép: "Chờ gửi về lớp".

## Gói 7 6e164c5 — DUYỆT
- 15 ảnh 1440x900; chỉ sửa web/instructor + package.json; 7 test; không gọi mạng. Chữ tự đặt: các câu "Vui lòng nhập…", cột CSV, "1 lớp đã xong".

## Gói 2 b10b929 — DUYỆT
- 15 ảnh; truyền variant/skill sang b1-dao-cu. Chữ ghép động: "Bắt đầu/Tập tiếp cấp N", phụ đề biến thể, 2 thẻ cầm máu dùng câu Phụ lục, "Chưa có điểm. Đạt khi từ 80 điểm…".

## Tích hợp đủ Gói 1–7 (0761f00)
- Sửa: B6 đọc cap (trước chỉ level → bài cấp 1 chạy thành cấp 2); B1–B5 chuyển tiếp skill; test B7 cũ chờ màn A1 giả.
- Kiểm: cap=1 nguoi-lon ep-dung-nhip → B6 Cấp 1 → B7, kết quả lưu level 1, skill đúng.

## Hoàn thiện 1a54064 — DUYỆT, đã gộp
- sw.js?v=<version từ precache.json>; cache theo version, xoá cache cũ, giữ vision; tự tải lại 1 lần, không tải lại ở B4–B6. Kiểm trên trình duyệt: từ bản cũ v1 → bản mới sau 1–2 lần tải lại.
- B4 ?fake=1 không gọi getUserMedia (có test).

## Hoàn thiện e2017ae — DUYỆT, đã gộp
- A0 trang 1 dùng hình đặt máy thật, chữ mô tả vào aria-label. A0 trang 2, 3 và A0c xin quyền chưa có hình (H7, H8, H9) nên giữ pictogram, bỏ chữ mô tả.
- SessionHud giữ "đã sửa" liên tiếp sau lỗi nguy hiểm; bỏ đoạn mồi trong session-view.
