# <img src="web/app/assets/icons/icon-192.png" width="42" alt="Biểu tượng AIdRight"> AIdRight — Huấn luyện viên sơ cứu AI

**Thu hẹp khoảng cách giữa kiến thức và hành động.**

AIdRight hướng tới một môi trường tự luyện sơ cứu dễ tiếp cận: học kỹ năng, thực hành trên đạo cụ mô phỏng và nhận phản hồi bằng thị giác máy tính (Computer Vision). Người học có thể bắt đầu bằng camera và đạo cụ phù hợp như gối hoặc búp bê, không phải mua bộ kit cảm biến.

**Bản MVP hiện tại tập trung vào CPR:** theo dõi chuyển động cổ tay, ước lượng nhịp ép và nhắc điều chỉnh bằng tiếng Việt ngay trong phiên tập. Mục tiêu mở rộng là luyện ra quyết định trong tình huống mô phỏng, kết hợp thao tác thực hành, và bổ sung kit cảm biến tùy chọn để đo các đại lượng camera chưa đo được. Đây là lộ trình, không phải tính năng đã hoàn thiện.

**[▶ Trải nghiệm AIdRight trực tuyến](https://floral-boat-0416.lqv15112007.workers.dev/app/#/a0-chao-1)** — Bản demo web triển khai trên Cloudflare. Cho phép camera khi vào bài thực hành CPR.

**[Hướng dẫn giám khảo](REVIEWER_GUIDE.md)** · [Chạy trên máy](docs/SETUP.md) · [Đọc mã](docs/architecture/CPR_PIPELINE.md) · [Kết quả kiểm thử](docs/TECHNICAL_VALIDATION.md) · [Lộ trình](docs/ROADMAP.md) · [Thiết kế Figma](https://www.figma.com/design/0R6q7yDNWMyeBdWrxbrrhP/?node-id=71-3)

| Khi nhịp ước lượng thấp | Khi nhịp trở về vùng mục tiêu |
|---|---|
| ![Màn B6 với cảnh báo nhịp chậm](web/app/docs/goi4/b6-cpr-cham.png) | ![Màn B6 với lời nhắc giữ nhịp](web/app/docs/goi4/b6-cpr-dung-nhip.png) |

*Ảnh chụp giao diện web từ [đợt kiểm tra B6](web/app/docs/goi4/check.md), dùng số mẫu và nền thử. Đây là hai trạng thái minh họa, không phải bản ghi camera hay kết quả của một người tập. Giao diện đã có cập nhật sau lần chụp.*

> **Chỉ dùng để luyện tập trên đạo cụ.** Không thực hành ép trên người, không dùng khi cấp cứu thật và không cấp chứng chỉ. Chuyển động quan sát được trên gối không cho biết độ sâu ép, lực, độ hồi lồng ngực hay thể tích khí.

## Thử ngay

Từ thư mục gốc của bản sao dự án, chạy bằng Python 3.12 rồi mở `http://localhost:8123/app/` trên cùng máy.

```sh
python web/serve.py 8123 web
```

**Muốn xem camera ngay?** Mở `http://localhost:8123/vision/demo.html`, đợi mô hình sẵn sàng rồi bấm **Mở camera**.

**Trong ứng dụng**, chọn **CPR → Cấp 1**. Hồ sơ mới cần đạt **Đặt tay đúng chỗ** 3 lần liên tiếp trong cùng biến thể để mở **Ép đúng nhịp**. Chọn **Tập kỹ năng này**. Cấp quyền camera, đặt máy theo hướng dẫn, bảo đảm hai vai và cổ tay nằm trong khung. Lần đầu cần mạng để tải MediaPipe. Không phải cài gói npm, cấu hình tài khoản hay bật Supabase cho luồng này.

**Nếu không có camera**, dùng Node.js 24 để chạy `node web/tools/replay.mjs`. Lệnh in cả 8 chuỗi cổ tay có sẵn. Với cửa sổ mặc định 8 giây, **6/8** còn tín hiệu hoạt động và có nhịp ở cuối đoạn. Xem [hai trường hợp thiếu số và sai số từng mẫu](docs/TECHNICAL_VALIDATION.md) trước khi diễn giải.

## Minh chứng có thể tái lập

| Kiểm tra | Kết quả | Phạm vi |
|---|---:|---|
| Bộ kiểm thử web | 351 qua · 1 bỏ qua | Vision, ứng dụng, web giảng viên và công cụ kiểm tra local. |
| HTTP smoke test | 221 URL precache | Tải tài nguyên tĩnh; chưa kiểm tra camera và giao diện trong trình duyệt. |
| Replay tín hiệu CPR (8 giây) | 6/8 có nhịp · MAE 2,97 bpm trên 6 đoạn | Sai số trong tập phát triển, không phải độ chính xác AI ngoài thực tế; cả 8 đoạn đều đếm thiếu. |

[Biên bản tái kiểm tra](docs/reports/2026-12-28-review-verification.md) · [Dữ liệu từng mẫu và giới hạn](docs/TECHNICAL_VALIDATION.md)

## Phạm vi sản phẩm

| Trạng thái | Khả năng | Bằng chứng và giới hạn |
|---|---|---|
| Implemented | CPR qua camera, đếm chuyển động, ước lượng nhịp, nhắc bằng lời | [Vision](web/vision/pose.js) và [máy trạng thái](web/app/js/session/engine.js). Tư thế là dấu hiệu gián tiếp, chưa xác minh vị trí tay trên ngực. |
| Implemented | Ba cấp học theo từng biến thể CPR | [Lộ trình](web/app/js/screens/goi2/progress-logic.js) và [quy trình](web/app/js/session/steps.js). Cấp 1 tập kỹ năng, cấp 2 làm theo chuỗi có nhắc, cấp 3 nhận tình huống và giảm lời nhắc. Một số bước tự xác nhận. |
| Implemented | Cầm máu qua cảm ứng, lịch sử trên máy | [Theo dõi chạm](web/app/js/session/touch-hold.js) đo thời gian tiếp xúc và lần rời tay, không đo lực. [Lưu cục bộ](web/app/js/core/storage.js). |
| Implemented | Trạm CPR và web giảng viên | Có [client](web/instructor/js/), [Edge Function](supabase/functions/station/) và [SQL](supabase/migrations/). Mặc định dữ liệu mẫu. Tích hợp live chưa chạy lại trong đợt này. |
| In Development | Độ ổn định trên thiết bị, phục hồi khi mất mạng | [Phép thử cần làm](docs/TECHNICAL_VALIDATION.md) và [giới hạn khôi phục khác thiết bị](docs/architecture/OFFLINE_RECOVERY.md). |
| Planned | Tình huống phân nhánh kết hợp quyết định và thao tác, bộ kit thông minh | [Lộ trình đề xuất](docs/ROADMAP.md). Chưa có bộ cảm biến tích hợp hay kết quả thử phần cứng. |

*Implemented nghĩa là có đường thực thi trong mã. Phạm vi đã kiểm chứng được ghi riêng cho từng phép thử.*

## Hệ thống hoạt động thế nào

```mermaid
flowchart TD
  A["Camera"] --> B["MediaPipe Pose trên trình duyệt"]
  B --> C["Tín hiệu cổ tay và quy tắc tư thế"]
  C --> D["Bộ đo nhịp và đếm đỉnh"]
  D --> E["Máy trạng thái phiên CPR"]
  C --> E
  E --> F["Màn hình và lời nhắc"]
  E --> G["Kết quả tự tập trên máy"]
  E --> H["Trạm CPR khi bật live"]
  H --> I["Edge Function và PostgreSQL"]
  J["Web giảng viên ở chế độ live"] --> I
```

- **Ứng dụng web** dùng JavaScript ES modules, Service Worker, IndexedDB và âm thanh thu sẵn, có giọng máy dự phòng. [Điểm vào PWA](web/app/js/pwa.js).
- **Computer Vision** dùng MediaPipe Tasks Vision 0.10.14, WebAssembly và Pose Landmarker Full. JavaScript xử lý tín hiệu và tính chỉ số. [Chi tiết thuật toán](docs/architecture/CPR_PIPELINE.md).
- **Lớp học** dùng Supabase, PostgreSQL, RLS, RPC và Edge Function TypeScript. [Kiến trúc backend](docs/architecture/BACKEND_ARCHITECTURE.md). Đường xử lý pose nằm trên máy. Chính sách dữ liệu và phạm vi đã kiểm tra được tách trong [tài liệu bảo mật](docs/engineering/SECURITY.md).
- **Kiểm thử** dùng Node Test Runner và đối chiếu với tín hiệu Python/NumPy/SciPy. [Hướng dẫn tái lập](docs/SETUP.md).

## Định hướng triển khai và kinh doanh

AIdRight ưu tiên khả năng tiếp cận bằng camera độc lập. Khách hàng trả tiền trọng tâm là các doanh nghiệp, tổ chức và đơn vị đào tạo có nhu cầu luyện tập định kỳ hoặc theo tình huống đặc thù (ví dụ hàng không, trường học, bể bơi và môi trường làm việc). Nền tảng hướng tới hỗ trợ giảng viên theo dõi kết quả từng người, không thay thế chuyên gia.

Gói Basic cho cá nhân, Family cho gia đình và Enterprise cho tổ chức là phương án thương mại hóa dự kiến. Kit cảm biến thuộc hướng mở rộng, không phải điều kiện bắt buộc của sản phẩm cốt lõi. [Chi tiết định hướng và kế hoạch kiểm chứng thị trường](docs/PRODUCT_STRATEGY.md).

## Đội ngũ và quyền sử dụng

**YIRLoDT_Reach** · P-Innovation 2027.

| Thành viên | Phụ trách |
|---|---|
| Nguyễn Văn Tuấn Anh | AI & Computer Vision |
| Lê Quang Vinh | App, web giảng viên, backend, tích hợp hệ thống & nghiên cứu kit |
| Trần Kiều Minh Dũng | Kinh tế & phát triển thị trường, hỗ trợ Computer Vision |

[Phân công, minh chứng và lịch sử Git](docs/CONTRIBUTIONS.md) · [Nghiên cứu, nguồn tài nguyên và giấy phép](docs/RESEARCH_REFERENCES.md).

Repo chưa có giấy phép chung cho mã dự án. Các tài nguyên bên thứ ba có điều kiện sử dụng riêng. Không mặc định mã, giọng đọc, dữ liệu và hình minh họa cùng một giấy phép.
