# First AIde

> *Your AI aide for first aid.*

**First AIde** là nền tảng huấn luyện sơ cứu dùng camera điện thoại để **bắt lỗi sơ cứu sai ngay lúc người tập đang làm**, rồi sửa bằng lời nhắc tiếng Việt. Sản phẩm bắt đầu với module **đuối nước trẻ em**, sau đó mở rộng sang co giật, hóc dị vật, chảy máu, rắn cắn và tai nạn giao thông.

> ⚠️ **Đây là công cụ luyện tập.** Không dùng trong lúc cấp cứu thật và không thay thế chứng chỉ sơ cứu. Gặp nạn nhân thật: gọi **115** ngay.

## Prototype React Native + Expo — 14/11/2026

Bản demo native trong `mobile/` đã hoàn tất Visual Recovery VR01–08 và **READY FOR IPHONE UAT**, với P2/giới hạn được ghi rõ. Chưa có nhận diện AI; camera là preview, kết quả mock/manual và chưa đánh giá y khoa. Các mô tả sản phẩm/CV bên dưới là định hướng hoặc thí nghiệm riêng, không phải năng lực đã kiểm chứng của app native.

- [Báo cáo tổng hợp và phần còn lại](docs/mobile/UX_UI_FINAL_ACCEPTANCE.md)
- [Mở iPhone, tài khoản/SDK và checklist UAT](docs/mobile/VR08_IPHONE_UAT_HANDOFF.md)
- [QA độc lập và bằng chứng](docs/mobile/VR07_FINAL_QA.md)

Theo yêu cầu owner, sau VR08 phát triển **tạm dừng**; Backend Completion Program chưa triển khai và BR01 bị chặn. `web/` và mã CV của Han được bảo toàn. Không có iPhone UAT PASS, release hay clinical approval từ các test phần mềm.

## Vấn đề

Người Việt thường có mặt và muốn cứu, nhưng làm theo thói quen dân gian có hại:

| Tình huống | Thói quen sai |
|---|---|
| Trẻ đuối nước | Vác dốc ngược rồi chạy |
| Co giật | Nhét đũa, thìa vào miệng; đè giữ tay chân |
| Rắn cắn | Garô chặt, đắp lá, rạch nặn máu |

Video và tờ rơi không sửa được động tác. Một huấn luyện viên không quan sát kịp 30 học viên cùng lúc.

## Giải pháp

Đặt điện thoại trên chân máy, chéo 45° so với búp bê. Camera theo dõi người tập và:

- **Bắt lỗi chết người tức thì** (ví dụ nhấc búp bê lên → *"Đặt xuống! Đừng vác chạy, thổi ngạt 5 hơi!"*).
- **Chấm từng bước** theo máy trạng thái của quy trình chuẩn: kiểm tra phản ứng, 5 hơi thổi đầu, chu kỳ 30 ép : 2 thổi, nhịp 100–120 lần/phút.
- **Gửi điểm cho huấn luyện viên** qua bảng quản lý lớp. Video xử lý ngay trên máy, không tải lên.

## Liên kết nội bộ

| Tài liệu | Link | Ghi chú |
|---|---|---|
| Tài liệu dự án (đề xuất đầy đủ) | [Claude Docs](https://claude.ai/artifact/MP78g6xCWAnNTHQzRx83Sr) | Vấn đề, giải pháp, module, kiến trúc, kinh doanh, rủi ro, lộ trình |
| Màn hình UI (Vòng 1 v2: 26 màn) | [Figma Design](https://www.figma.com/design/NXHHRTDV58TV5yHlfcYan9?node-id=15-2) | Trang v2 (12/11) + trang v1 lưu trữ (bảng màu, MVP) |
| Sơ đồ luồng app | [FigJam](https://www.figma.com/board/OCWGUog4AvmS1hbgvsUYEa) | Luồng F1–F7 và khung MVP |

Các link trên đang ở chế độ riêng tư của chủ sở hữu. Thành viên khác cần được chia sẻ quyền xem hoặc sửa trong Claude và Figma mới mở được.

### Phân vai

| Người | Vai | Việc chính Vòng 1 |
|---|---|---|
| Han (kỹ thuật 1) | Thị giác máy tính | Nhận diện tư thế và búp bê, đo nhịp ép, bộ bắt lỗi, đánh giá |
| Kỹ thuật 2 | Ứng dụng và máy trạng thái | Giao diện, file cấu hình module, lời nhắc giọng nói, bảng điểm, quay dữ liệu |
| Kinh tế | Khách hàng và hồ sơ | Phỏng vấn người trả tiền, tìm cố vấn, mô hình kinh doanh, hồ sơ tiếng Anh |
| Cố vấn y tế (ngoài đội, chưa có) | Duyệt chuyên môn | Duyệt quy trình, danh sách lỗi, kịch bản thu dữ liệu |

## Cấu trúc thư mục

```
.
├── design/
│   └── screens.html          # Nguồn HTML các màn (Vòng 1 v2 + khung MVP), dùng để dựng trên Figma
├── docs/
│   └── specs/                # Spec thiết kế UI/UX
└── kill_test_1/              # Thử nghiệm: đo nhịp ép tim từ camera
    ├── cpr_rate.py           # Trích cổ tay (MediaPipe Pose), lọc 1–3 Hz, đếm đỉnh + FFT, chấm điểm
    ├── scan.py               # Quét video dài, tìm đoạn ép tim liên tục
    └── labels.csv            # Nhịp đếm tay của các clip thử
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
- [Cardiopulmonary Resuscitation Performance: Video, Demographic and Evaluation Data, 2023](https://reshare.ukdataservice.ac.uk/857038/) (Northumbria University, UK Data Service): cần tài khoản, đang chờ duyệt.
- [CPR-Coach](https://huggingface.co/datasets/ShunliWang/CPR-Coach): dataset lỗi CPR, dự kiến dùng cho bắt lỗi (kill test 2).

## Lộ trình

| Giai đoạn | Thời gian | Mục tiêu |
|---|---|---|
| Vòng 1 | 10–25/11/2026 | Làm chắc module đuối nước, demo một lỗi của module co giật, thử với 10 người |
| MVP | 12/2026–4/2027 | App di động chạy ngoại tuyến, 2 module, bảng quản lý lớp, thí điểm có nhóm đối chứng với 30+ học viên |
| Năm 2 | từ 5/2027 | Mở rộng lên 6 module, chứng nhận có mã xác thực, bản tiếng Anh theo ANZCOR |

## An toàn y khoa và quyền riêng tư

- Mỗi module có quy trình ghi rõ nguồn và được cố vấn y tế duyệt trước khi phát hành.
- Không chấm "đạt" nếu học viên còn mắc lỗi chết người, dù tổng điểm cao.
- Video xử lý trên máy, không tải lên; chỉ lưu điểm khớp, điểm số và danh sách lỗi.
