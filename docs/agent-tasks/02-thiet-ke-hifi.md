# Việc 02 — Thiết kế hi-fi (2 hướng độc lập)

- Người giao: Claude (điều phối, review).
- Người làm: 2 agent Antigravity · Gemini 4 Carbon (High), mỗi agent một worktree và làm **độc lập**.
- Không đọc nhánh của agent kia.

Đọc `AGENTS.md` trước. **Riêng việc này có một ngoại lệ:** được đề xuất hệ thị giác mới (màu, chữ, bo góc, bóng, minh hoạ) thay cho token Figma hiện tại. Mọi quy tắc khác trong AGENTS.md vẫn giữ nguyên.

## Bối cảnh

- Bản low-fi hiện tại đã ổn về luồng, bố cục và chữ. Đó là Figma `0R6q7yDNWMyeBdWrxbrrhP`, 3 trang ghi trong AGENTS.md.
- Việc này là nâng lên **hi-fi**: hệ thị giác, chi tiết, trạng thái, cảm giác thương hiệu.
- Người dùng: học sinh, sinh viên và người lớn ở Việt Nam, tự tập sơ cứu với búp bê CPR. Điện thoại đặt trên sàn, camera quay người tập.

## Skill phải dùng

Hai skill đã cài sẵn:
- **`impeccable`** (chính):
  - Làm đúng quy trình của skill: context → hướng thiết kế → dựng → critique → polish.
  - Ghi hệ thiết kế vào `DESIGN.md`.
- **`design-taste-frontend`**: chỉ tham khảo cho các nguyên tắc chống "AI slop". Skill này viết cho website, nên không áp bố cục landing page vào app.

## Ảnh tham khảo (đã xuất sẵn, KHÔNG cần Figma MCP)

Token Figma của MCP `figma` đang hết hạn. **Không gọi MCP figma.** Mọi ảnh cần dùng đã được xuất sẵn vào thư mục dùng chung (đường dẫn tuyệt đối, nằm ngoài worktree):

`E:/Project/First_AIde/design/hifi-ref/`
- `lowfi/`: ảnh các màn low-fi hiện tại của First AIde, gồm:
  - `trang-chu-nguoi-moi.png`, `trang-chu-dang-hoc.png`;
  - `b6-dung-nhip.png`, `b6-tay-roi-nguc.png`;
  - `b7-ket-qua-dat.png`, `hop-goi-115.png`;
  - `design-system.png` (token và component hiện tại).
- `cosign/`: ảnh từ Figma CoSign (`KMKXIfYBQBL0mCd550tdDQ`), gồm:
  - minh hoạ: `no-wifi`, `empty`, `complete`, `404`, `quit`, `welcome-1/2`, `landing`;
  - `components-page.png`;
  - `hifi-phase1-overview.png`;
  - `misc-assets.png`.

Hai lưu ý về ảnh tham khảo:
- Ảnh B6 low-fi có nền là ảnh mẫu có mặt người thật. Chỉ xem bố cục, **không** chép ảnh đó vào thiết kế.
- Thư mục `hifi-ref` không được commit. Asset nào dùng thì chép vào thư mục của mình.

## Tham khảo CoSign

- CoSign là dự án cùng nhóm, **được phép lấy asset**.
- Chỉ học cách làm, không chép giao diện CoSign: tông cobalt sáng, minh hoạ phẳng có nhân vật, thẻ trắng bo tròn.
- First AIde là app sơ cứu, phải có bản sắc riêng.
- Minh hoạ CoSign có vài mảng tím (#9370DB). Khi dùng phải đổi sang màu khác trong bảng màu của mình, vì app cấm màu tím.
- Asset lấy về lưu ở `design/hifi/<hướng>/assets/`, kèm `SOURCES.md` ghi node id gốc.

## Phạm vi đợt này: 5 màn chính

| Màn | Kích thước | Ghi chú |
|---|---|---|
| Trang chủ (người mới) | 390×844 | có nút nổi gọi 115 |
| Trang chủ (đang tập dở) | 390×844 | thẻ chính có dòng kết quả lần trước |
| B6 phiên tập: đúng nhịp | 844×390 | nền camera: dùng ảnh giả trung tính (khối màu hoặc ảnh không có người thật) |
| B6 phiên tập: cảnh báo "Tay rời ngực" | 844×390 | dải hổ phách ở đáy |
| B7 kết quả | 390×844 | |

- Chữ, luồng và quy tắc hành vi lấy từ Figma low-fi và spec mục 5. Quy tắc B6 và nút 115 trong AGENTS.md là bắt buộc.
- Không màu tím, không emoji, không glyph unicode thay icon.
- Dùng một bộ icon thật, cùng nét.

## Đầu ra (trong worktree của mình)

Ghi vào `design/hifi/<hướng>/`, với `<hướng>` là tên nhánh bỏ `ui/`, ví dụ `hifi-a`:
- `DESIGN.md`:
  - hướng thiết kế (1 đoạn);
  - token mới: màu kèm tỷ lệ tương phản, chữ, khoảng cách, bo góc, bóng;
  - component chính;
  - lý do các lựa chọn.
- `screens/*.html`:
  - mỗi màn một file HTML/CSS tĩnh, đúng kích thước khung;
  - font phải hỗ trợ đủ dấu tiếng Việt.
- `screens/*.png`: ảnh chụp từng màn, đúng kích thước.
- `critique.md`:
  - tự chấm theo quy trình critique của impeccable;
  - liệt kê những gì đã sửa sau lần chấm đó.

Commit lên nhánh của mình, thông điệp "Hi-fi <hướng>: 5 màn chính". Không push. Không sửa file ngoài `design/hifi/<hướng>/`.

## Xong khi

- Đủ 5 màn (HTML + PNG), `DESIGN.md` và `critique.md`, tất cả đã commit.
- Trả lời ngắn bằng tiếng Việt: hướng thiết kế trong 2–3 câu và những điểm còn băn khoăn.
