# Việc 05b — Sửa Gói 0 sau review

Review của Claude (18/11). Test 9/9 qua, không lỗi console, không CDN, không màu ngoài token. Còn 3 việc:

## 1. Cầm máu "nhấc tay" là LỖI NGUY HIỂM, không phải cảnh báo (chặn)

- Spec (phụ lục Cầm máu) và Figma `B6 Cầm máu · nhấc tay` (80:384) đều ghi: nhấc tay hoặc mở khăn trước khi hết giờ là **lỗi nguy hiểm** → phủ đỏ toàn màn, dừng phiên.
- Bỏ dải hổ phách "ĐÃ NHẤC TAY" và lời nhắc "Đặt tay ép lại lên khăn" (không có trong Figma).
- `Session/HoldTimer state=lifted` dùng cùng `Session/DangerOverlay`, chữ lấy nguyên văn Figma:
  - "✗ LỖI NGUY HIỂM" (icon thật, không dùng glyph)
  - "Ép lại ngay, đừng mở khăn!"
  - "Máu chưa cầm thì chưa được buông tay"
  - "Phiên tạm dừng cho đến khi sửa xong"
- Thêm test: HoldTimer lifted không render dải cảnh báo hổ phách.

## 2. Bỏ chữ tự đặt, không có trong Figma (chặn)

- `Card/Hero type=review` là trạng thái "đến hạn ôn" (Đ2). Bỏ khỏi gallery Đ1, hoặc ghi rõ nhãn "Đ2 · chưa làm". Bỏ chữ "Ôn nhanh · Bài ngắn khoảng 4 phút", "Lần tập gần nhất cách đây 2 tuần".
- Rà **mọi** chuỗi chữ mẫu trong `gallery.js` và component với `E:/Project/First_AIde/design/hifi-ref/figma/*-outline.txt`. Chuỗi nào không có trong Figma/spec thì thay bằng chuỗi có thật gần nhất, rồi liệt kê phần còn lại trong `web/app/docs/check.md` mục "Chữ chưa có nguồn".

## 3. Lời nhắc khi ép nhanh

- Figma chưa có màn "nhịp nhanh". **Han đã chốt (18/11): dùng "Ép chậm hơn"** (đối xứng với "Ép nhanh hơn" có trong Figma) và dải "NHANH". Bỏ "Ép chậm lại một chút".
- Ghi vào `check.md`: nguồn là quyết định của Han 18/11.

## Xong khi

- `npm run test:app` và `npm test` trong `web/` qua hết.
- Chụp lại `web/app/docs/gallery-session-hud.png` và `gallery-app-core.png`.
- Commit mới lên `ui/core-tokens-components`: "Gói 0: sửa lỗi nguy hiểm Cầm máu và chữ chưa có nguồn". Không push.
