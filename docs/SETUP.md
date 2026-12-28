# Chạy AIdRight trên máy cá nhân

[README](../README.md) · [Hướng dẫn giám khảo](../REVIEWER_GUIDE.md) · [Bằng chứng chạy thử](TECHNICAL_VALIDATION.md)

## 1. Chuẩn bị

Bắt đầu ở thư mục chứa `web/` và `supabase/`. Với bản ZIP đã giải nén, bỏ qua lệnh clone. Khi dùng Git, chọn đúng nhánh hoặc commit cần đánh giá. Bản trên GitHub chỉ có thay đổi sau khi chủ repo đưa lên.

```sh
git clone https://github.com/24xNoVemBer/AIdRight.git
cd AIdRight
git status -sb
git rev-parse HEAD
```

- Python 3.12 cho server dùng thư viện chuẩn. Có thể thay `python` bằng `python3` hoặc `py -3.12` tùy máy.
- Trình duyệt có ES modules, WebAssembly, MediaDevices. Bài CPR cần camera và kết nối tới jsDelivr, Google Storage khi tải tài nguyên lần đầu.
- Node.js 24, npm 11 và Git cho toàn bộ nhóm test web đã chạy. Không có dependency npm trong [package.json](../web/package.json). Không cần `npm install`, lockfile npm hoặc `.env` cho luồng tự tập. Một số test bổ trợ dùng Python, ví dụ đọc QR cần `python3` cùng thư viện hệ thống ZBar.
- `supabase-js` được lưu sẵn [trong web giảng viên](../web/instructor/vendor/supabase-js.mjs) với nhãn 2.119.2. MediaPipe tải lúc chạy. Xem [nguồn và giới hạn](RESEARCH_REFERENCES.md).

## 2. Chạy và kiểm tra

```sh
python web/serve.py 8123 web
```

Lệnh giới hạn thư mục phục vụ ở `web/` và địa chỉ ở loopback. Giữ terminal mở, dùng Ctrl+C để dừng. Đừng chia sẻ công khai máy chủ phát triển. Nếu bỏ đối số `web`, server phục vụ cả repo và URL sẽ khác.

1. Vào `http://localhost:8123/app/` trong hồ sơ trình duyệt mới. Xem phần giới thiệu và hướng dẫn an toàn. Chọn CPR, biến thể Đuối nước, cấp 1. Chọn **Đặt tay đúng chỗ** rồi **Tập kỹ năng này**. Sau 3 lượt đạt liên tiếp ở cùng biến thể, chọn **Ép đúng nhịp** và tập tiếp. Nếu chỉ cần kiểm tra camera, đi thẳng đến bước 3. Không thử gọi số khẩn cấp.
2. Chọn đạo cụ, đặt điện thoại chắc chắn và thử loa. Cấp quyền camera, xoay ngang. Khi đủ sáng, thấy người và hai vai liên tục 2 giây, app chuyển qua mục tiêu và đếm ngược 5 giây. Ở bài Đặt tay, ứng dụng theo dõi tư thế trong 10 giây, không xác định được điểm tiếp xúc thực. Ở bài Ép đúng nhịp, quan sát vòng nhịp và màn kết quả. Sai số đếm có thể khiến phiên chưa kết thúc sau 30 chuyển động thực.
3. Muốn xem tín hiệu, đóng phiên camera cũ rồi mở `http://localhost:8123/vision/demo.html`. Đợi **Sẵn sàng** trước khi bấm **Mở camera**. Xem `person_found`, `debug.shoulders_visible`, `compression.active`, nhịp, số đếm và vùng. Không dùng tham số `fake` hoặc ảnh mẫu để chứng minh camera.
4. Có thể thử riêng **Cầm máu** trên màn cảm ứng. Chạm nhẹ rồi nhấc tay trong bài giữ ép để kiểm tra tương tác. Không tì trọng lượng lên thiết bị. Chế độ trạm chỉ dùng CPR.
5. Mở `http://localhost:8123/instructor/?api=fixtures` để xem giao diện giảng viên với dữ liệu mẫu. Chế độ này không chứng minh kết nối máy chủ hay đồng bộ nhiều thiết bị.

Trên điện thoại khác máy chạy server, `localhost` trỏ về chính điện thoại. Dùng bản HTTPS đã được đội phê duyệt hoặc chạy trên cùng thiết bị với camera. [Điều kiện của getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia). Không vô hiệu hóa bảo mật trình duyệt.

## 3. Kiểm thử không cần camera

Mở terminal thứ hai tại gốc repo.

```sh
python web/tools/smoke.py
npm --prefix web run test:all
node web/tools/replay.mjs
node web/tools/replay.mjs --window 6
```

`smoke.py` tự mở cổng loopback tạm rồi đóng. Nó kiểm tra HTTP, kiểu nội dung JS và các đường dẫn precache. Để khoanh vùng, chạy từng script `test`, `test:app`, `test:instructor`, `test:tools` bằng `npm --prefix web run <tên>`. Đọc riêng số skip. Dùng terminal sạch không có biến Supabase trước khi chạy. Khi sửa tài nguyên PWA, cập nhật manifest bằng `node web/app/tools/precache.mjs` rồi xem diff.

**Tùy chọn Python** cho phép tự thử tín hiệu tổng hợp. Nếu máy thiếu thư viện, tạo môi trường ảo Python 3.12, kích hoạt rồi cài các phiên bản [đã dùng](../kill_test_1/requirements-selftest.txt).

```sh
python -m venv .venv
# Bash
source .venv/bin/activate
# PowerShell thay dòng source bằng .\.venv\Scripts\Activate.ps1
python -m pip install -r kill_test_1/requirements-selftest.txt
python kill_test_1/cpr_rate.py selftest
```

Đã chạy selftest với thư viện có sẵn. Chưa cài lại từ mạng. OpenCV, MediaPipe Python và model riêng chỉ cần cho các script trích video khác. Không cần video thô để tái hiện bảng Node.

## 4. Khi demo gặp lỗi

| Dấu hiệu | Kiểm tra và khôi phục |
|---|---|
| 404 hoặc không có giao diện | Kiểm tra thư mục chạy, đối số `web` và dấu / cuối URL. Nếu bận cổng, đổi 8123 thành 8124 cả ở lệnh và trình duyệt. |
| Không thấy camera | Đóng tab khác đang dùng camera, kiểm tra quyền của hệ điều hành và trang, dùng localhost hoặc HTTPS rồi thử lại. |
| Camera đã cấp quyền nhưng B4 báo thiếu quyền, hoặc B6 chỉ có nền | Lỗi khởi tạo mô hình có thể đi vào nhánh này. Kiểm tra tải JS, WASM, tệp .task trong Network. Xem tình trạng ở trang Vision, tải lại sau khi có mạng. |
| Chưa hiện nhịp, nhịp thay đổi chậm | Kiểm tra đủ vai và cổ tay, ánh sáng ổn định, tránh người khác trong khung. Chờ cửa sổ đầu và đủ đỉnh. Nếu vẫn lỗi, trình bày phép replay có ghi nhãn. |
| Giao diện cũ hoặc không nghe tiếng | Thoát phiên trước khi tải lại, thử loa và âm lượng. Dùng hồ sơ mới để kiểm tra cache. Không xóa dữ liệu máy có lượt tập chưa đồng bộ. |

## 5. Backend tách riêng

[api-config.js](../web/shared/api-config.js) đọc cấu hình trình duyệt, mặc định loopback và khóa publishable. Chế độ API đọc `?api=fixtures` hoặc `?api=live` trước giá trị đã lưu. Trang tĩnh không tự đọc file môi trường. Không đưa khóa đặc quyền vào trình duyệt. Chỉ dùng backend thử nghiệm cục bộ khi đã xác nhận đích và quyền. [Quy trình DB, Edge, pgTAP và điều kiện bỏ qua](engineering/TESTING.md). Không cần reset DB để kiểm tra giao diện.
