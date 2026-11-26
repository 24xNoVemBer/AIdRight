# AIdRight

> *Your AI aide for first aid.*

**AIdRight** là huấn luyện viên sơ cứu trong điện thoại. Camera **bắt lỗi ngay lúc người tập đang làm sai** và sửa bằng lời nhắc tiếng Việt. Sản phẩm dùng cho mọi nạn nhân, bắt đầu từ **hồi sinh tim phổi (CPR)**: module 1 là CPR (demo bằng tình huống trẻ đuối nước), module 2 là **cầm máu bằng ép trực tiếp**.

> ⚠️ **Đây là công cụ luyện tập.** Không dùng trong lúc cấp cứu thật và không cấp chứng chỉ sơ cứu. Gặp nạn nhân thật: gọi **115** ngay.

## Vấn đề

Người Việt thường có mặt và muốn cứu, nhưng làm theo thói quen dân gian có hại:

| Tình huống | Thói quen sai |
|---|---|
| Trẻ đuối nước | Vác dốc ngược rồi chạy |
| Co giật | Nhét đũa, thìa vào miệng; đè giữ tay chân |
| Rắn cắn | Garô chặt, đắp lá, rạch nặn máu |

Video và tờ rơi không sửa được động tác. Một giảng viên không quan sát kịp 30 học viên cùng lúc.

## Giải pháp

Đặt điện thoại trên chân máy, chéo 45° so với người tập. Camera theo dõi người tập và:

- **Bắt lỗi chết người tức thì** (ví dụ nhấc búp bê lên trong tình huống đuối nước → *"Đặt xuống! Đừng vác chạy, thổi ngạt 5 hơi!"*).
- **Chấm từng bước** theo quy trình chuẩn: kiểm tra phản ứng, 5 hơi thổi đầu, chu kỳ 30 ép : 2 thổi, nhịp 100–120 lần/phút. Camera không đo độ sâu ép hay thể tích thổi.
- **Học theo 3 cấp** cho mỗi module: tập từng kỹ năng → làm theo quy trình có nhắc → tình huống không nhắc, có chấm điểm. Ôn lại sau 2–4 tuần.
- **Chế độ trạm ở lớp học:** mỗi trạm một điện thoại dùng chung, học viên chọn tên mình mỗi lượt. Giảng viên xem kết quả từng người trên web và xuất **bản ghi luyện tập** (không phải chứng chỉ).
- Video xử lý ngay trên máy, không tải lên; chỉ gửi đi các con số kết quả.

Bên trả tiền đầu tiên là **đơn vị đào tạo sơ cứu và Chữ thập đỏ**; doanh nghiệp (Thông tư 19/2016/TT-BYT) và trường học đi qua các đơn vị này. Cá nhân dùng miễn phí.

## Tài liệu

### Trong repo

| File | Nội dung |
|---|---|
| [docs/BAN-GIAO.md](docs/BAN-GIAO.md) | **Bắt đầu từ đây:** đã làm gì, chạy thử app/web/backend thế nào, việc tiếp theo |
| [docs/specs/2026-11-14-huong-c-design.md](docs/specs/2026-11-14-huong-c-design.md) | Định hướng sản phẩm (hướng C): module, đạo cụ, 3 cấp học, người trả tiền, chức năng chính |
| [docs/specs/2026-11-14-ui-ux-mvp-design.md](docs/specs/2026-11-14-ui-ux-mvp-design.md) | Thiết kế UI/UX cho MVP: bộ chuẩn thiết kế, sơ đồ, từng màn (nhãn Đ1/Đ2), link prototype. Phụ lục nội dung chuyên môn là bản nháp chờ cố vấn y tế |
| [docs/plans/2026-11-15-figma-ui-mvp.md](docs/plans/2026-11-15-figma-ui-mvp.md) | Kế hoạch dựng bộ màn MVP trên Figma |
| [docs/plans/2026-11-14-sua-de-xuat-vong-1.md](docs/plans/2026-11-14-sua-de-xuat-vong-1.md) | Kế hoạch sửa bản đề xuất Vòng 1 theo hướng C |
| [docs/specs/2026-11-10-ui-ux-design.md](docs/specs/2026-11-10-ui-ux-design.md) | Spec UI cũ (10/11), đã được spec MVP thay thế |
| [web/vision/README.md](web/vision/README.md) | Thị giác máy trên trình duyệt: đo nhịp, tay trên ngực, nhấc búp bê; hợp đồng JSON cho app |

### Liên kết ngoài

| Tài liệu | Link | Ghi chú |
|---|---|---|
| Bản đề xuất Vòng 1 | [Claude Docs](https://claude.ai/artifact/MP78g6xCWAnNTHQzRx83Sr) | Đã sửa theo hướng C |
| Bộ chuẩn thiết kế | [Figma · Design system](https://www.figma.com/design/0R6q7yDNWMyeBdWrxbrrhP/?node-id=71-2) | 25 thành phần, 26 biến, 12 kiểu chữ |
| Màn app học viên | [Figma · MVP – App](https://www.figma.com/design/0R6q7yDNWMyeBdWrxbrrhP/?node-id=71-3) | 84 khung: tự tập (A), phiên tập (B), chế độ trạm (C) |
| Màn web giảng viên | [Figma · MVP – Web](https://www.figma.com/design/0R6q7yDNWMyeBdWrxbrrhP/?node-id=71-6) | 18 khung (D) |
| Sơ đồ luồng | [FigJam](https://www.figma.com/board/OCWGUog4AvmS1hbgvsUYEa) | |

Các trang Figma cũ (bộ màn 12/11 và v1) vẫn còn trong file, tên có đuôi "– lưu trữ".

**Prototype bấm được** (mỗi link mở thẳng một luồng; trong phiên tập, trạng thái tự chuyển sau 1,5–3,5 giây):

| Luồng | Link |
|---|---|
| 1 Lần đầu mở app | [mở](https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=76-6&starting-point-node-id=76-6) |
| 2 Tự tập CPR cấp 1 | [mở](https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=76-146&starting-point-node-id=76-146) |
| 3 Tự tập Cầm máu cấp 1 | [mở](https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=76-277&starting-point-node-id=76-277) |
| 4 Phiên có lỗi nguy hiểm | [mở](https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=80-148&starting-point-node-id=80-148) |
| 5 Trạm – lượt tập | [mở](https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=77-471&starting-point-node-id=77-471) |
| 6 Trạm – lượt kiểm tra | [mở](https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=92-725&starting-point-node-id=92-725) |
| 7 Web giảng viên | [mở](https://www.figma.com/proto/0R6q7yDNWMyeBdWrxbrrhP/?node-id=83-6&starting-point-node-id=83-6) |

Các link trên đang ở chế độ riêng tư của chủ sở hữu. Thành viên khác cần được chia sẻ quyền xem hoặc sửa trong Claude và Figma mới mở được.

### Phân vai

| Người | Vai | Việc chính |
|---|---|---|
| Han (kỹ thuật 1) | Thị giác máy tính | Nhận diện tư thế, đo nhịp ép, bộ bắt lỗi, thiết kế UI/UX, đánh giá |
| Vinh (kỹ thuật 2) | Ứng dụng | App Android + iOS, máy trạng thái phiên tập, lời nhắc giọng nói, web giảng viên |
| Kinh tế | Khách hàng và hồ sơ | Tiếp cận đơn vị đào tạo và Chữ thập đỏ, tìm cố vấn, mô hình kinh doanh |
| Cố vấn y tế (ngoài đội, chưa có) | Duyệt chuyên môn | Duyệt quy trình, ngưỡng đạt, danh sách lỗi nguy hiểm |

## Cấu trúc thư mục

```
.
├── design/
│   └── screens.html          # Nguồn HTML bộ màn cũ (12/11), đã được bộ màn Figma MVP thay thế
├── docs/
│   ├── specs/                # Định hướng sản phẩm và thiết kế UI/UX
│   └── plans/                # Kế hoạch thực hiện
├── kill_test_1/              # Thử nghiệm: đo nhịp ép tim từ camera
│   ├── cpr_rate.py           # Trích cổ tay (MediaPipe Pose), lọc 1–3 Hz, đếm đỉnh + FFT, chấm điểm
│   ├── scan.py               # Quét video dài, tìm đoạn ép tim liên tục
│   ├── export_fixtures.py    # Xuất dữ liệu mẫu để test bản web khớp bản Python
│   └── labels.csv            # Nhịp đếm tay của các clip thử
└── web/                      # Bản web Vòng 1
    └── vision/               # Đo nhịp, tay trên ngực, nhấc búp bê trên trình duyệt (xem web/vision/README.md)
```

## Kill test 1: đo nhịp ép tim từ camera

Câu hỏi: camera điện thoại có đo được nhịp ép tim đủ chính xác không? Mức qua: sai số ≤ 5 lần/phút ở ≥ 8/10 clip.

### Cài đặt

```bash
pip install mediapipe opencv-python numpy scipy
```

Tải model MediaPipe Pose (~9 MB) vào `kill_test_1/`:

```bash
curl -L -o kill_test_1/pose_landmarker_full.task https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task
```

### Chạy

```bash
cd kill_test_1
python cpr_rate.py selftest                 # thử phần xử lý tín hiệu, không cần video
python scan.py clips_raw/*.mp4              # tìm đoạn ép liên tục trong video dài
python cpr_rate.py score clips labels.csv   # chấm điểm so với nhịp đếm tay
```

`labels.csv` có các cột `clip,manual_bpm,t0,t1`, trong đó `t0`, `t1` (giây) là đoạn đã đếm tay. Video không được đưa lên repo (xem phần Dữ liệu).

### Kết quả sơ bộ (11/11/2026)

| Clip | Nhịp đếm tay | Đếm đỉnh (sai số) | FFT (sai số) |
|---|---|---|---|
| 01 | 119,2 | 117,8 (1,4) | 117,4 (1,8) |
| 02 | 120,5 | 117,2 (3,3) | 116,7 (3,8) |
| 03 | 92,4 | 95,1 (2,7) | 96,5 (4,1) |
| 04 | 106,0 | 105,9 (0,1) | 109,8 (3,8) |
| 05 | 113,7 | 110,5 (3,2) | 110,1 (3,6) |
| 06 | 94,3 | 88,0 (**6,3**) | 99,9 (**5,6**) |
| 07 | 118,2 | 117,0 (1,2) | 116,7 (1,5) |
| 08 | 147,8 | 141,0 (**6,8**) | 145,7 (2,1) |

Đếm đỉnh: MAE 3,13 lần/phút, đạt 6/8 clip. FFT: MAE 3,28, đạt 7/8 clip. Clip 06 quay cận hai tay (không thấy vai), clip 08 ép quá nhanh (~148 lần/phút): đây là hai chỗ yếu của cách đo hiện tại.

**Hạn chế:** mới 8 clip (cần 10), lấy từ video hướng dẫn trên YouTube với góc quay đẹp và đoạn tín hiệu rõ. Chưa phải góc chéo 45° như thiết kế. Khi đo cả clip có khoảng nghỉ thì sai số lớn, nên cần thêm bước tự phát hiện đoạn đang ép.

## Dữ liệu

Repo không chứa video hay tài liệu của bên thứ ba. Các nguồn đang dùng hoặc xem xét:

- Video hướng dẫn CPR công khai trên YouTube: chỉ dùng thử nội bộ, không phân phối lại.
- [Cardiopulmonary Resuscitation Performance: Video, Demographic and Evaluation Data, 2023](https://reshare.ukdataservice.ac.uk/857038/) (Northumbria University, UK Data Service): đang chờ tác giả cho phép.
- [CPR-Coach](https://huggingface.co/datasets/ShunliWang/CPR-Coach) (MIT): lỗi tư thế lúc ép ngực (co tay, đặt tay sai). Để sau Vòng 1.

## Lộ trình

| Giai đoạn | Thời gian | Mục tiêu |
|---|---|---|
| Vòng 1 | đến sáng 25/11/2026 | Nộp hồ sơ viết; demo module CPR với tình huống đuối nước, tập trên gối |
| Vòng 2 | tuần 1 tháng 12/2026 | Phỏng vấn; mang demo đến nếu được thử trực tiếp |
| MVP | cuối 12/2026–2/2027 | App Android + iOS chạy ngoại tuyến, 2 module (CPR, cầm máu), chế độ trạm, web giảng viên; code 2 đợt (Đ1 trước thí điểm, Đ2 sau) |
| Thí điểm và bán kết | 3/2027 | Lớp có nhóm đối chứng, 30+ học viên, so với học bằng video hoặc tờ rơi, đo lại sau 2 tuần |
| Chung kết | 4/2027 | |
| Sau MVP | | CPR nhũ nhi, tư thế nằm nghiêng an toàn (gồm tình huống co giật), hóc dị vật, rắn cắn, tai nạn giao thông |

## An toàn y khoa và quyền riêng tư

- Chuẩn chấm theo hướng dẫn AHA/ILCOR 2025; cố vấn y tế đối chiếu với giáo trình Chữ thập đỏ Việt Nam trước khi phát hành.
- Không chấm "đạt" nếu học viên còn mắc lỗi chết người, dù tổng điểm cao.
- Không bao giờ yêu cầu ép tim hoặc ép bụng thật lên người.
- App chỉ ghi lại kết quả luyện tập, không cấp chứng chỉ.
- Video xử lý trên máy, không tải lên; chỉ lưu tên hiển thị, mã lớp và kết quả từng lượt. Học sinh dưới 18 tuổi dùng mã số, cần nhà trường và phụ huynh đồng ý trước.
