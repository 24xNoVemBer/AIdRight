# AIdRight · Hợp đồng bàn giao AI/Vision

**Baseline được Owner nghiệm thu `0aec7a2` · precache `283cbfb089cd` · Frontend Feature Freeze.** Tài liệu này tổng hợp các điểm nối đang dùng trên baseline và công việc Han tiếp nhận.

## Kiến trúc và vị trí nối

| Phần | Trách nhiệm và source |
| --- | --- |
| PWA và navigation | [App](../../../web/app/), [manifest màn](../../../web/app/js/screens/manifest.js), [router](../../../web/app/js/core/router.js), [store](../../../web/app/js/core/store.js), [storage](../../../web/app/js/core/storage.js) và [service worker](../../../web/app/sw.js). Router quản lý vòng đời màn và chọn kho dữ liệu mẫu hoặc người học. |
| Chuẩn bị | [B3](../../../web/app/js/screens/goi3/b3-xoay-ngang.js) tải/tái dùng model cache. [B4](../../../web/app/js/screens/goi3/b4-can-chinh.js) mở camera và căn chỉnh, [B5](../../../web/app/js/screens/goi3/b5-muc-tieu.js) nhận handle rồi chuyển B6. [Alignment logic](../../../web/app/js/screens/goi3/alignment-logic.js) quản lý các điều kiện cảnh và handle dùng chung. |
| Producer CPR | [Pose](../../../web/vision/pose.js) dùng MediaPipe với GPU rồi CPU, gọi `onFrame(msg)` từ video cục bộ, mục tiêu khoảng 15 Hz. [RateMeter](../../../web/vision/rate.js) xuất nhịp/đếm ép từ tín hiệu cổ tay. [Hợp đồng Vision](../../../web/vision/README.md) ghi giới hạn của producer. |
| Tiêu thụ và hiển thị | [B6 session view](../../../web/app/js/screens/goi4/session-view.js) gắn callback, lọc frame, đồng bộ audio và đưa state qua [Practice VM](../../../web/app/js/session/practice-state-map.js) vào [Practice Shell](../../../web/app/js/components/practice-shell.js). |
| Engine và kết quả | [Engine](../../../web/app/js/session/engine.js) nhận frame qua `onFrame(msg)`, dùng giao thức trong [steps](../../../web/app/js/session/steps.js), sở hữu chuyển bước, ưu tiên an toàn, thời gian, scoring và outcome. `onComplete` trả `SessionResult`. B6 lưu kết quả qua store, rồi [B7](../../../web/app/js/screens/goi5/b7-ket-qua.js) mở bằng đúng ID. |
| Trạm và Web giảng viên | [Gói 6](../../../web/app/js/screens/goi6/), [Web giảng viên](../../../web/instructor/), [cấu hình public client](../../../web/shared/api-config.js) và [Edge station](../../../supabase/functions/station/). Đây là luồng riêng. [Kiến trúc Backend](../../architecture/BACKEND_ARCHITECTURE.md) · [Hợp đồng API](../../architecture/API_CONTRACTS.md). |

CPR đi Home → Module → Cấp/Kỹ năng → B1/B2 → B3 → B4 → B5 → B6. B4 khóa khi có người, thấy hai vai và ánh sáng đủ liên tục 2 giây. Mẫu ánh sáng không đọc được giữ `unknown` và đặt lại khoảng giữ. Cầm máu đi B1 → B3 → B5 → B6, không mở camera. *(Cập nhật 04/12/2026, [ADR-0007](../../adr/0007-cam-mau-khong-dung-ai-d1.md): Cầm máu không dùng camera ở Đ1; các dòng BLEED trong tài liệu này là lịch sử.)* B5 bàn giao handle, tránh mở lại stream giữa các gate.

B6 dùng handle của B4 nếu còn phù hợp. Nhánh trực tiếp có thể tự mở camera và gắn Pose cho CPR. Khi thay producer, giữ API `onFrame`, `attach(video)`, `meter.resetCount()`, `meter.reset()`, `stop()` và `close()` theo vai trò ở source. Engine điều khiển reset count lúc đổi pha/chu kỳ và reset meter khi phục hồi theo giao thức. Một callback cho mỗi frame được xử lý. Giữ cùng stream/instance qua C05. Khi thoát hoặc kết thúc, gỡ callback và đóng handle, stream, audio của phiên.

## Observation contract

| Trường | Ý nghĩa và giá trị thiếu |
| --- | --- |
| `t`, `person_found` | `t` là giây theo nguồn và tăng dần trong phiên. Frame xử lý mà mất người phát `person_found: false` để engine tính mất khung. Dừng gửi frame không tự tạo elapsed. |
| `compression.active/count/rate_bpm/zone` | Boolean hoạt động, count nguyên không âm tính từ reset gần nhất, BPM hoặc `null`, vùng `slow/ok/fast` hoặc `null`. BPM số đi vào kết quả; HUD dùng vòng theo state. Khi chưa đo, giữ `null`; không điền 0 hoặc kéo dài mẫu cũ. |
| `signals.hands_on_chest`, `signals.doll_lifted` | Heuristic CPR Pose trả boolean hoặc `null`. Engine nhận tay rời khi `hands_on_chest === false`. Nhấc kích hoạt fatal ở `true`, hồi phục cần có người và `doll_lifted === false` liên tục theo engine. |
| `doll_found`, `head_tilted`, `mouth_to_mouth`, `object_in_mouth` | Producer Pose hiện không quan sát các trường này và trả `null` ở vị trí tương ứng trong message. Các bước B18 được xử lý theo frame-time và ghi `unscored` như giao thức hiện có. Không tự xác nhận từ việc camera đang phát. |
| `debug.shoulders_visible`, `debug.shoulders`, `debug.wrists` | B4 dùng cờ hai vai. Tọa độ chuẩn hoá theo ảnh nguồn trước khi lật gương. Giữ hình ảnh, tọa độ debug và landmark cục bộ. |
| `meta.brightness` | B4 lấy luminance cục bộ, ngưỡng hiện hành 42 trên thang 0–255. Không có mẫu hợp lệ thì “Chưa đọc được”. Giá trị 130 là đầu vào Fake Vision. |
| `signals.hand_lifted`, `signals.off_target` (BLEED) | Hai boolean là điều kiện nhận frame **có người** ở B6 Cầm máu. Pose CPR thiếu hai trường này. `false` có nghĩa producer đã quan sát và xác định không có lỗi tương ứng. Thiếu quan sát thì để thiếu/`null`; B6 loại frame có người chưa đủ hai cờ, frame mất người tường minh vẫn đi nhánh mất khung. |

Giữ phân biệt `null`, `false` và số 0 trên kết quả. Nếu cả phiên không có quan sát BLEED hợp lệ được xử lý khi không tạm dừng, B6 giữ “Chưa đo” và lưu `holdDurationSec`, `liftCount`, `offTargetSec` là `null`. Fake CPR không có frame đo giữ `longestPauseSec` và `handsOffCount` là `null`. Engine hiện có quy tắc riêng cho việc tích lũy thời gian; producer không suy đoán trạng thái từ frame vắng mặt. [Mã B6](../../../web/app/js/screens/goi4/session-view.js) · [Engine](../../../web/app/js/session/engine.js).

## Năng lực và mức chứng cứ

- **CPR hiện có trong mã.** Pose 2D cấp lần ép, BPM, vùng nhịp, proxy tư thế tay và nhấc búp bê, cờ thấy người/vai. Các ca mô phỏng và bộ test tín hiệu kiểm phần mềm. Độ nhạy, sai số, trường hợp nhấc thấp, FPS và phục hồi trên thiết bị thật của luồng tích hợp cần AI Evaluation. Không có phép đo đủ tin cậy cho độ sâu, lực, độ nhả ngực, hiệu quả thổi hoặc nhận diện búp bê độc lập.
- **Cầm máu không cần producer ở Đ1.** B6 chạy theo đồng hồ (`source: "clock"`), kèm tín hiệu cảm ứng `palm_on_screen` từ `touch-hold.js`; không nối vision. [ADR-0007](../../adr/0007-cam-mau-khong-dung-ai-d1.md). ~~Cần producer quan sát vùng vết thương/khăn, tay nhấc và tay lệch để cấp callback BLEED.~~
- **Thiết bị.** C10 là fallback thông báo âm thanh khi mất đầu ra, prompt chữ và đường C05 vẫn hoạt động. FPS thấp là tín hiệu tốc độ khung, không phải nhiệt độ. Phạm vi thử thật nằm ở [Giới hạn](KNOWN_LIMITATIONS.md).

## Bảo toàn hành vi

- Engine giữ scoring, unlock, protocol, B18 `unscored`, fatal và Cấp 3 trung tính. Producer phát quan sát chứ không đặt outcome, tự mở cấp hay tự xác nhận kỹ thuật.
- B6 Browser Back mở C05 trong cùng phiên. Tạm dừng đóng băng elapsed. Tiếp tục giữ phiên. Kết thúc lưu một `interrupted` đúng Result ID qua chung promise và đóng camera. Back từ R04 về Module, từ History về History đã lọc. Browser Forward mở lại record cũ. Tập lại đi qua luồng chuẩn bị. [Báo cáo Back](OWNER_BACK_NAVIGATION_REPORT.md).
- Fake/fixture seed snapshot người học bằng deep clone vào store in-memory riêng, không write-back lịch sử, streak, tiến độ hay queue. B7 mẫu tra đúng ID trong store mẫu của router và gắn “Mẫu”. Reload có thể mất kết quả mẫu. Route Trạm được chặn trong ngữ cảnh mẫu.
- Giữ các cổng MED-01, POL-01, ASSET-01, STR và Research Export. Xử lý media cục bộ. Chỉ hình thức nhập liệu đã duyệt và dữ liệu QA ở môi trường thử. [Luật nghiệp vụ](../../specs/BUSINESS_RULES.md) · [Bảo mật](../../engineering/SECURITY.md).
