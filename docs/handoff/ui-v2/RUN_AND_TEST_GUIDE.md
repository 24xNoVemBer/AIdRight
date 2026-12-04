# AIdRight · Chạy và kiểm thử bản bàn giao

## Lấy source

Clone mới:

```sh
git clone --branch handoff/ui-v2-20261203 https://github.com/24xNoVemBer/AIdRight.git
cd AIdRight
git switch -c feature/ai-integration-v2
```

Trong clone có sẵn, từ working tree sạch:

```sh
git fetch origin refs/heads/handoff/ui-v2-20261203:refs/remotes/origin/handoff/ui-v2-20261203
git switch -c feature/ai-integration-v2 origin/handoff/ui-v2-20261203
git log -2 --oneline
```

Commit runtime cha phải là `0aec7a2`. Nhánh bàn giao thêm một commit tài liệu. Để nguyên nhánh bàn giao làm mốc đối chiếu. Bản freeze dùng [precache](../../../web/app/precache.json) `283cbfb089cd`.

## Môi trường và chạy local

Chuẩn bị Node.js 24 kèm npm, Python 3 và trình duyệt hỗ trợ camera. [web/package.json](../../../web/package.json) không khai báo dependency npm hoặc bước build. App và test Node cơ bản không cần `npm install`. Với Vision thật, trình duyệt tải MediaPipe JS/WASM và model theo các phiên bản/URL trong [B3 preloader](../../../web/app/js/screens/goi3/vision-preloader.js) và [Pose](../../../web/vision/pose.js). Mạng lúc cache lạnh là dependency của lượt tải model.

Từ gốc repository, chọn cổng local trống:

```sh
python web/serve.py 8140
```

| Chế độ | Địa chỉ local |
| --- | --- |
| PWA người học và flow thật | [App](http://127.0.0.1:8140/web/app/) |
| Danh mục QA và fixture | [Dev](http://127.0.0.1:8140/web/app/dev.html) |
| Giảng viên mặc định fixture | [Web giảng viên](http://127.0.0.1:8140/web/instructor/) |
| Thử riêng Pose | [Vision demo](http://127.0.0.1:8140/web/vision/demo.html) |
| Đối chiếu revision | [Precache](http://127.0.0.1:8140/web/app/precache.json) |

`localhost` trên máy chạy server dùng camera khi được cấp quyền. Thiết bị khác cần môi trường HTTPS được duyệt. Kiểm đúng origin/cổng và manifest khi có service worker đã cài. Giữ nguyên tên cache/app storage hiện tại.

## Chọn nguồn dữ liệu

- **Fixture tĩnh** · Mở [danh mục QA](http://127.0.0.1:8140/web/app/dev.html) hoặc [mẫu B6 CPR](http://127.0.0.1:8140/web/app/index.html?preview=fixtures#/b6-cpr?state=dung-nhip). Dùng để xem các trạng thái hiển thị.
- **Fake Vision động** · [CPR từ B4](http://127.0.0.1:8140/web/app/#/b4-can-chinh?fake=1&module=cpr&cap=1), [CPR B6 đúng nhịp](http://127.0.0.1:8140/web/app/#/b6-cpr?fake=dung-nhip&cap=1), [Cầm máu B6 giữ ép](http://127.0.0.1:8140/web/app/#/b6-cam-mau?fake=dang-giu&cap=1). Kịch bản trong [fake-vision.js](../../../web/app/js/session/fake-vision.js). `full=1` bắt đầu từ đầu giao thức, `speed` đổi tốc độ callback, `fast=1` rút thời gian B4/B5 trong luồng mock. Giữ guard cấp ở chế độ fake động. Kết quả ở kho mẫu.
- **Vision thật** · Mở App với URL sạch và đi từ Home qua chuẩn bị. Bỏ `fake`, `preview=fixtures`, `state`, `fast`, `full`, `speed` khỏi page query/hash để dùng nhịp thường. B4/B6 CPR dùng camera và Pose. Cầm máu hiện chỉ có camera, giữ “Chưa đo” cho BLEED. Chọn hồ sơ QA và thiết bị/đạo cụ được duyệt.

## Kiểm thử

Chạy từ `web/`:

```sh
npm test
npm run test:app
npm run test:instructor
```

Các bộ này kiểm phần mềm. `npm test` kiểm hồi quy xử lý tín hiệu, còn AI Evaluation cần thiết bị/dữ liệu đã duyệt và tiêu chí riêng. Hai skip từng ghi nhận: Edge station local cần `SUPABASE_LOCAL_URL`, QR decode độc lập cần Python 3 và libzbar.

Khi System Integration cần Supabase local, dùng Docker và Supabase CLI theo phiên bản repo ghi trong [Testing](../../engineering/TESTING.md). Môi trường, seed QA, thiết lập Edge station, chạy pgTAP (`supabase test db`), dữ liệu kiểm thử và tích hợp instructor live theo hướng dẫn đó. Xin quyền trước khi tải CLI, dùng staging hoặc reset dữ liệu theo [AGENTS](../../../AGENTS.md). Kết nối thật dùng cấu hình đã được giao, không lưu bí mật vào tài liệu hoặc browser. Frontend chỉ dùng URL và publishable key. Chỉ sinh lại precache qua `node web/app/tools/precache.mjs` khi một thay đổi runtime đã được duyệt.
