# QA cuối — yêu cầu Luna và kiểm thử âm

Ngày rà soát: 13/11/2026. Đây là kiểm tra mã nguồn và test cục bộ cho bản demo Expo; không phải nghiệm thu thiết bị, nội dung y khoa hay CV thật.

## Tóm tắt

- Không tái hiện được lỗi chức năng P0/P1 trong các test core chạy được. Kết quả vẫn chỉ áp dụng cho mock.
- Các lỗi typecheck/native đầu tiên xảy ra khi quá trình nâng SDK 55 → 57 → 58 và cài dependency của Terra còn chạy; kết quả ổn định sau migration đã thay thế: typecheck PASS, native 28/28 PASS.
- `package.json` và lockfile hiện cùng khai báo Expo 58.0.25, RN 0.88.1, React 19.3.0, `jest-expo` 58.0.14. Tài liệu mobile trước đó còn nhắc SDK54 nên đã cũ sau migration.
- Test core hiện có cùng test QA cuối: **46/46 PASS**. Tệp test mới kiểm tra callback cấp quyền cũ, tiến trình đầy đủ của hai trace và giữ nguyên step qua fatal clear; không sửa source.
- PM ghi nhận web export PASS (302 modules), visual smoke PASS (11 ảnh/14 checks), Expo Doctor 20/20 PASS và iOS JavaScript export 671 modules PASS. Smoke xác nhận không có clock/battery giả và không tràn ở các viewport chụp; tôi đã xem trực tiếp ảnh fatal landscape. Đây không phải native build/iPhone PASS.
- Không có PASS trên iPhone thật. Camera/permission hệ điều hành, âm thanh, xoay/safe area, background, lưu trữ native và share sheet vẫn là cổng ngoài.

## Đối chiếu 14 nhóm yêu cầu

| # | Yêu cầu | Bằng chứng hiện có | Kết luận / giới hạn |
|---|---|---|---|
| 1 | Onboarding, cảnh báo training-only và hướng dẫn gọi 115 | `Primitives.tsx` SafetyNotice; `preparation.test.tsx`; `application.native.test.tsx` | Chuỗi tiếng Việt và 115 có trong source/test. Không đánh giá y khoa wording. |
| 2 | Điều hướng và phạm vi tình huống | `flow.ts`; `flow.test.ts`; `application.native.test.tsx` | Drowning và seizure demo được nối; không thấy dashboard/lớp thật. Native suite PASS 28/28 sau migration. |
| 3 | Từ chối quyền camera, thử lại/settings, camera-free | `camera.tsx`; `camera.native.test.tsx`; app denial test; `final-acceptance.test.ts` | Logic/mock có nhánh lỗi và fallback; không kiểm tra hộp thoại/quyền iOS thật. Settings chưa xác minh trên thiết bị. |
| 4 | Vòng đời camera, background và giải phóng preview | `camera.tsx`; camera adapter test; AppState test | Source gỡ preview khi nền; automated adapter test dùng mock. Chưa chứng minh camera thật được giải phóng/tái mở. |
| 5 | Orientation, safe area và bố cục responsive | `policy.test.ts`, UI test, [`visual-smoke.json`](evidence/final-qa/visual-smoke.json) | Web smoke PASS với 320×740, 390×844, 844×390, không tràn. Xoay/notch iPhone chưa thử. |
| 6 | Thử loa, lỗi audio và tiếng Việt | `audio.ts`; `audio.native.test.ts`; UI chuẩn bị | Source dùng WAV và TTS `vi-VN`; native suite PASS gồm audio tests. Không nghe loa/giọng thật. |
| 7 | Placeholder tài nguyên không giả tải model | `PreparationScreens.tsx` UI-04c; `flow.test.ts` | Nhãn là “mô phỏng”; không tìm thấy service/model loader. Trải nghiệm native chưa xác minh. |
| 8 | Calibration thủ công, chỉ tiếp tục sau đủ checklist | `flow.ts`; `flow.test.ts`; `preparation.test.tsx` | Ba checkbox được khóa ở trạng thái chưa đủ; bỏ chọn sẽ mở khóa lại. Không phải calibration AI. |
| 9 | Trace drowning hoàn chỉnh | `demo.ts`; demo/core/App tests; test QA cuối | Test mới xác nhận đủ thứ tự 5 step, fatal được clear tại cùng step, kết quả còn fatal history và không có score/pass. |
| 10 | Trace seizure chỉ có một lỗi | `demo.ts`; demo/App tests; test QA cuối | Test mới xác nhận cấu hình một step, đúng một `error_started`/`error_cleared`, kết quả `not_assessed`; hoàn toàn synthetic. |
| 11 | Warning/fatal, clear và trở lại đúng bước | `core-acceptance.test.ts`; `demo.test.ts`; App integration test; test QA cuối | Warning không chặn; fatal pause và clear giữ cùng step. Kịch bản được kiểm tra bằng clock giả, chưa kiểm tra ý nghĩa lâm sàng. |
| 12 | Dừng, thử lại, kết quả, lịch sử, export và lỗi storage | `application.native.test.tsx`; `policy.test.ts`; `core.test.ts` | Core PASS; native suite PASS 28/28, gồm app/history recovery. Native filesystem/share sheet chưa thử. |
| 13 | Placeholder tính năng tương lai bị vô hiệu hóa | `PreparationScreens.tsx` | “Lớp học”, tình huống khác và tham gia lớp có disabled state; chưa có backend/đăng nhập giả trong source được rà soát. Screenshot cuối chưa kiểm tra. |
| 14 | Nhãn mock/live trung thực, không đo giả và không có chrome OS giả | `App.tsx`, `TrainingScreens.tsx`, `PreparationScreens.tsx`; core acceptance; test hiện có `9:41` | Source ghi mô phỏng/DRAFT/chưa AI/Chưa đo/Chưa đánh giá, pass và score null. UI không dựng status bar giả theo source; test hiện có chỉ kiểm `9:41` ở một màn hình, chưa audit mọi màn/trạng thái. |

## Test bổ sung

Đã thêm [`final-acceptance.test.ts`](../../mobile/tests/qa/final-acceptance.test.ts):

1. Từ chối quyền → camera-free; callback cấp quyền cũ đến trễ không đổi lại route hoặc bỏ nhãn camera-free.
2. Trace drowning hoàn tất cả năm step; fatal start/clear ở cùng step; kết quả giữ `fatalEverOccurred` và score/pass null.
3. Trace seizure có đúng một lỗi synthetic; kết quả vẫn `not_assessed`, score/pass null.

**Lịch sử tác giả:** không thấy metadata tác giả riêng cho từng test cũ. Tài liệu handoff gộp source và tests trong cùng đợt tích hợp; do đó không thể xác nhận độc lập tác giả các test cũ. Ba test QA mới được viết trong lượt rà soát này, tách khỏi source implementation.

## Lệnh đã chạy và kết quả

Chạy tại `D:\project\First_AIde\mobile`:

| Lệnh | Kết quả |
|---|---|
| `npm.cmd run typecheck` | **PASS, exit 0** — log PM tại [`typecheck.log`](evidence/final-qa/typecheck.log). Lỗi module/type từ lần chạy lúc migration là transient và đã được superseded. |
| `npm.cmd run test:core` (trước test bổ sung) | **PASS 42/42** |
| `npm.cmd run test:native -- --runInBand` | **PASS, 28/28 tests, 6 suites** — log PM tại [`native-tests.log`](evidence/final-qa/native-tests.log). PowerShell có wrapper stderr `NativeCommandError`, nhưng log Jest kết thúc 6/6 suite và 28/28 test PASS, exit 0. Lỗi thiếu preset ban đầu là transient và đã được superseded. |
| `npm.cmd run test:core` (sau sửa assertion same-step) | **PASS 46/46** |
| Expo Doctor | **PASS 20/20** — PM báo cáo trong [`SDK58_MIGRATION.md`](SDK58_MIGRATION.md). |
| Expo web export | **PASS, 302 modules, exit 0** — PM xác nhận; export log/command transcript không có trong `evidence/final-qa`. |
| Web visual smoke | **PASS, 11 ảnh/14 checks** — [`visual-smoke.json`](evidence/final-qa/visual-smoke.json); 3 viewport, no overflow, fake clock/battery false. |
| Expo iOS export | **PASS, 671 modules** — command `npx.cmd expo export -p ios --clear --output-dir .expo-sdk58-export`, ghi trong [`SDK58_MIGRATION.md`](SDK58_MIGRATION.md); JavaScript bundle, không phải native build. |

Không chạy npm install/ci và không sửa dependency. Typecheck/Jest/web export/Doctor/iOS export do PM/Terra chạy, không lặp trong lượt này. Web export 302 modules được PM xác nhận nhưng export log/command chưa được đưa vào thư mục evidence. Không có thay đổi clinical/scoring/CV/web, không commit/push/publish.

## Còn cần xác minh

- SDK58 package/lock, app config, core reducer/config/demo và test suites đã được kiểm tra đọc-only; phiên bản phụ thuộc tương thích trong manifest/lock. Chưa có native iPhone run hoặc xác nhận hành vi phần cứng từ static/source tests.
- Vinh chạy walkthrough Expo Go trên iPhone thật: xin/từ chối quyền và retry/settings, preview, speaker/TTS, xoay/notch, background/resume, filesystem và share sheet; ghi rõ thiết bị/OS/Expo Go.
- Han/Vinh thống nhất hợp đồng CV và reviewer y khoa duyệt thủ tục, prompt, ngưỡng, severity, nội dung công khai. Không có bằng chứng on-device processing từ QA này.
- Chạy visual smoke cho các màn chưa chụp và audit chrome giả trên toàn bộ trạng thái; font iPhone và khả năng đọc ở khoảng cách 2 m còn chưa xác minh.
