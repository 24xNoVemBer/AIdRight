# web/vision: đo nhịp ép tim trên trình duyệt

Phần thị giác máy của bản web (Han phụ trách). Chuyển từ `kill_test_1/cpr_rate.py` sang JS, chạy ngay trên điện thoại, không gửi video đi đâu.

| File | Việc |
|---|---|
| `signal.js` | Lọc thông dải 1–3 Hz, tìm đỉnh, FFT, độ đều. Khớp số với bản Python (có test). |
| `rate.js` | `RateMeter`: đo nhịp và đếm lần ép theo thời gian thực, cửa sổ 8 giây, cập nhật mỗi giây. |
| `pose.js` | `createVision()`: chạy MediaPipe Pose trên video, phát tin nhắn theo hợp đồng JSON cho app. |
| `demo.html` | Trang thử: mở camera trước (hoặc `?cam=back`) hoặc chọn file video, hiện nhịp, số lần ép, trạng thái. |
| `test/` | Test Node so với Python và với 8 clip của kill test 1. |

## Dùng trong app (cho Vinh)

Dùng **camera trước** (`facingMode: "user"`): màn hình phải quay về phía người tập để đọc lời nhắc và nhìn kim nhịp từ 2 m. Lật gương phần hiển thị (`transform: scaleX(-1)` cho video và lớp vẽ) để người tập thấy mình như soi gương. Tọa độ trong `msg` là của ảnh gốc, chưa lật; nếu vẽ điểm khớp lên lớp đã lật thì không cần đổi gì.

```js
import { createVision } from "./vision/pose.js";

const vision = await createVision({ onFrame: (msg) => app.onSignal(msg) });
await vision.attach(videoElement);  // video đang phát camera trước
vision.meter.resetCount();          // đầu mỗi chu kỳ 30 ép
vision.meter.reset();               // khi mất khung lâu / căn chỉnh lại
vision.close();                     // rời phiên
```

`msg` gửi khoảng 15 lần mỗi giây:

```json
{
  "t": 12.4,
  "person_found": true,
  "doll_found": null,
  "signals": { "doll_lifted": false, "hands_on_chest": true, "head_tilted": null, "mouth_to_mouth": null, "object_in_mouth": null },
  "compression": { "active": true, "rate_bpm": 112.3, "count": 17, "zone": "ok" },
  "debug": { "wrists": [{ "x": 0.51, "y": 0.62 }], "shoulders_visible": true, "raw_bpm": 113.0 }
}
```

- `compression.active`: đang có chuyển động ép đều (năng lượng trong dải 1–3 Hz ≥ 50%).
- `compression.rate_bpm`: `null` trong 5 lần ép đầu (màn hình hiện "Đang đo…"), sau đó là trung vị 5 ước lượng FFT gần nhất.
- `compression.zone`: `"slow"` / `"ok"` / `"fast"` / `null`, đã có độ trễ (vào Chậm < 100, về Tốt > 103; vào Nhanh > 120, về Tốt < 117). App chỉ cần đọc, không phải tự làm mượt.
- `compression.count`: đếm dồn từ lần `resetCount()` gần nhất. Mất cổ tay không xóa số đếm.
- `signals.hands_on_chest`: `true` khi người tập còn ở tư thế ép; `false` khi vai hoặc cổ tay dịch xa khỏi chỗ ép (quỳ thẳng lên, đứng dậy, nghiêng lên đầu búp bê để thổi); `null` khi không thấy người. Lúc `false` bộ đếm không tính thêm lần ép. App có thể dùng nó để biết người tập đã chuyển sang bước thổi.
- `signals.doll_lifted`: `true` khi hai cổ tay cùng ôm lên cao hơn hông (trung bình ≥ 0,1 lần chiều dài thân) liên tục ≥ 0,4 giây, trong lúc người tập quỳ thẳng hoặc đứng (hông cao hơn gối) và hông đứng yên lúc bắt đầu nhấc, tức là đang nhấc búp bê. Đã báo nhấc thì giữ `true` cả khi người tập đứng dậy đi (vác chạy), đến khi hạ tay xuống. App bật màn 09 khi thấy `true`, thoát khi về `false` liên tục 1 giây. `null` khi không thấy người hoặc hông. Thử với video Han quay 13/11 (quỳ cạnh gối, máy ngang nhìn từ bên): 20/20 lần nhấc, 0 báo nhầm trong khoảng 95 giây chỉnh, dựng, kéo gối, đưa tay lên mặt; 0 báo nhầm trên 10 clip ép tim của kill test 1 (trước khi thêm điều kiện quỳ thẳng, clip 03 báo nhầm 1 lần lúc ngồi xuống gót giơ hai tay ra nói). Thử bằng camera trực tiếp trên iPhone (13/11): báo đúng 4/4 lần nhấc. Giới hạn: **nhấc thấp (tay chưa lên quá hông) chưa bắt được**, vì nhìn tay thì trông giống tay đặt trên đùi hay đang chỉnh búp bê; bắt được kiểu nguy hiểm nhất là ôm lên ngực để vác chạy. Muốn bắt nhấc thấp phải nhìn chính búp bê trong vùng khóa ở màn 05 (để vòng sau). Một người, một chỗ; chưa biết vật được ôm lên có phải búp bê không (cần vùng búp bê khóa ở màn 05); ca giả gần ngưỡng nhất là dựng gối đứng trên sàn hai tay ôm hai bên.
- `debug.shoulders_visible`: dùng cho điều kiện "thấy vai" ở màn căn chỉnh 05.
- Các trường `null` còn lại (búp bê, ngửa đầu, thổi, vật vào miệng) chưa làm; sẽ điền dần, app cứ coi `null` là "chưa biết". Vòng 1: ngửa đầu và thổi để người tập tự bấm xác nhận.

## Chạy thử

Test (cần Node 18+):

```bash
cd web
npm test
```

Trang thử trên máy tính: phục vụ thư mục gốc repo qua HTTP rồi mở trang.

```bash
python web/serve.py
```

Mở `http://localhost:8123/web/vision/demo.html`. Thêm `?src=/kill_test_1/clips/01.mp4` để mở sẵn một clip (clip chỉ có trên máy, không có trong repo), `?model=lite` để dùng model nhẹ hơn.

Trên điện thoại, camera chỉ mở được qua HTTPS. Cách nhanh: chạy server như trên rồi mở đường hầm HTTPS (ví dụ `cloudflared tunnel --url http://localhost:8123`) và vào link nó in ra.

Dùng `web/serve.py` chứ không dùng `python -m http.server`: server mặc định để trình duyệt giữ file JS cũ, sửa code rồi mà điện thoại vẫn chạy bản cũ. Dòng "bản …" trên trang thử cho biết đang chạy bản nào.

## Kết quả hiện tại (12/11)

Hai cách chạy trên 8 clip của kill test 1, đều qua `RateMeter` như luồng camera thật:

- **Node**: dùng chuỗi cổ tay do bản Python trích ra (`npm test`). Đây là phép thử cho phần xử lý tín hiệu.
- **Trình duyệt**: chạy cả MediaPipe web (model full), lấy từng khung 15 Hz từ video. Đây là phép thử cho toàn bộ đường đi.

| Clip | Đếm tay | Đếm (Node / trình duyệt) | Nhịp tay | Nhịp (Node / trình duyệt) |
|---|---|---|---|---|
| 01 | 31 | 29 / 29 | 119,2 | 116,2 / 116,7 |
| 02 | 31 | 29 / 29 | 120,5 | 116,0 / 115,8 |
| 03 | 31 | 30 / 31 | 92,4 | 88,7 / 89,5 |
| 04 | 8 | – / – | 106,0 | – (đoạn chỉ 4 giây, chưa đủ để đo) |
| 05 | 31 | 28 / 28 | 113,7 | 110,0 / 110,4 |
| 06 | 23 | 16 / 21 | 94,3 | 100,1 / 99,2 |
| 07 | 31 | 30 / 29 | 118,2 | 116,7 / 116,7 |
| 08 | 31 | 27 / **0** | 147,8 | 146,4 / **–** |

- Ở 5 clip đủ dài, quay thấy vai và ép trong dải thường gặp (01, 02, 03, 05, 07), nhịp lệch ≤ 4,7 lần/phút và bản trình duyệt cho kết quả gần như bản Python.
- **Clip 08 hỏng trên trình duyệt**: ép rất nhanh (~148 lần/phút), quay cận. MediaPipe web cho vị trí cổ tay nhảy lung tung, trong khi bản Python trên cùng clip ra tín hiệu đều. Chưa rõ nguyên nhân (khung lấy khi tua video có thể lệch vài ms so với đọc tuần tự). Cần thử lại bằng camera thật trước khi kết luận.
- Đếm thường thiếu 1–2 lần, vì đoạn đếm tay bắt đầu và kết thúc đúng lúc đang ép nên lần đầu và lần cuối nằm sát mép. Với chu kỳ 30:2, app nên chuyển sang thổi khi `count ≥ 30` hoặc khi người tập tự dừng ép (`active` thành `false`), không chờ đúng 30.
- Đo nhịp cần ít nhất 4 giây ép liên tục mới có số đầu tiên.
- Model lite nhẹ hơn nhưng kém rõ (clip 07 còn đếm được 26, clip 08 tệ hơn), nên mặc định dùng model full. Cần đo tốc độ trên điện thoại thật; nếu không giữ được 15 khung/giây thì chuyển `?model=lite`.

Bốn lỗi đã sửa trong lúc thử trên trình duyệt (để Vinh khỏi vấp lại):

1. Ở chế độ VIDEO, MediaPipe bám theo người từ khung trước. Đổi video mà không tạo lại bộ nhận diện thì nó bám nhầm chỗ cũ. `attach()` và `restart()` lo việc này.
2. Lọc cổ tay theo độ tin làm trung bình nhảy giữa 1 tay và 2 tay. Giờ luôn lấy cả hai như bản Python.
3. Mất người một khung lẻ từng xóa cả cửa sổ. Giờ khoảng mất ≤ 0,5 giây được nội suy nối qua.
4. Lần đầu nhận ra đang ép, bộ đếm đếm bù cả cửa sổ 8 giây trước đó, kể cả lúc quỳ xuống chỉnh tay (clip 09 trên Brave: 32 thay vì 30). Bộ lọc biến đoạn cổ tay trôi một chiều thành đỉnh giả, nên khi đếm bù chỉ nhận đỉnh mà y gốc cũng nhô lên ≥ 0,2 lần biên độ ép so với hai bên. Đổi lại clip 03 và 06 (bản Node) đếm ít đi 1.

## Đổi tham số

Mọi ngưỡng nằm trong `DEFAULTS` ở `rate.js`, có thể truyền đè: `createVision({ rate: { windowS: 6 } })`. Đổi tần số xử lý hay dải lọc trong `signal.js` thì phải sinh lại hệ số bằng `kill_test_1/export_fixtures.py`.
