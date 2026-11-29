# ADR-0006: Chiến lược hàng đợi offline FIFO trên thiết bị (`first-aide-db`)

- **Status:** `RECONSTRUCTED` · `PARTIAL` (`AS-IS` tại `668b7ce`) / `REPORTED — Codex Cloud` (Đ1 Hardening chưa có trong workspace)
- **Date:** 2026-11-26
- **Scope:** `web/app/js/core/storage.js`, `web/app/js/screens/goi6/station-remote.js`, `station-api.js`, `c4-luot-tap.js`

---

## Context

Chế độ trạm (Khu C) chạy trên điện thoại đặt trong lớp học thực địa (trường học, nhà máy), nơi Wi-Fi hoặc 4G có thể mất kết nối giữa buổi. Khi học viên hoàn tất lượt tập/kiểm tra ở màn C4 mà thiết bị mất mạng hoặc máy chủ tạm lỗi (`5xx`, `429`, `401`), kết quả không được mất: phải lưu bền trên thiết bị và tự động đồng bộ lại theo đúng thứ tự khi có mạng/trạm hợp lệ, đồng thời báo số lượt chờ (`pendingCount`) về bảng theo dõi giảng viên D4 qua `heartbeat`.

Đồng thời phải bảo toàn tên kho lưu trữ nội bộ `first-aide-db` (`AGENTS.md` mục 6) để không làm mất dữ liệu tự tập và hàng đợi đã lưu trên máy.

---

## Decision

### Bổ sung Đ4 trên handoff

Hàng đợi giữ khóa `station_pending_queue_v1`. Lỗi vĩnh viễn đã phân loại chuyển sang trạng thái cách ly ngay trên cùng mục, với `reconciliation.kind`, mã HTTP và mã lỗi. Một lần ghi bền giữ nguyên tất cả mục cùng metadata, tránh khoảng trống giữa xóa khỏi queue và ghi nơi khác. Các mục cách ly vẫn được tính là chưa đồng bộ và giữ UUID, học viên và buổi gốc.

Lỗi mạng, 429 và 5xx giữ FIFO, với backoff từ 1 đến 60 giây lưu theo mục và kiểm tra trên các lượt flush hiện có. Buổi đã đóng và `409 session_mismatch` dừng gửi phần còn lại. IndexedDB xác nhận sau commit, thử lại nếu mở DB lỗi và giữ trạng thái đọc lỗi khi chưa kiểm chứng được backend hiện tại. Một lượt được bỏ khỏi queue sau ACK đúng UUID và cập nhật queue bền thành công. Quy trình giải quyết mục cách ly, đối soát buổi đã đóng và sửa dữ liệu đã đồng bộ vẫn thuộc quyết định của Owner. [Checkpoint](../reports/2026-11-27-backend-autonomous-checkpoint.md)

Các phiên bản cũ có thể để lại bản khác nhau trong IndexedDB và localStorage. Nếu phát hiện khác biệt, cả hai bản được giữ để đối soát. Khi chỉ có bản localStorage, queue commit bản gốc sang IndexedDB trước, xác nhận dọn bản mirror, rồi mới ghi thay đổi đang chờ. Nếu dọn mirror lỗi, bản gốc vẫn đọc được để thử lại.

### Đang thực thi (`AS-IS` tại `668b7ce`)

1. **Tầng lưu trữ phân cấp trong `core/storage.js` (`first-aide-db`):**
   - `createStorage()` sử dụng IndexedDB (`dbName = "first-aide-db"`, `storeName = "app_kv"`) làm lớp chính, ghi song song vào `localStorage` (tiền tố `"first_aide:"`) và `memoryFallback` (RAM `Map`) làm dự phòng (`storage.js:7-9, 182-227`).
2. **Hàng đợi FIFO tại khóa `station_pending_queue_v1` trong `station-remote.js`:**
   - Khi đang offline (`station-api.js:1131-1139`), không có `stationToken` (`station-remote.js:365-382`), hoặc `POST /station/results` gặp lỗi mạng / `status === 0` / `>= 500` / `401` / `429` (`station-remote.js:406-430`), client gọi `enqueueResult()` gắn `SessionResult.id` UUID cố định và ghi vào mảng FIFO trong `storage`.
   - Nếu mục cùng UUID đã nằm trong hàng đợi, `enqueueResult` cập nhật tại chỗ thay vì thêm trùng (`station-remote.js:234-249`).
   - Khi gửi thành công một lượt mới (`station-api.js:1154-1156`) hoặc khi có mạng/mở lại trạm, `flushQueue()` duyệt mảng theo đúng thứ tự FIFO: gặp `200`/`201` thì bỏ khỏi hàng đợi; gặp bất kỳ lỗi nào thì **dừng vòng lặp (`aborted = true`)** để giữ nguyên thứ tự FIFO và ghi lại các mục còn lại (`station-remote.js:468-500`).
3. **Đổi học viên `"Không phải tôi"` trên mục chưa đồng bộ:**
   - `station-api.js:1259-1265` chỉ gọi `remote.updateQueuedStudent()` khi `!prevRecord.synced`; nếu lượt đã gửi lên server thì chỉ cập nhật state cục bộ mà không đồng bộ thay đổi lên server.

### Hạn chế & lỗi hiện hành trong `668b7ce` (`AS-IS` gaps)

1. **Lọc hàng đợi theo `classId` thay vì `sessionId` (`station-remote.js:205-226, 237, 444-513`):**
   - Mỗi mục hàng đợi chỉ lưu `classId` (không lưu `sessionId`), và `matchClassFilter()` còn trả `true` cho mục thiếu `classId` (`station-remote.js:209-211`).
   - **Hệ quả:** nếu máy trạm mở một buổi mới của cùng lớp (ví dụ buổi kiểm tra sau khi buổi tập trước đã đóng), `flushQueue({ classId })` sẽ đẩy các lượt tập cũ còn kẹt sang `POST /station/results` bằng `stationToken` của buổi mới → ghi nhầm vào sai `class_session_id`!
2. **Báo ghi thành công giả khi không lưu được bền (`core/storage.js:223`):**
   - Trong `storage.set()`: `return savedLocal || true;` luôn trả `true` ngay cả khi cả IndexedDB lẫn `localStorage` đều thất bại và dữ liệu chỉ nằm trong `memoryFallback` (RAM). Nếu đóng/tải lại trình duyệt, lượt kết quả sẽ mất hoàn toàn dù người dùng không thấy cảnh báo.
   - Ở `c4-luot-tap.js:270-290`, `finalizeTurn` cũng không kiểm tra kết quả lưu trước khi chuyển sang màn C5/C5t.
3. **Chưa tuần tự hóa truy cập hàng đợi & giới hạn Web Locks fallback:**
   - Các thao tác đọc–sửa–ghi mảng `station_pending_queue_v1` (`enqueueResult`, `flushQueue`, `updateQueuedStudent`) không có khóa; nếu `sendResult` và `flushQueue` (hoặc nhiều tab cùng origin) chạy chồng lên nhau, thao tác ghi sau có thể ghi đè làm mất phần tử vừa thêm hoặc gửi lặp.
   - Kể cả khi áp dụng **Web Locks** (`navigator.locks`, `REPORTED` ở Đ1 Hardening), API này đòi hỏi secure context (HTTPS hoặc localhost) và trình duyệt hỗ trợ; nếu rơi về fallback tuần tự hóa trong bộ nhớ (in-process promise chain), hệ thống **không tuần tự hóa được giữa nhiều tab trình duyệt**.
4. **Phân loại lỗi retry chưa tách biệt & Head-of-line blocking (`station-remote.js:406-441, 495-497`):**
   - `sendResult` chỉ xếp vào hàng đợi với lỗi tạm thời (`network_error`, `0`, `5xx`, `401`, `429`), không xếp lỗi `4xx` khác (`400`/`404`/`409`/`413`/`422`). Tuy nhiên trong `flushQueue`, **bất kỳ lỗi nào không phải `200`/`201`** (kể cả lỗi vĩnh viễn theo từng mục như `400`/`404`/`409`/`413`/`422` phát sinh sau khi xếp hàng) đều làm dừng toàn bộ vòng lặp (`aborted = true`), gây **head-of-line blocking** chặn mọi lượt hợp lệ đứng sau (`INV-08`).
5. **Giới hạn Browser Storage, Origin Isolation, Eviction & Station Recovery:**
   - *Origin isolation:* `IndexedDB` (`first-aide-db`) và `localStorage` bị cô lập nghiêm ngặt theo origin (`scheme + host + port`). Chuyển từ HTTP sang HTTPS, đổi domain/cổng, hoặc mở tab ẩn danh sẽ **không thấy** hàng đợi đã lưu ở origin cũ.
   - *Storage eviction & quota:* Trình duyệt di động (đặc biệt iOS Safari dưới áp lực bộ nhớ hoặc ITP khi chưa gọi/không được cấp `navigator.storage.persist()`) có thể tự xóa `IndexedDB`/`localStorage`; `localStorage` thường giới hạn ~5 MiB nếu rơi dự phòng khỏi IndexedDB.
   - *Station recovery sau reload hoặc hết hạn QR (`INV-06`):* `stationToken` chỉ nằm trong RAM (`station-remote.js:133`), nên khi tải lại/sập tab, token mất trong khi dòng `stations` cũ vẫn `closed_at IS NULL` (trạm mới mở lại cùng số bị `409 station_taken`) và QR hết hạn sau 10 phút — đòi hỏi giảng viên đổi QR (nếu hết hạn) và mở lại trạm khi buổi gốc vẫn còn `dang-dien-ra`.

### Đã báo cáo (`REPORTED — Codex Cloud`, chưa có trong workspace)

- **Đ1 Hardening (`REPORTED`, `codex-d1-hardening-report.md:29-33, 49-56`):**
  - Lưu cố định `sessionId` và học viên của lượt từ lúc mở C4; `flushQueue` chỉ gửi các mục khớp `sessionId` của trạm đang mở; giữ lại mục của buổi khác hoặc mục cũ thiếu `sessionId` trên thiết bị.
  - Bổ sung kiểm tra `sessionId` phía Edge (`409 session_mismatch`).
  - Tuần tự hóa thao tác thêm/sửa/dọn hàng đợi bằng **Web Locks** (trong cùng cửa sổ và giữa các tab khi trình duyệt hỗ trợ).
  - Sửa `core/storage.js` chỉ xác nhận thành công khi ghi bền thực sự (IDB hoặc `localStorage`), không tính RAM; màn C4 bổ sung thông báo kỹ thuật `"Chưa lưu được kết quả."` và nút `"Thử lại"` khi lưu thất bại.
  - Ghi nhận rõ vẫn **chưa có quy trình đối soát** cho các mục kẹt thuộc buổi đã đóng hoặc mục lỗi chặn đầu hàng đợi.

---

## Alternatives

1. **Dùng Background Sync API của Service Worker (`SyncManager`):**
   - Hỗ trợ đồng bộ khi đóng trang trên Chromium, nhưng không được hỗ trợ ổn định trên iOS Safari (thiết bị mục tiêu thực tế của dự án) và Service Worker không có quyền truy cập `stationToken` vốn chỉ giữ trong RAM của tab đang mở.
2. **Mỗi lượt lưu thành một bản ghi riêng theo khóa `turn:<uuid>` trong IndexedDB thay vì một mảng JSON chung:**
   - Giảm rủi ro ghi đè chéo toàn mảng và cải thiện hiệu năng khi hàng đợi lớn, nhưng phức tạp hơn khi dự phòng sang `localStorage` và đòi hỏi đổi cấu trúc lưu trữ trong `first-aide-db`.
3. **Cho phép gửi chéo buổi nếu cùng `classId`:**
   - Tăng tỷ lệ "gửi được" khi buổi cũ đã đóng, nhưng làm sai lệch nghiêm trọng dữ liệu nghiên cứu (lẫn lượt tập vào buổi kiểm tra trước/sau/sau 2 tuần).

---

## Rationale

### `EVIDENCED`
- **Yêu cầu giữ lượt offline khi mất mạng và tự gửi lại theo thứ tự:** `docs/plans/2026-11-26-backend-d1.md:31,200-201` (test `mat-mang-vao-hang-doi`, `co-mang-gui-lai`).
- **Ràng buộc giữ tên kho dữ liệu `first-aide-db`:** `AGENTS.md` mục 6 và `web/app/js/core/storage.js:7`.
- **Nguyên nhân lỗi lọc theo `classId` và lỗi `savedLocal || true`:** bằng chứng trực tiếp trong `station-remote.js:205-226,470` và `core/storage.js:223`; phân tích sửa đổi ghi nhận trong `docs/reports/codex-cloud/codex-d1-hardening-report.md:29-33` (`REPORTED`).

### `INFERRED`
- `core/storage.js` ban đầu được thiết kế cho phần tự tập (Khu A, B) với tiêu chí "không bao giờ làm vỡ luồng ứng dụng" (`storage.js:4`), nên trả `true` kể cả khi rơi về `memoryFallback`; khi tái sử dụng cho hàng đợi chế độ trạm (nơi mất kết quả là lỗi nghiêm trọng), hành vi "im lặng rơi về RAM" trở thành lỗ hổng.
- Chọn dừng vòng lặp FIFO khi lỗi nhằm bảo toàn thứ tự thời gian và tránh spam request khi mạng đã rớt, nhưng chưa phân biệt lỗi tạm thời (mạng/`5xx`/`429`) với lỗi vĩnh viễn theo từng mục (`400`/`404`/`409`).

### `UNKNOWN`
- Giới hạn dung lượng tối đa cho hàng đợi trên điện thoại cấu hình thấp (ví dụ bao nhiêu lượt offline tối đa trước khi đầy `localStorage` ~5 MB nếu IndexedDB bị chặn) chưa được đo đạc và chốt trong spec.

---

## Consequences

### Tích cực
- Thiết kế đơn giản, tương thích mọi trình duyệt di động (kể cả iOS Safari không có Background Sync), tận dụng hạ tầng lưu trữ sẵn có `first-aide-db`.
- Kết hợp với UUID idempotency (ADR-0003), cho phép retry an toàn sau mất mạng mà không nhân đôi kết quả.

### Đánh đổi
- Do `stationToken` chỉ ở trong RAM (`station-remote.js:133`), nếu tải lại app khi còn hàng đợi, giảng viên/trạm phải quét lại QR của **đúng buổi gốc** (khi buổi còn đang mở) để tiếp tục gửi.
- Nếu áp dụng Đ1 Hardening (`sessionId` bắt buộc), cần phát hành đồng bộ Edge Function và PWA + cập nhật `precache.json` (`node web/app/tools/precache.mjs`).

### Rủi ro còn tồn tại (`AS-IS` tại `668b7ce`)
- **Ghi nhầm buổi (P0):** lọc theo `classId` có thể đẩy lượt tập cũ vào buổi kiểm tra mới của cùng lớp.
- **Mất dữ liệu im lặng (P0):** `core/storage.js:223` trả `true` khi chỉ lưu trên RAM; C4 không báo lỗi lưu.
- **Mất/lặp mục khi chạy đồng thời (P1):** thiếu Web Locks cho thao tác đọc–sửa–ghi mảng hàng đợi.
- **Kẹt hàng đợi (P1) & thiếu đối soát (P2):** một mục lỗi `4xx` chặn toàn bộ các mục hợp lệ phía sau; lượt offline còn tồn sau khi giảng viên đã bấm kết thúc buổi chưa có quy trình thu hồi/đối soát.

---

## Evidence

- `web/app/js/core/storage.js:7-9, 181-227` (`first-aide-db`, `return savedLocal || true;` tại dòng 223)
- `web/app/js/screens/goi6/station-remote.js:13, 133, 205-263, 360-533` (`station_pending_queue_v1`, `matchClassFilter`, `enqueueResult`, `sendResult`, `flushQueue`, `updateQueuedStudent`)
- `web/app/js/screens/goi6/station-api.js:1131-1160, 1259-1265` (gọi `enqueueResult`/`sendResult`/`flushQueue` theo `classId`, giới hạn `reassignLastTurnLearner`)
- `web/app/js/screens/goi6/c4-luot-tap.js:250-291` (`finalizeTurn` chưa kiểm tra lỗi lưu bền trước khi chuyển sang C5/C5t)
- `docs/reports/codex-cloud/codex-d1-hardening-report.md:29-33, 49-56` (`REPORTED`)

---

## Open questions

1. **PO / Owner (`BE-P1-01`, `MVP_SCOPE.md` — BẮT BUỘC chốt phạm vi trước Pilot hay sau Pilot Đ2):** Thống nhất quy trình đối soát cho các lượt offline kẹt sau khi buổi gốc đã kết thúc (hoặc mục cũ thiếu `sessionId`, mất `stationToken`, ambiguous commit `INV-09`) là hạng mục **bắt buộc trước Pilot** hay **hoãn sang Đ2**, và chọn cơ chế xử lý (mở cửa sổ đồng bộ muộn, xuất cục bộ từ trạm hay hủy có xác nhận).
2. **Kỹ thuật / UI (`INV-08`):** Trong `flushQueue`, tách bạch phân loại lỗi retry tạm thời (`network`/`5xx`/`429`/`401`) với lỗi vĩnh viễn (`400`/`404`/`409`/`413`/`422`) để cách ly mục lỗi (quarantine/dead-letter) tránh head-of-line blocking? Đồng thời thiết kế fallback khi thiếu Web Locks và cảnh báo rủi ro origin isolation / storage eviction trên iOS Safari?
3. **PO / UI:** Câu chữ cảnh báo khi không lưu được bền ở C4 (Codex Đ1 Hardening dùng tạm `"Chưa lưu được kết quả."` và nút `"Thử lại"`) cần được rà soát/chốt chính thức với bảng từ ngữ UI Đ1.

## Bổ sung Final Backend Polish

C5 live bảo toàn học viên gốc khi ACK chưa chắc chắn. D6 xác thực chủ lớp trước khi đọc các bản hàng chờ cùng origin và giữ riêng hai nguồn khi dữ liệu khác. RPC đối soát chỉ kiểm tra và ghi audit. Lượt muộn chưa ghi vẫn pending cho đến khi Owner duyệt quy tắc chấp nhận. Lượt đồng bộ chưa xác định consent chỉ dùng cho luyện tập.


## Bổ sung Final Acceptance Audit

D6 từ chối lớp không khớp route và kiểm owner trên server trước khi đọc storage. Giới hạn áp dụng sau khi lọc đúng lớp. Mục legacy không xác minh được vẫn nằm nguyên trong từng mirror, với số mục giữ lại hiển thị ngay cạnh bản tương ứng. Chuyển thiết bị phụ thuộc producer an toàn có thể giữ nguyên payload và loại được thông tin bí mật. Import hiện tại tiếp tục chỉ đối chiếu, với audit ở server.


## Bổ sung quyết định F03 ngày 29/11/2026 — Teacher-approved Late Recovery

Giữ FIFO và retry của buổi mở, đồng thời tách assessment khỏi quyết định ghi recovery. Candidate mở rộng assessment per-item, cùng RPC owner-only để accept/reject một mục offline sau khi buổi đóng. Accept yêu cầu evidence `teacher_observed` hoặc `supervisor_confirmed`, reason và timestamp gốc nguyên vẹn thuộc cửa sổ server `[started_at, ended_at)`. Deadline là 24 giờ sau giờ đóng theo server; xác nhận `confirmed_existing` luôn được phép sau deadline và không đổi kết quả/lịch sử/research flags hiện có. Lượt mới được lưu với `include_in_research=false`.

Quyết định ổn định theo UUID và fingerprint chính xác; accept/reject đối nghịch không ghi đè. Reject có thể dùng `insufficient_evidence`. Việc validate và ghi decision/result/audit dự kiến khóa lớp → buổi → UUID → học viên → trạm và commit nguyên tử. Migration `02000` và implementation là PLANNED/WIP; manifest/test candidate đến `01900` là lịch sử trước contract này, không phải bằng chứng runtime. Chuyển thiết bị vẫn BLOCKED. Chi tiết contract tại [OFFLINE_RECOVERY.md](../architecture/OFFLINE_RECOVERY.md).

`02050` giữ mốc buổi đã đóng bất biến. Hold và receipt bền tách nguồn, cùng UUID khác nội dung không hiện đã xử lý.
