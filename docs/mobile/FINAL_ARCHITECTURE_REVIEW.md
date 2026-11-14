# Rà soát kiến trúc và vòng đời cuối — bằng chứng độc lập

Ngày: 13/11/2026, Asia/Saigon. Reviewer: worker Sol #2. Lượt đầu: task `task_ae2caf70caae`, dispatch `ctx_9a5976d9b66a`; re-review sau migration: task `task_50582140419a`, dispatch `ctx_8196b4c96962`. Chỉ sửa báo cáo này, không sửa source/tests/package hoặc cài dependency.

## Kết luận cập nhật sau migration SDK58

**Không phát hiện blocker kiến trúc P0/P1 mới trong phạm vi review; đủ điều kiện chuyển bản mock SDK58 sang UAT trên iPhone do owner thực hiện.** Đây là readiness để bắt đầu UAT, không phải kết luận iPhone/native đã PASS hoặc phê duyệt core do vai Sol #2 từng phụ trách. A-01, A-02, A-03 bên dưới vẫn là **P2 đang mở**, không sửa hoặc mở rộng scope trong lượt này.

Đối chiếu độc lập SHA256 với `evidence/mobile-source-manifest.json`: **36 tệp baseline, 32 giữ nguyên, 4 thay đổi, 0 thiếu**. Bốn tệp đổi là `mobile/package.json`, `package-lock.json`, `app.json`, `tsconfig.json`; toàn bộ source app/core/platform/UI, entrypoint, WAV và test baseline giữ hash. Có một tệp mới `mobile/tests/qa/final-acceptance.test.ts` với bốn test bổ sung. Không thấy source/feature nào bị xóa hoặc thay logic trong migration: drowning, seizure một trace lỗi, fatal/clear, các pause reason, stop/retry, audio cancellation và history/save/export vẫn có đúng source đã trace. Hash nguyên vẹn không chứng minh API native SDK mới hoạt động trên OS; gate thiết bị vẫn còn.

### Package, lock và cấu hình cuối đã tự kiểm tra

- Lockfile v3 có root dependencies/devDependencies trùng manifest. **24 dependency trực tiếp** có installed version bằng version trong lock và nằm trong range manifest; mọi resolved URL trong lock dùng `https://registry.npmjs.org/`. Không suy ra audit bảo mật hoàn tất từ kiểm tra nguồn tải này.
- Installed/locked: **Expo58.0.25, React/React DOM/renderer19.3.0, RN0.88.1**; Jest30.5.2, jest-expo58.0.14, TypeScript6.0.3. Đối chiếu local `node_modules/expo/bundledNativeModules.json` cho **16 package có trong map: đều khớp**, gồm React/RN và native Expo adapters. Renderer pin chính xác19.3.0, không còn lệch React như lỗi migration tạm thời đã được Terra ghi.
- Package scripts và Jest testMatch giữ mục đích hiện có; không thêm lifecycle hook cài đặt, build phân phối, backend hay module sản phẩm. `tsconfig` vẫn strict/noEmit; thêm `types:['jest','node']` phục vụ toolchain test TypeScript6. Entry `index.ts` giữ hash, tiếp tục `registerRootComponent(App)`.
- `app.json`: vẫn `orientation:'default'`, iPad full screen; cả camera/audio đều `microphonePermission:false`, `recordAudioAndroid:false`, Android chặn RECORD_AUDIO. Plugin mới liệt kê sharing/status-bar; installed sharing plugin mặc định `ios.enabled` và `android.enabled` là false (`withShareExtension.js:33–36`), status-bar không có props thì trả config nguyên trạng (`withStatusBar.js`), không tự thêm inbound sharing flow hoặc OS chrome giả. Đã đọc plugin camera/audio SDK58, tùy chọn record false vẫn không thêm RECORD_AUDIO. Đây là kiểm tra config/plugin source, không phải kiểm tra permission của binary Expo Go hoặc native build.
- Đã đọc `SDK58_MIGRATION.md`: staged upgrade và các lỗi tạm thời được ghi rõ; không có thay đổi clinical/CV. npm audit23 findings và pending install-script approval của parcel watcher được Terra công bố; review này không chạy audit fix, không duyệt script và không thêm gate ngoài phạm vi mock UAT.

### Bằng chứng cuối và ai đã chạy

| Kiểm chứng | Kết quả và nguồn |
|---|---|
| Reviewer: PowerShell here-string → `node --input-type=module`, so SHA256 baseline và liệt kê src/tests mới | **PASS** 32/36 hash nguyên vẹn, đúng4 config/package thay đổi,0 thiếu; chỉ thêm QA final test. |
| Reviewer: here-string Node assert manifest/root-lock/installed/range, React/DOM/renderer alignment | **PASS**24 dependency, lock v3; không resolved URL ngoài npm registry. |
| Reviewer: here-string Node assert local Expo compatibility map và recording config | **PASS**16 package map; mic/record options tắt, RECORD_AUDIO blocked. |
| Reviewer: `npm.cmd run test:core` trên dependency ổn định, sau test QA thứ4 | **PASS 46/46**,0 fail/cancel/skip. Bổ sung4 test không thay source, phủ stale permission fallback, đủ5 bước drowning, fatal clear giữ step và một lỗi seizure không assessment. |
| PM: `npm.cmd run typecheck`, `npm.cmd run test:native -- --runInBand`, Expo check | PM báo **PASS**, Jest28 test/6 suites, qua Orca message `msg_ca22bb0ba55f`. Reviewer không chạy trùng. PM core45 trước test QA thứ4 được thay bằng lượt reviewer46/46 ở trên. |
| PM: web export và visual smoke sau migration | PM báo **PASS302 modules**, **11 ảnh/14 checks**, cùng message; `evidence/visual-smoke.json` ghi rõ React Native Web. Không dùng như test iPhone. |
| Terra: `npx.cmd expo-doctor@latest`; `npx.cmd expo export -p ios --clear --output-dir .expo-sdk58-export` | [`SDK58_MIGRATION.md`](SDK58_MIGRATION.md) báo **PASS20/20** và **PASS671 modules**; PM cũng xác nhận Doctor20/20. Là bằng chứng người thực hiện cung cấp, không phải lệnh reviewer tự chạy; iOS export chỉ bundle JS, chưa compile/cài native. |

Hash các tệp cuối thay baseline:

```text
mobile/app.json          5E5832C9C6FD7572B1BB4E2472722260A6DE7887A5955E61C7BF0D1F18452746
mobile/package.json      928A3DB5291A56A8F5F5FDCA82221023833E5646B50C074110A10217F35C8577
mobile/package-lock.json EF97C6F5B12C9CDABE7BCE4DC302D3372BDC6A41E39307A0AEA7E4B1D6C23C5D
mobile/tsconfig.json     CDFD25679BADAF085B8DCC173F80CEC835E999981647DEA9A2641AF89FED807E
```

**Quyết định tiếp theo:** PM hoàn tất đường Metro/QR SDK58 và tài liệu bàn giao; Vinh ghi model iPhone/iOS/Expo Go và chạy IP-01–19 trong `FINAL_TECHNICAL_ACCEPTANCE.md`. Camera thật/quyền/loa/rotation/background/persistence/share sheet, live CV, on-device CV và medical claims vẫn chưa có device/owner sign-off. Giữ fallback camera-free và nhãn DRAFT/not assessed; chưa commit/push/publish/deploy. Công bố overlap tác giả ở phần dưới vẫn có hiệu lực: đây không phải self-approval của core lịch sử.

Các phần tiếp theo bảo tồn bằng chứng lượt đầu trước khi dependency ổn định; trạng thái migration/readiness và số test cũ được thay thế bởi phần cập nhật trên.

## Phát hiện và bằng chứng trước

**Chưa xác nhận lỗi P0/P1 trong logic mock đã đọc.** Core có bằng chứng mới 42/42 test đạt, gồm đường bình thường và đường lỗi. Điều này không xác nhận camera/audio/native, SDK58, CV, hay nội dung y khoa. Package/lock đang thay đổi trong lúc review: lúc bắt đầu là SDK54; quan sát 08:16 đã có manifest chuyển tiếp Expo58 với các package Expo57. Không đánh giá trạng thái cài đặt chuyển tiếp như một bản hoàn tất; Terra là người duy nhất sửa/cài dependencies.

| ID | Mức | Phát hiện, tái hiện và ảnh hưởng | Nguồn |
|---|---|---|---|
| A-01 | P2 | Callback native camera không có epoch/guard riêng. Harness trong bộ nhớ lấy `onCameraReady` của lần render enabled, render disabled, rồi gọi callback cũ: vẫn nhận `disabled:ready`. `onMountError` cũ cũng dùng callback mới nhất và thay đổi state. Promise kiểm tra availability/permission có `alive`, nhưng hai callback native không có. Có thể báo readiness sai hoặc can thiệp lần retry mới nếu native giao callback trễ; **chưa chứng minh OS thật giao như vậy**, nên không nâng thành P1. Background vẫn có lý do pause độc lập. Cần test giữ callback cũ → disable/background → foreground/retry → gọi callback cũ; xác nhận bị bỏ qua trước khi mở rộng live provider. | `mobile/src/platform/camera.tsx:12–22`; `mobile/App.tsx:182–191`, `296` |
| A-02 | P2 | Script tự động ghi hành động là `manual`. Tái hiện bằng `createDemoSession('drowning')`, start, setPlaying(true), tick tại 1/2/3/4 giây: timeline `step_completed/check` có `source:'manual'`. Script gọi `controller.action`, API này luôn gắn `manual`; tick gắn `mock`. Không tạo claim AI/y khoa nhưng làm provenance khó phân biệt script với thao tác người dùng. Chỉ sửa khi owner muốn phân biệt hai nguồn trong bằng chứng phiên. | `mobile/src/app/demo.ts:53–55`; `mobile/src/core/mock-controller.ts:50–58` |
| A-03 | P2 | Save thất bại giữ kết quả trong bộ nhớ và cho export, nhưng không tự retry lưu trong cùng lần mở app: session ID đã vào `saved` trước khi Promise save hoàn tất. Repro: làm `saveResult` reject một lần, khôi phục storage, mở lại result/history; effect không lưu lại session đó. Đây là giới hạn đã có đường fallback, không mất kết quả ngay trong phiên đang mở; thoát app trước export sẽ mất bản chưa lưu. Chưa có nút retry-save riêng; không diễn giải History trong bộ nhớ thành lưu bền thành công. | `mobile/App.tsx:85–91`; test `application.native.test.tsx` về failed save → History → export |

Không sửa các điểm này trong review. P2 là backlog/hardening; không phải kết luận về tần suất thực tế trên iPhone.

## Bốn điểm vòng đời coordinator yêu cầu

- **Retry camera:** nút `Thử lại camera` tăng `cameraKey`, remount preview rồi chỉ gọi `getCameraPermission`. Nó không gọi `requestCameraPermission`; khi denied vẫn có `Mở Cài đặt` và demo không camera (`App.tsx:299–301`, `camera.tsx:18`). Đây là phục hồi bằng kiểm tra lại sau Settings, phù hợp API native hiện tại, không phải bằng chứng nút retry sẽ hiện prompt quyền mới. Chưa xác nhận một P1; nên diễn giải đúng trong manual test. Permission screen riêng có request rõ ràng (`App.tsx:194–207`).
- **Callback stale:** A-01 là thiếu guard chứng minh được bằng callback injection; không dùng harness đó để khẳng định lỗi OS đã xảy ra. Guard session ID trong core không thay thế epoch của CameraView vì callback camera lấy `driver.current` mới nhất.
- **Pause playback và thời gian:** `setPlaying(false)` chỉ dừng trace, không thêm domain pause. Harness start → tick 1s → pause playback → tick 6s cho `completedStepIds=[]`, `activeTrainingMs=6000`, không có pause reason. Phù hợp phân tách playback/manual mode (`demo.ts:44–50`, `67`; `App.tsx:277–279`); không phải lỗi đếm background. Label kết quả `Thời gian luyện tập` vì thế là thời gian domain không bị pause, không phải tổng thời gian script chạy. Owner có thể làm rõ label nếu cần; không tự đổi nghĩa.
- **Audio cleanup:** effect cleanup gọi `stopAudio` trước effect mới gọi `speak`; policy tăng generation ngay và serialize stop. Harness giữ stop cũ pending, gọi `speak('old') → stop() → speak('new')`, giải phóng stop: chuỗi đúng `['stop','stop','stop','new']`, không phát old. Không thấy lỗi ordering ở policy đã đọc (`App.tsx:167–178`; `platform/policy.ts:10–22`). Native `audio.ts` hủy Promise cue/speech và remove player/listener; chưa thử interruption/silent mode trên thiết bị. Speaker test resolve cả khi bị hủy theo API, nên dòng báo phát âm không thay thế người dùng xác nhận nghe.

## Trace normal và negative từ nguồn hiện tại

| Hành vi | Trace và bất biến đã đối chiếu |
|---|---|
| Chuỗi mock bình thường | Welcome → request hoặc camera-free → chọn scenario → setup/rotation/resources → ba check manual → delay lock → countdown → driver mới. Drowning trace warning/clear, fatal/clear, đủ năm bước; seizure có một bước và một fatal tự động. Tất cả là synthetic, không đếm hơi thở/compression từ confidence (`App.tsx:118–153`; `app/demo.ts:6–32`). |
| Validation và transition | Config chỉ cho schema1/draft, synthetic_event/all_steps/not_assessed; từ chối field/operator lạ, ID trùng, prompt thiếu. Event buộc nguồn mock/manual, session/event/progress identity, elapsed hữu hạn không giảm; từ chối dữ liệu lạ/stale, không tiến nhiều bước một batch (`core/config.ts:19–81`; `core/session.ts:18–33`, `56–122`). |
| Fatal và nhiều pause | Fatal được phát hiện trước progression toàn batch, kể cả clear cùng batch; không đổi bước khi paused. Fatal clear xóa đúng `fatal:<id>`, tracking/background/camera/provider còn nguyên. Resume cùng batch đang paused không tiến bước. `fatalEverOccurred` và timeline giữ trong result; warning không pause (`core/session.ts:71–119`). |
| Không score/pass claim | Result luôn `assessment:'not_assessed', score:null, pass:null` cả clean và fatal, có completion riêng; UI ghi chưa đánh giá/chưa đo. Không dùng completion như chứng nhận. Config version và schema được lưu (`core/session.ts:40–53`; `ui/TrainingScreens.tsx:68–82`). |
| Background/countdown | AppState pause domain trước teardown, suspend calibration/countdown về unchecked và tăng generation; timer cleanup và generation bảo vệ callback cũ. Foreground training cần bấm resume background riêng; camera remount/ready không xóa background (`App.tsx:93–105`, `125–165`, `280`; `app/flow.ts:61–69`). |
| Camera ownership | Một CameraPreview root giữ cùng identity trong vùng resources/calibration/countdown/training/interrupted, enabled false khi ra vùng/background/camera-free; không record/microphone/CV. Camera availability/permission Promise có alive guard. Failure ở calibration/countdown suspend về check; training giữ bước bằng camera pause. A-01 vẫn là khoảng trống callback native. |
| Stop/continue/retry | Dừng phiên thêm provider pause và mở interrupted; continue chỉ gỡ provider, không gỡ fatal/tracking/background/camera. Finish finalize idempotent; late semantic events không đổi result. Retry bỏ driver/session cũ, clear checks, lần countdown sau tạo session ID mới. Timer training giữ captured driver và session ID (`App.tsx:155–165`, `219–257`, `264–273`; `core/mock-controller.ts:40–65`). Continue chuyển về manual playback, muốn trace tự động phải bấm chạy lại. |
| History/save/export | Result được thêm vào memory trước save; load fail không khóa phiên mới; merge giữ session mới. Store serialize thao tác, validate schema, dedup session ID, reject corrupt JSON/unknown fields/score. History chọn đúng result; export chỉ khi người dùng bấm, shared chỉ là mở sheet. File write là overwrite, chưa crash-atomic; cache export có thể còn đến OS cleanup (`App.tsx:74–91`, `261–266`; `platform/policy.ts:25–45`; `platform/results.ts:5–10`). A-03 và native/web limitations vẫn còn. |

## Kiểm thử đã thực hiện trong phiên này

| Lệnh | Kết quả thực tế / giới hạn |
|---|---|
| `npm.cmd run test:core` trong `mobile/` | **PASS 42/42**, 0 fail, Node v24.18.0. Gồm core, flow/demo, QA acceptance và platform policy; chạy trước khi xác nhận manifest đang được Terra chuyển tiếp. Không phụ thuộc mock native runtime. |
| PowerShell here-string pipe `node --input-type=module` (harness chỉ trong bộ nhớ) | **PASS** ba assert: playback pause không tiến bước nhưng activeTrainingMs tiếp tục; audio cleanup chỉ phát new; callback CameraView cũ vẫn phát ready sau disabled render. Camera harness transpile TSX bằng TypeScript sẵn có và stub hooks, **không phải mount React Native hoặc thử OS**. |
| PowerShell here-string pipe `node --input-type=module` (provenance) | **PASS tái hiện A-02**: `step_completed`, `stepId:'check'`, `source:'manual'`, elapsed4000 sau trace tự động. |
| Lần đầu harness audio | **FAIL do harness**, `release is not a function`: chưa chờ Promise stop được khởi chạy. Đã thêm một vòng event loop (`await new Promise(setImmediate)`), chạy lại toàn bộ ba assert đạt; không sửa source. |
| Typecheck / Jest native / export / Expo doctor | **KHÔNG CHẠY trong review này** vì dependency writer đang migration, manifest/lock thay đổi quan sát được lúc08:16. Không dùng kết quả lịch sử trong ACCEPTANCE hay report khác như kết quả tự chạy. Cần lượt ổn định sau Terra release ownership. |

Đã đọc AGENTS, README, root ARCHITECTURE, contracts/decisions/state-machine/test-plan/backlog/workflow, mobile README/ARCHITECTURE/ACCEPTANCE và CORE/NATIVE/PREP/TRAINING APIs, HAN_INTEGRATION, source core/app/platform/UI và các test liên quan. Git status ban đầu có nhiều thư mục untracked và `.gitignore` modified; không checkout/reset/commit, không chỉnh Han/web/Figma, không cài dependency.

## Tính độc lập, dấu vết nguồn và phạm vi ghi

Phiên này chỉ đọc source/tests và ghi duy nhất `docs/mobile/FINAL_ARCHITECTURE_REVIEW.md`. Không viết implementation hoặc test. Tuy nhiên tài liệu `docs/mobile/ARCHITECTURE.md` gán core trước đây cho vai **Sol #2**, trùng tên vai hiện tại: đây là overlap lịch sử phải công bố. Phiên chat này không có thao tác tác giả code lịch sử để tự xác minh/nhận công, nên không tự phê duyệt implementation core trước đó hay dùng review này thay một reviewer khác cho phần có overlap.

SHA256 lúc lấy snapshot sau test (source trước sửa chữa tiếp theo; package không đóng băng):

```text
mobile/App.tsx                         C7C5A24EF958ED386BA300046B6E890F8C339C880322C8324E20C8B094D3FAD8
mobile/src/app/flow.ts                 5D0B1A016917A0618061A53653974D95C80901227FCB128AD8E62FE4006DD535
mobile/src/app/demo.ts                 93165E74F7EAFE7E351099E981E110997A9D6242CF81F0E290FD522F39DFCF93
mobile/src/core/session.ts             0F5D0AE52ED65A69A32C89358EE6EAAC4A9AD007315CF55F4A7CD57211D1483A
mobile/src/core/config.ts              4B9EB66CBEAF18AA46AECE5414E8D24222B9B7962BFA8F70DDCFBEB0683B7F49
mobile/src/core/mock-controller.ts     CAFCCA3F966F49E9068C12BEE2EE6B8A21F1D917556AF71170A06C518D50212C
mobile/src/platform/camera.tsx         D8D4CF0196C43C4A92BC609096962F687FEF43B169931CC8C3F8253C528EA2A3
mobile/src/platform/audio.ts           F01067369D030C35758B1BE4852370B4EA1E9E0EC9E9A4145591A2453C0DBED0
mobile/src/platform/policy.ts          3DCDADED9E88991D66CBC0F44E265D81BE986885B0B8AC660FEB0011EB541405
mobile/src/platform/resources.ts       21ECA88A712C1BDE93422BB682617F1DE1C95D7D5A39B99EE8DB450B7484C940
mobile/src/platform/results.ts         6F2210740587B39DEA5135306531F720859672246871B1A42CC16BA6E4058404
```

## Readiness và manual test của lượt đầu (lịch sử trước migration ổn định)

Readiness hiện tại: **có bằng chứng logic mock; chưa final acceptance SDK58/iPhone**. Chưa xác nhận native build, cài/mở Expo Go, quyền/preview/release/reacquire camera, loa/silent-mode/audio interruption, rotation/safe-area/wake lock, background, filesystem persistence hoặc share sheet trên máy thật. Không có live CV hoặc xác nhận xử lý camera on-device. Medical/signals contract vẫn thuộc Han + Vinh + medical reviewer; không quyết định threshold, severity, procedure hay pass rule mới.

Manual owner: (1) camera-free drowning → quan sát fatal giữ bước → clear trong khi tracking còn pause → resume tracking → hoàn thành → History → chọn đúng phiên → Export; (2) stop → continue còn giữ các pause khác, rồi finish/retry tạo phiên mới; (3) camera mode: deny → Settings grant → retry, background ở calibration/countdown/training, foreground yêu cầu check/resume lại; (4) pause playback 5s, đối chiếu ý nghĩa thời gian; (5) thử co giật một trace; xác nhận training-only/115 và mọi kết quả chưa đánh giá. Ghi rõ thiết bị/iOS/Expo Go/SDK và hành vi thật đã quan sát, không suy rộng từ screenshot web.

Quyết định con người tiếp theo: PM nhận ownership release từ Terra và yêu cầu re-review nguồn/bằng chứng sau migration; owner chọn ưu tiên P2 và chạy gate iPhone. Một reviewer khác cần đánh giá phần core nếu yêu cầu độc lập tuyệt đối theo tác giả lịch sử. Không có phép phát hành/medical sign-off từ tài liệu này.
