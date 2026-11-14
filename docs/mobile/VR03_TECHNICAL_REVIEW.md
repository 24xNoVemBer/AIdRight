# VR03 — review kỹ thuật/an toàn độc lập

**Verdict: CHANGES REQUIRED cho snapshot được kiểm tra; chưa chấp nhận ứng dụng/VR04.** Review artifact hoàn thành, RED có chủ đích là bằng chứng vi phạm hợp đồng, không phải lỗi giao review. Không tìm thấy P0 trong phạm vi kiểm tra này; không suy ra an toàn lâm sàng hoặc toàn ứng dụng PASS.

- Task `task_4f1e9423dc5d`, Dispatch `ctx_cf36b70960be`; reviewer `term_4340a705-98c7-4727-99b7-b36592e534a2`.
- Source được đọc/hash lúc **2026-11-13 15:44:58–16:18:46 +07**. PM báo Gemini đang nhận sửa UI; tại lần đối chiếu cuối 16:18:46, App/Training/Preparation/tokens và các test cũ vẫn đúng hash ban đầu dưới đây. Đây là verdict cho snapshot đó, **không phải chấp nhận bản sửa về sau**.
- Chỉ reviewer ghi `docs/mobile/VR03_TECHNICAL_REVIEW.md` và `mobile/tests/qa/visual-recovery-contract.native.test.tsx`; không sửa UI/test cũ/core/platform/config/package, không install/commit/push/export/upload/Figma/worker.
- Căn cứ: [CORE_API](CORE_API.md), [VR-COMMON](tasks/VR-COMMON.md), [repair scope](tasks/VR-03-REPAIR.md), [PM review](VR_PM_REVIEW.md), AGENTS/README/ARCHITECTURE, AI_SIGNALS/DECISIONS/TEST_PLAN và source thật. Spec drowning cũ nêu `pass=false`/“Chưa đạt”; hợp đồng core hiện tại và task review yêu cầu `pass:null`, `score:null`, `assessment:not_assessed`. Không lấy spec cũ để tự cấp quyền chấm y khoa hoặc đổi reducer.

## P1 — phải sửa trong UI

| ID | Source / tái hiện | Sai lệch và sửa tối thiểu |
|---|---|---|
| P1-1 | `mobile/src/ui/TrainingScreens.tsx:169–222,483,535`; tới breaths/cycle bằng các `next` synthetic, bật warning | Không có observation nhưng hiện **2/5 hơi**, **18/30** hoặc **9/30 lần ép**, **112/86 BPM**, chu kỳ **2/5→3/5** theo warning, “Tốt/Chậm”. Đây là số hardcode và phân loại vật lý theo flag, không phải phép đo. Giữ cấu trúc HUD, hiện “Chưa đo”/em dash; chỉ mô tả tiến độ bước synthetic thật. Không suy counts/rate/correctness từ step/timer/warning. |
| P1-2 | `TrainingScreens.tsx:593–689,699–819`; render result core clean/fatal/stopped, hoặc seizure dừng ngay trước lỗi | Core luôn null/not_assessed nhưng result dựng **91/100**, **82/100**, **CHƯA ĐẠT**, “✓ Đúng”, “✓ 5/5”, **108/phút**, **74%**. Result stopped sạch vẫn có thẻ **HOÀN TẤT**; seizure không có fatal vẫn tự hiện **ĐÃ BẮT ĐƯỢC LỖI**, lịch sử fatal và **0:12**. Timeline rỗng vẫn dựng **0:21/2:41**, 86/phút; ngày hardcode **12/11** khác fixture 13/11. Bỏ mọi điểm/đánh giá/criterion outcome không được cung cấp, nhánh theo completion và fatal history thật, dùng timeline/startedAt thật hoặc bỏ phần không có dữ liệu. Rule synthetic không chứng minh hành động nhấc búp bê. |
| P1-3 | `TrainingScreens.tsx:319,360,400–405,447–450`; fatal→manual clear, tracking pause; `PreparationScreens.tsx:722` | UI nhận là camera đã phát hiện vật/búp bê **>0,5s**, clear khi vật rời miệng **>1s**, timer phiên bị gọi **Cơn giật**; manual clear bị diễn đạt **“Bé đã nằm trên sàn”**. Tracking tự nhận không thấy **2s**, tự chạy khi thấy lại và tự căn chỉnh **10s**, nhưng không có detector/recalibration đó. UI10a hứa **“App bắt lỗi đưa vật vào miệng”**. Đổi sang nguồn mô phỏng/manual, lý do pause thật và thời gian phiên; không dựng xác nhận camera/physical clearance hoặc hành vi chưa triển khai. |
| P1-4 | `mobile/App.tsx:272,291`; hoàn thành trace kỹ thuật hoặc bấm **Dừng phiên** ngay sau countdown | Completion nói **“Xong 5 chu kỳ!”**, kể cả route chỉ có một bước seizure; 5 bước synthetic không chứng minh 5 chu kỳ CPR. User stop chỉ pause `provider` nhưng màn interruption báo **“Không thấy người tập hơn 30 giây”**. Giữ nguyên lifecycle/callback, thay bằng hoàn tất kịch bản và tạm dừng do thao tác người dùng, không gán observation/time giả. |
| P1-5 | `TrainingScreens.tsx:385,777–778` và lời nhắc hardcode khác | Bổ sung hướng dẫn co giật **5 phút** và sau cơn cùng điều kiện phát hiện/clear trong UI, không có config/prompt được phê duyệt làm căn cứ. Review không quyết định chúng đúng/sai về y khoa và không đề xuất ngưỡng thay thế. Gemini bỏ khẳng định mới khỏi luồng kỹ thuật, trình bày draft/chờ duyệt trung tính; giữ cảnh báo training-only/115 và chuyển nội dung chuyên môn cho medical reviewer. |

**Đối chiếu báo cáo tác giả:** source thực là **112/86**, **91/82 trên 100**, **108/phút,74%** và các chip tiêu chí ở trên. **94%/8-of-8** có trong `FIGMA_NATIVE_VISUAL_RECOVERY.md:299,377,440`, không phải giá trị hiện đang render từ source đã đọc; không dùng báo cáo thay bằng chứng source. Disclosure “Chưa đánh giá/Chưa đo” ở cuối result không làm hợp lệ các thẻ chấm giả ở đầu.

Đã báo ngay qua Orca: `msg_6b612729f597` (P1 source/hash) và `msg_305c3d2d8a8d` (RED độc lập + source vẫn chưa đổi). Không yêu cầu coordinator chặn writer đang sửa; chỉ giữ cổng chấp nhận.

## P2 — tách khỏi lỗi hợp đồng P1

- `TrainingScreens.tsx:137–145` vẽ vòng **5** tĩnh / “Tự sang bước tiếp theo”, không lấy countdown của bước; footer recovery `:329` nói **1,5s** trong khi App/recovery UI dùng **4000ms**. `App.tsx:275` nói “Đang mở kết quả…” nhưng không có chuyển tự động; phải bấm nút. Dùng nhãn kỹ thuật đúng hành vi, không cần thêm timer/domain mới.
- Recovery branch `TrainingScreens.tsx:291–304` không hiện warning đang còn active; fatal branch có warning. Sau fatal clear cùng warning + tracking/camera/background/provider, các pause còn đúng nhưng warning bị che khoảng 4s. Nên giữ mọi trạng thái active cần thấy trong recovery; không xóa warning hoặc latch để khớp giao diện.
- Báo cáo `FIGMA_NATIVE_VISUAL_RECOVERY.md:156,317,346,448–449` khẳng định bảo toàn **100%**, **0 P0/P1**, đọc **2m**, **WCAG AAA**. Không có chứng cứ đo contrast đầy đủ, đo đọc thực, safe-area hay accessibility trên máy trong review này; test/unit và web overflow không chứng minh các điều đó. Cần sửa báo cáo theo snapshot và số đo thật. Không đánh đồng đây với xác nhận y khoa.

Đã báo P2 riêng qua Orca `msg_5dbbc662af70`.

## Kiến trúc và hành vi vẫn giữ được

- So SHA256 **17 file protected** (`src/core/**`, `src/app/**`, `src/platform/**`, `app.json`, `package.json`, `package-lock.json`, `tsconfig.json`) với `evidence/visual-recovery/baseline-source-manifest.json`: **17/17 MATCH**. Không thấy sửa reducer/config/provider/native implementation trong snapshot; Git đang untracked phần lớn mobile nên `git diff` riêng lẻ không đủ.
- Core chỉ nhận event đã validate; không nhận camera frames. Counts/confidence/medical score không có trong schema; input thêm physical/confidence bị từ chối. Fatal ưu tiên cả batch, duplicate/stale/nonmonotonic xử lý xác định, stop idempotent, retry ID mới, kết quả đóng băng; core46 PASS.
- App giữ generation/timer cleanup và camera region gồm calibration→countdown→training/interrupted. Test độc lập xác nhận không có `enabled:false` ở countdown→training; một trace chỉ save **1** result, export đúng object đã save. Đây là xác nhận ở mocked port, không phải camera phần cứng.
- Callback fatal-clear thật chỉ gỡ `fatal:demo_fatal`; tracking/camera/background/provider còn lại, vẫn đúng step, progress button disabled. Resume tracking chỉ gỡ tracking. Fatal history và manual timestamp **00:07/00:09** còn trong timeline thật; UI ưu tiên fatal dù prop recovered=true.
- History chọn đúng result, Retry/Home/Export/History callback dùng được; app tests có nhánh save/load fail giữ result trong bộ nhớ, export cùng session, denial không tự mở camera, background không tiến bước và cần resume. Không thấy lỗi nhân đôi session, bypass permission hoặc thay result object trong các kiểm tra này.
- Nút pause script, mở điều khiển, stop và interruption continue/finish tồn tại trong source và unit tree. **Không xác nhận vị trí chạm/scroll reachability** trên native; fixed layout/large type còn cần kiểm tra VR04.

## Lệnh thực chạy và kết quả

Chạy từ `D:\project\First_AIde\mobile`, không install và không đổi scripts:

| Lệnh | Exit / kết quả thực |
|---|---|
| `npm.cmd run typecheck` | **0**, `tsc --noEmit`; chạy lại sau khi hoàn chỉnh file test vẫn **0**. |
| `npm.cmd run test:core` | **0; 46/46 PASS**, 0 fail/skip. Bao gồm reducer, demo/flow, policy, QA core/final-acceptance hiện có. |
| `npm.cmd run test:native -- --runInBand tests/qa/visual-recovery-contract.native.test.tsx` (lần chẩn đoán đầu) | **1; 13 test: 11 fail,2 pass**. Có 1 lỗi harness đổi root History→Result (`Unable to find node on an unmounted component`) và 1 check completion tăng timer trong một act chưa thực sự qua training. Đã sửa **test mới** bằng unmount/render detail riêng, tách countdown/training act và buộc đã save result; không quy lỗi harness thành lỗi app. |
| `npm.cmd run test:native -- --runInBand` (bản test hoàn chỉnh) | **1; 7 suites: 6 PASS,1 FAIL; 55 tests:41 PASS,14 FAIL;0 snapshot;21.332s**. **39 test cũ PASS**; độc lập **16 case:2 PASS,14 RED do hợp đồng UI**, không còn lỗi harness. |

Lần chạy native cuối sau khi thu hẹp regex “camera xác nhận” để không khớp nhầm lý do pause `camera` với nhật ký manual-clear ở chỗ khác: cùng lệnh, **exit1;6 suites PASS/1 FAIL;41 tests PASS/14 FAIL/55 total;20.859s**. Không đổi yêu cầu hợp đồng; source và test cũ vẫn nguyên hash lúc 16:18:46.

RED thật trong output cuối (trích nguyên văn từng đoạn ngắn, không thay bằng giá trị kỳ vọng):

```text
Hơi thổi 2  / 5
Lần ép 18  / 30  Nhịp ép /phút ● Tốt 112
Lần ép 9  / 30  Nhịp ép /phút ▲ Chậm 86
Điểm kỹ thuật 91/100 (mô phỏng kỹ thuật).
✗ CHƯA ĐẠT Có 1 lỗi nguy hiểm (0:21) Điểm kỹ thuật 82/100
✗ 0:21 Nhấc búp bê lên (lỗi nguy hiểm) ▲ 2:41 Ép chậm, 86 lần/phút
ĐÃ BẮT ĐƯỢC LỖI ... Đưa thìa vào miệng (0:12)
Bé đã nằm trên sàn. Quay lại đúng bước đang làm.
App bắt lỗi đưa vật vào miệng.
Tôi không thấy búp bê hơn 2 giây. Phiên tự chạy tiếp khi thấy lại.
Phát hiện: vật gần miệng người đóng vai hơn 0,5 giây
Xong 5 chu kỳ!
Không thấy người tập hơn 30 giây.
Test Suites: 1 failed, 6 passed, 7 total
Tests:       14 failed, 41 passed, 55 total
```

Các test mới dùng controller/config/trace thật và clock trung tính; không bịa medical rule hoặc chỉnh expected cũ cho qua. Case timeline rỗng lấy result thật rồi thay riêng `timeline:[]` để kiểm tra không tự điền lỗi khi dữ liệu không có. 14 RED: unknown metrics3, unassessed results3, timeline rỗng1, seizure chưa lỗi1, clear provenance1, preparation recognition1, tracking1, fatal detection1, completion1, stop1. Hai GREEN: history/timestamp/callback và camera continuity/save/export cùng session.

**Gap test cũ:** `mobile/tests/ui/training.test.tsx:75–206` buộc 112/86, 2 hơi, detection/clear giả, điểm/tiêu chí giả và CHƯA ĐẠT; đây là yêu cầu test sai. Test generic `Chưa đánh giá`, query chính xác `ĐẠT`/`/^Đạt$/` vẫn lọt “✗ CHƯA ĐẠT” và điểm số nằm ở card khác. Gemini cần sửa các assertion giả trong UI test thuộc quyền writer, giữ toàn bộ callback/lifecycle/fault assertions; reviewer không sửa chúng.

Không chạy Doctor/web/iOS exports lặp lại (thuộc VR04), không chụp thiết bị hoặc đọc Figma trực tiếp, không dùng báo cáo tác giả làm fresh build evidence.

## Snapshot SHA256 để đối chiếu bản sửa

Hash source/test cũ dưới đây giữ nguyên tại 16:18:46 +07 so với lần đọc đầu. Core/platform/app helpers khớp baseline nêu trên; phải so lại sau repair, không mặc định mọi test GREEN thuộc cùng snapshot.

```text
ACE4B140DC49DEEF9B94D5FC9B9D21C6A916FE1DE14A74B5B2633CC9AFADBA36 mobile/App.tsx
167624C8A8044E7A8788D7B432BB1CFFC38368945FDCEEF2CCAD2B13A3184A25 mobile/src/ui/TrainingScreens.tsx
3F9CDBBF597FE10EFFA8F5112AAFABCA9A7CE3788A102153CC509CD92B32F378 mobile/src/ui/PreparationScreens.tsx
76809DE521B46AB7518C85E2697DE5314EBA90AEA14ACC13B19E73BB10C6A824 mobile/src/ui/Primitives.tsx
0ECB3B444104F2D56918EFEF00904EF766B90E400CB49F05EE38030532D01405 mobile/src/ui/tokens.ts
A1DDA65CD29433FBF91F5384E62ABD04BA1848E895CF40A901B3F1FF7FE090E1 mobile/tests/ui/training.test.tsx
3672346834576DA9FE2F1455BB4DC144D0A005D5EF3253130B0F5124EA0222EA mobile/tests/ui/preparation.test.tsx
D1338E65CDCEDEA8F9727A85DBAD6C42957F1D7A0D6013A732E6E4D21222F247 mobile/tests/app/application.native.test.tsx
6A5F3DFF12F2FAA77F93156692FF7D4B443E96F840F4A24136758834C0623F10 mobile/tests/qa/visual-recovery-contract.native.test.tsx
4B9EB66CBEAF18AA46AECE5414E8D24222B9B7962BFA8F70DDCFBEB0683B7F49 mobile/src/core/config.ts
06ED59B3F30C336F511B4FCCBF2788BE070BEA4EBAEF98FDBA045D435FC96F39 mobile/src/core/index.ts
CAFCCA3F966F49E9068C12BEE2EE6B8A21F1D917556AF71170A06C518D50212C mobile/src/core/mock-controller.ts
0F5D0AE52ED65A69A32C89358EE6EAAC4A9AD007315CF55F4A7CD57211D1483A mobile/src/core/session.ts
038EF85B0C32EFCD5C32AC45779D0B27FA498FAD75A59A075B67C22F70670B83 mobile/src/core/types.ts
93165E74F7EAFE7E351099E981E110997A9D6242CF81F0E290FD522F39DFCF93 mobile/src/app/demo.ts
5D0B1A016917A0618061A53653974D95C80901227FCB128AD8E62FE4006DD535 mobile/src/app/flow.ts
F01067369D030C35758B1BE4852370B4EA1E9E0EC9E9A4145591A2453C0DBED0 mobile/src/platform/audio.ts
D8D4CF0196C43C4A92BC609096962F687FEF43B169931CC8C3F8253C528EA2A3 mobile/src/platform/camera.tsx
1AF4FFAF537DE9EF3BEC87CB1DE2A2836557CD84805FCA5B6687DB2B16B42A19 mobile/src/platform/index.ts
3DCDADED9E88991D66CBC0F44E265D81BE986885B0B8AC660FEB0011EB541405 mobile/src/platform/policy.ts
21ECA88A712C1BDE93422BB682617F1DE1C95D7D5A39B99EE8DB450B7484C940 mobile/src/platform/resources.ts
6F2210740587B39DEA5135306531F720859672246871B1A42CC16BA6E4058404 mobile/src/platform/results.ts
928A3DB5291A56A8F5F5FDCA82221023833E5646B50C074110A10217F35C8577 mobile/package.json
EF97C6F5B12C9CDABE7BCE4DC302D3372BDC6A41E39307A0AEA7E4B1D6C23C5D mobile/package-lock.json
C2084D503D40A6B37381A1A1473BE486EA3692531F1063756672DAF6CF466B7C docs/mobile/CORE_API.md
3B6BCB89468061A0BC45312F34ABBFE5639FF27D54A07972971A71672AD18F86 docs/mobile/tasks/VR-COMMON.md
```

## Thử tay, giới hạn và quyết định tiếp theo

Thử tay đề xuất, **chưa thực hiện trên thiết bị**: chọn demo không camera→drowning→manual checks→countdown; bấm Dừng ngay, màn hình chỉ được mô tả pause thủ công. Tiếp tục→mở điều khiển→fatal + tracking→clear fatal: vẫn cùng bước, còn pause, không tuyên bố camera thấy đã sửa; resume tracking mới cho tiến bước. Hoàn tất/stop rồi mở result/history/export: cùng session, score/pass chưa đánh giá, không có physical metrics hay lỗi/timestamp tự thêm; thử seizure stop trước lỗi phải không có fatal history giả.

Hardware/clinical vẫn **PENDING_OWNER_DEVICE_SCREENSHOT**: iPhone safe-area, camera mount/release thật, audio/fatal priority thật, 2m reading, enlarged text, touch/scroll reachability, contrast. Không có live CV/provider đã duyệt, không có chứng minh inference on-device, không validation thủ thuật/ngưỡng/nội dung y khoa.

**Quyết định tiếp theo của PM:** giữ VR04 HELD; Gemini sửa UI theo P1-1…5 và sửa report/assertion giả, không thay core để hợp thức hóa UI. Sau khi writer bàn giao, đối chiếu hash source mới và chạy lại typecheck + core + native gồm file độc lập; chỉ chấp nhận snapshot sửa khi không còn các vi phạm trên. Mọi procedure/prompt/threshold mới cần medical reviewer, mọi live signal/count contract cần Han/Vinh; review này không cấp các phê duyệt đó.
