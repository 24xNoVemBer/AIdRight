# Minh chứng kỹ thuật và giới hạn

[Hướng dẫn giám khảo](../REVIEWER_GUIDE.md) · [Cách chạy](SETUP.md) · [Mã xử lý](architecture/CPR_PIPELINE.md)

**Ngày 28/12/2026** · Mốc gốc `3bb3d1f8ac57c7605e744d3093adda23ddcdccac` và bản rà soát trên `review/p-innovation-2027`. Linux x86_64, Node 24.24.0, npm 11.21.3, Python 3.12.16. Không thay mã Vision hoặc quy tắc tính điểm. Mã nhận diện và công cụ đo được định danh bằng [SHA-256](validation/checksums.txt).

## 1. Chạy lại tín hiệu cổ tay

Từ gốc repo chạy `node web/tools/replay.mjs`, sau đó `node web/tools/replay.mjs --window 6`. [Công cụ](../web/tools/replay.mjs) đọc [8 chuỗi đã trích](../web/vision/test/fixtures.json), một lượt mỗi chuỗi cho mỗi cấu hình. Dùng đúng khoảng t0–t1 và nhãn thủ công trong fixture. [labels.csv](../kill_test_1/labels.csv) lưu nhịp tham chiếu và khoảng thời gian. Không đếm lại video gốc. Đây là tập phát triển nhỏ, không phải tập kiểm định độc lập.

| Cửa sổ | Có nhịp hoạt động cuối đoạn | Sai số ≤ 5 lần/phút trên toàn bộ 8 đoạn | MAE trên đoạn có số |
|---|---:|---:|---:|
| [8 giây, mặc định](validation/replay-8s.csv) | 6/8 | 6/8 | 2,97 lần/phút |
| [6 giây, thử tham số](validation/replay-6s.csv) | 5/8 | 4/8 | 4,08 lần/phút |

**Quy tắc tính.** Dùng trạng thái sau `finish()` để tính cả đỉnh chờ ở mép phải. Chỉ nhận nhịp nếu `active` và BPM hữu hạn. `NA` khác 0. MAE là trung bình trị tuyệt đối chênh lệch, tính trước làm tròn, loại `NA` khỏi mẫu số MAE. Hai hàng có tập đo được khác nhau. Cột `first_signal_s` là thời gian trên chuỗi từ t0 tới mẫu hoạt động có nhịp đầu tiên trước khi gọi `finish()`. Không phải thời gian chạy CPU, độ trễ camera hay thời gian phát âm.

| Đoạn | Nhịp nhãn / đo 8 s | Số lần nhãn / đếm | Điều đáng chú ý |
|---|---:|---:|---|
| 01 | 119,2 / 116,18 | 31 / 29 | Thiếu 2 |
| 02 | 120,5 / 115,96 | 31 / 29 | Chênh 4,54 lần/phút |
| 03 | 92,4 / 88,71 | 31 / 30 | Cửa sổ 6 s sai 5,66 lần/phút |
| 04 | 106 / NA | 8 / 0 | Đoạn 3,962 s ngắn hơn `minS` |
| 05 | 113,7 / 109,97 | 31 / 28 | Thiếu 3 |
| 06 | 94,3 / NA | 23 / 16 | Từng có số ở 9,27 s. Cuối đoạn `active=false` dù bộ đo còn giữ nhịp cũ |
| 07 | 118,2 / 116,73 | 31 / 30 | Thiếu 1 |
| 08 | 147,8 / 146,39 | 31 / 27 | [Lần thử trình duyệt trước](../web/vision/README.md) từng không đếm được. Cần thử lại toàn tuyến |

Cả tám đoạn đều đếm thiếu. Quy tắc hồi quy có sẵn trong [rate.test.mjs](../web/vision/test/rate.test.mjs) loại 04 và 06 ở bài so nhịp, còn [signal.test.mjs](../web/vision/test/signal.test.mjs) so thuật toán JS với đầu ra Python. Không biến số bài test qua thành độ chính xác AI. Chưa đủ 10 đoạn cho mục tiêu ban đầu của thử nghiệm Python.

## 2. Kiểm thử phần mềm

| Nhóm | Bản gốc | Bản bàn giao | Giới hạn |
|---|---:|---:|---|
| Vision | 14 qua | 14 qua | Gồm tín hiệu và các chuỗi khớp thử nhấc, không chạy lại model trên video |
| App | 285 qua, 1 bỏ qua | 285 qua, 1 bỏ qua | Test tích hợp Edge Function station gồm 6 kịch bản cần Supabase local |
| Giảng viên | 43 qua | 43 qua | Gồm kiểm tra QR, không chứng minh backend live |
| [Công cụ và luồng phiên](../web/tools/) | Chưa có | 9 qua | Kiểm tra mở khóa, số thiếu, MAE, tham số, metadata, ba chuỗi tổng hợp và đối chiếu CSV replay đã công bố |
| [HTTP](../web/tools/smoke.py) | Không có script | Trả đủ 221 mục precache, đường vào học viên, giảng viên, Vision và shared | Kiểm tra phản hồi tĩnh. Không chạy JavaScript trong trình duyệt |
| Python selftest | OK | OK | NumPy 2.3.5, SciPy 1.17.0. Năm tín hiệu tổng hợp, không mở video |

[Kiểm tra liên thông](../web/tools/session-flow.test.mjs) phát ba sóng sin 90, 110 và 130 lần/phút vào `RateMeter` rồi `engine.onFrame`, giả định thấy người và tay ở tư thế ép. Đã kiểm tra các lời nhắc tương ứng, tự kết thúc phiên, trạng thái kết quả và độ sâu “chưa đo”. Chưa kiểm tra âm thanh phát ra loa.

**Chưa chạy lại** DB/pgTAP, live, mạng yếu, offline trọn phiên, màn hình và âm thanh thực. Máy kiểm thử không có Docker, Supabase CLI hay camera. Trình duyệt tách biệt không truy cập được localhost của tiến trình. [Báo cáo backend trước đây](../FINAL_BACKEND_CLOSURE_REPORT.md) là bằng chứng lịch sử với môi trường khác.

[Biên bản tái kiểm tra trước commit](reports/2026-12-28-review-verification.md) ghi kết quả chạy lại trên bản bàn giao.

## 3. Pending Physical Validation

**Trước buổi demo**, chạy một lượt trên đúng điện thoại, mạng, giá đỡ và đạo cụ sẽ mang theo. Hoàn thành bài Đặt tay đúng chỗ đủ 3 lần đạt liên tiếp trên cùng hồ sơ và biến thể nếu muốn mở sẵn bài nhịp. Thử mất khung và khôi phục, kiểm tra lời nhắc, giữ một phương án replay. Chỉ thử trên đạo cụ. Không dùng dữ liệu học viên thật trong buổi trình diễn.

**Đề cương đo đề xuất, chưa thu mẫu**

1. Ghi commit, trạng thái working tree, thiết bị, hệ điều hành, trình duyệt, model, ánh sáng, góc và loại đạo cụ. Mỗi điều kiện thử 3 lượt độc lập khoảng 20 giây sau khi căn chỉnh. Bắt đầu với đủ sáng, rồi thay riêng góc hoặc ánh sáng. Ghi cả lượt lỗi và lượt không có số.
2. Dùng trang Vision để nhìn thời điểm nhịp đầu và số đếm. Hai người quan sát đếm độc lập cùng khoảng. Đo từ đỉnh đầu đến đỉnh cuối, tính BPM = 60 × (N − 1) / (t cuối − t đầu) với N ≥ 2. Ghi chênh lệch và thống nhất nhãn trước khi xem kết quả máy. Không dùng nhịp máy phát làm ground truth.
3. Ghi các khoảng có người, mất người, rời tay, nhấc đạo cụ và động tác đối chứng như chỉnh gối. Đối chiếu mỗi sự kiện với tối đa một lần cảnh báo cùng loại trong khoảng đã quy định trước. Tách đúng, nhầm, bỏ sót và không đủ quan sát. Không suy từ báo nhấc ra khả năng nhận diện vật thể.
4. Trên PWA, tách thời gian từ chuyển động đầu tới BPM đầu và từ một lần đổi nhịp rõ tới đổi cảnh báo hình/tiếng. Dùng cùng đồng hồ quan sát, ghi độ phân giải đo. Ghi `fps.avg`, `fps.min` và `fps.throttled` trong kết quả qua debugger tại `persistAndFinish`. Đây là tốc độ nhận thông điệp, không phải FPS camera. Không lấy nhịp đồng hồ phần cầm máu làm FPS.
5. Chép [mẫu CSV trống](validation/physical-template.csv) vào `validation-local/` ngoài vùng theo dõi của Git. Ghi một hàng mỗi lượt, dùng `NA` cho phần thiếu. Tổng hợp số lượt hợp lệ/tổng, sai số nhịp và đếm, trung vị độ trễ, trường hợp thất bại. Không đưa ảnh mặt, tọa độ thô, ID hay log vào Git. Chỉ công bố tổng hợp sau khi duyệt.

Muốn đánh giá độ sâu hoặc độ hồi, phải có phép đo tham chiếu độc lập trên manikin phù hợp và căn thời gian với thiết bị. Kết quả trên gối chỉ dùng để kiểm tra chuyển động. Chưa có kiểm định y khoa hay nghiên cứu tác động học tập của AIdRight.
