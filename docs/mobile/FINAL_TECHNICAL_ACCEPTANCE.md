> Historical pre-Visual-Recovery acceptance snapshot. Current14/11/2026 status/counts/issues/owner UAT are in [UX_UI_FINAL_ACCEPTANCE.md](UX_UI_FINAL_ACCEPTANCE.md) and [VR08_IPHONE_UAT_HANDOFF.md](VR08_IPHONE_UAT_HANDOFF.md). This body is preserved as historical evidence, not current physical-device acceptance.
# First AIde — Nghiệm thu kỹ thuật cuối và bàn giao iPhone

Ngày kiểm tra: 13/11/2026, múi giờ Asia/Saigon. Vòng QA này đối chiếu mã thực, nâng SDK, chạy kiểm thử và review độc lập; bằng chứng trước nâng SDK được giữ làm lịch sử.

## A. Kết luận sẵn sàng

**READY FOR IPHONE UAT** — sẵn sàng cho Vinh nghiệm thu prototype mock trên iPhone. Không tái hiện P0/P1 còn mở trong phạm vi phần mềm đã kiểm tra. Đây là verdict bàn giao UAT, chưa phải iPhone PASS, native-build PASS hoặc cho phép release.

Phạm vi **MÔ PHỎNG · DRAFT**, chỉ luyện tập; cấp cứu thật gọi **115**. Chưa có CV trực tiếp, điểm kỹ năng hay medical pass. **74/74 automated tests PASS**, typecheck PASS, Expo Doctor20/20 PASS, web/iOS export PASS, web smoke11ảnh/14checks PASS. Physical iPhone **CHƯA TEST**; Han/medical review **PENDING**.

## B. SDK và Expo Go

Baseline thực đọc: Expo54.0.38, React19.1.0, RN0.81.5. Owner báo Expo Go58; Metro cũ cũng báo mismatch. Đã nâng theo chặng54→55→57.0.33→58 (bỏ56 theo khuyến cáo Hermes trong Expo upgrade skill), dùng Expo install/fix căn chỉnh React/RN/native packages. Không nâng RN độc lập, không force/legacy-peer-deps hoặc dựng lại ứng dụng.

Hiện cài **Expo58.0.25 / React19.3.0 / RN0.88.1**, renderer19.3.0, jest-expo58.0.14; versions đầy đủ và lỗi/cách phục hồi trong [SDK58_MIGRATION.md](SDK58_MIGRATION.md). Test tools chuyển Jest30/TypeScript6 và thêm khai báo types tương thích. Expo tự thêm config plugins sharing/status-bar; camera/audio vẫn không xin microphone. Không có ios/android project sinh ra, không EAS/TestFlight/tài khoản/phí.

Metro mới trong terminal **Expo SDK58 iPhone UAT**: `exp://192.168.2.10:8081`. `/status` HTTP200, `packager-status:running`; manifest iOS HTTP200, `sdkVersion:58.0.0`, `runtimeVersion:exposdk:58.0.0`; launch asset iOS tải được4,220,590bytes. [Bằng chứng Metro](evidence/final-qa/metro-launch.json). Hai đầu khớp major58 theo owner báo; launch trên iPhone vật lý còn phải quan sát, không suy ra từ HTTP200. IP có thể đổi theo mạng.

Nguồn chính thức được đọc trong vòng này: [upgrade walkthrough](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/), [SDK58 release](https://expo.dev/changelog/sdk-58), [Expo upgrade skill](https://github.com/expo/skills/blob/main/plugins/expo/skills/expo-upgrade/SKILL.md). Trang [version mismatch](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/) vẫn có thông tin App Store SDK54 trái với walkthrough/release hiện tại; không dùng câu đó để phủ định SDK58 thực tế owner báo. Không tự hạ Expo Go hay dùng dịch vụ trả phí.

## C. Ma trận nghiệm thu tính năng

PASS dưới đây chỉ áp dụng bằng chứng source/mock test hoặc web render được chỉ rõ. **Không mục nào đã được xác nhận PASS trên iPhone thật.**

| # | Năng lực | Nghiệm thu phần mềm/bằng chứng | iPhone / giới hạn |
|---|---|---|---|
| 1 | Onboarding/navigation | PASS: flow tests, prep UI và App integration; warning training-only/115 | UX owner CHƯA TEST |
| 2 | Camera permission/denial/retry | PASS mock: request chủ động, deny/failure/unavailable, camera-free; retry preview kiểm quyền lại, có Settings fallback | Prompt OS/settings CHƯA TEST; sau denial phải bật Camera trong Settings nếu OS không hỏi lại |
| 3 | Preview lifecycle | PASS mock: một root preview qua calibration/countdown/training; disable khi nền/ra vùng/camera-free | Preview/release/reacquire camera thật CHƯA TEST; stale native callback P2 |
| 4 | Portrait/landscape | PASS policy serialize và error recovery; responsive web3 kích thước | Rotation lock/notch/home indicator CHƯA TEST; iOS27 resizing có thể hạn chế lock |
| 5 | Audio/tiếng Việt | PASS adapter/policy: WAV local, TTS vi-VN, fatal preemption, cleanup/error feedback | Nghe thật/voice/silent/Bluetooth/interruption CHƯA TEST; speaker feedback cần owner xác nhận |
| 6 | Mock calibration | PASS:3 mục manual, đủ mới lock/countdown; uncheck và callback generation cũ không mở training | Không phải AI calibration; camera alignment owner CHƯA TEST |
| 7 | Full training | PASS: drowning5 bước ~32s; seizure demo1 lỗi ~11s; trace hoàn tất, configversion lưu | Synthetic/manual, không kiểm chứng thao tác y khoa |
| 8 | Warning/fatal | PASS: warning không pause; fatal preempts progress cả batch, clear mới gỡ latch; timeline giữ | Visibility/audio lỗi trên iPhone CHƯA TEST |
| 9 | Pause/resume đúng bước | PASS: snapshot trước/sau fatal clear; pause reasons độc lập; background cần resume rõ ràng | Background/camera OS CHƯA TEST; pause playback chỉ dừng trace, thời gian domain vẫn chạy |
| 10 | Complete/stop/retry | PASS: completed tách stopped; finalize idempotent, retry identity mới/checklist reset, stale events bị từ chối | Walkthrough owner CHƯA TEST |
| 11 | Results/history/storage failure | PASS: score/pass null, fatal history giữ; save/load failure vẫn xem/export kết quả RAM; validation/dedup/serialize | Native filesystem/share sheet CHƯA TEST. Save failure không tự retry; web FileSystem không hỗ trợ |
| 12 | Classroom/future placeholders | PASS source/UI: disabled Sắp có; không thêm dashboard/backend/login hoặc module thật | Owner UX CHƯA TEST |
| 13 | Mock/live labeling | PASS source/tests/render: MÔ PHỎNG/DRAFT/Chưa AI/Không camera; Chưa đo/Chưa đánh giá | Không có live provider hoặc camera-derived score |
| 14 | OS chrome/status bar | PASS source+web: không clock/battery/sóng giả; native StatusBar quản lý style/hidden | Status bar/safe area thật CHƯA TEST; không khẳng định pixel match |

Đối chiếu chi tiết: [requirements QA](FINAL_REQUIREMENTS_QA.md), [architecture re-review](FINAL_ARCHITECTURE_REVIEW.md), [visual review](FINAL_VISUAL_REVIEW.md), [acceptance variants](ACCEPTANCE.md).

## D. Bằng chứng tự động

Baseline PM chạy lại trước sửa: typecheck PASS, core42 PASS, native28 PASS. **Sau migration** trên source ổn định:

| Lệnh (tại mobile/, trừ khi ghi khác) | Kết quả thực tế | Bằng chứng/giới hạn |
|---|---|---|
| `npm.cmd run typecheck` | PASS, exit0 | [typecheck.log](evidence/final-qa/typecheck.log) |
| `npm.cmd run test:core` | **46/46 PASS**,0 fail, exit0 | [core-tests.log](evidence/final-qa/core-tests.log);4 QA tests mới |
| `npm.cmd run test:native -- --runInBand` | **28/28 PASS,6 suites**, exit0 | [native-tests.log](evidence/final-qa/native-tests.log); native APIs mock. PowerShell bọc stderr bằng NativeCommandError nhưng Jest summary/exit0 là PASS |
| `npx.cmd expo install --check` | PASS, dependencies up to date | PM và Terra kiểm độc lập sau ổn định |
| `npx.cmd expo-doctor@latest` | **20/20 PASS**, exit0 | PM chạy lại độc lập, không dùng Doctor18/18 của scaffold54 |
| `npx.cmd expo export --platform web --output-dir dist/web --max-workers 2` | PASS,302 modules, exit0 | Bundle mới được server19006 phục vụ cho smoke |
| `npx.cmd expo export -p ios --clear --output-dir .expo-sdk58-export` | PASS,671 modules | Terra thực chạy; [migration evidence](SDK58_MIGRATION.md). Artifact tạm đã dọn; không phải native compilation |
| HTTP iOS manifest + launch asset từ Metro mới | PASS; SDK58; bundle4,220,590bytes | PM gọi đúng launchAsset URL; chưa mở trên điện thoại |
| `node tools/mobile/visual-smoke.mjs f08f1faa-0a27-4770-a803-23f53848c777 docs/mobile/evidence/final-qa` (root) | **PASS11 ảnh/14 checks**, exit0 | [visual-smoke.json](evidence/final-qa/visual-smoke.json);3 viewport320×740/390×844/844×390 |
| `npm.cmd audit --omit=dev --json` | **exit1**:3 moderate,0 high/critical | [audit JSON](evidence/final-qa/npm-audit-production.json); không gọi đây là clean audit |
| `git diff --check` (root) + đối chiếu SHA256 | PASS;19 reference không đổi,32/36 baseline mobile không đổi,4 config/package đổi,0 missing | [preservation-check.json](evidence/final-qa/preservation-check.json); chưa stage/commit/push |

Lỗi trong lúc dependency đang chuyển tiếp55/57 (missing modules/preset), renderer19.2/React19.3 mismatch và một Jest timeout khi chạy đồng thời được ghi lịch sử; sau căn chỉnh/kiểm tra riêng, các lượt cuối nêu trên PASS. Không che các lần FAIL hoặc coi chúng là lỗi cuối còn mở. Expo phát color-env warnings; web console có FileSystem unsupported, đúng giới hạn nền tảng.

## E. Review độc lập

Run QA `run_69b255a95888`, bridge thuộc PM `term_9e88943c-fda1-4976-be0f-116028178170`; Run implementation16 task cũ được bảo tồn. Terra là writer kỹ thuật duy nhất và **không tự approve** migration.

- **Sol2:** review/re-review kiến trúc, lifecycle, audio ordering, config/lock và hash: không thấy source/feature baseline bị mất, không P0/P1 mới;3 P2 ở mục F. Công bố overlap tên vai Sol2 với tác giả core lịch sử; không dùng review này tự approve core. Luna và PM kiểm tra core độc lập.
- **Luna:** rà14 nhóm yêu cầu, source/core, thêm4 test riêng, core46 PASS; đã thay assertion so sánh hai `undefined` bằng snapshot trước/sau fatal clear. Chỉ viết test/report, không implementation.
- **Gemini Flash:** đối chiếu FigmaV2 `NXHHRTDV58TV5yHlfcYan9`, page15:2 và ảnh web; ghi giới hạn device/pixel fidelity. Review ảnh cũ được bổ sung đối chiếu tập SDK58 ở `evidence/final-qa/` trong báo cáo riêng. Không coi ảnh web là nghiệm thu safe area/status bar phần cứng.
- **PM:** đọc actual source/tests, tái chạy các cổng kỹ thuật sau migration, chạy web smoke và nhìn trực tiếp welcome320, calibration, HUD, fatal, history; kiểm tra báo cáo reviewer và yêu cầu sửa kết luận/assertion thiếu bằng chứng.

Trạng thái Orca: Run cũ16/16 completed được giữ nguyên; Run QA mới5 task completed,1 follow-up visual còn **BLOCKED về receipt**. Report visual đã được ghi/đối chiếu và sửa ratio, nhưng worker ban đầu gửi completion với ID cũ; lệnh gửi worker_done đúng đang ở approval. Guarded stop bị runtime từ chối `terminal_kept_open` vì người dùng chọn Keep open; không có stop hoặc thay đổi quyền được thực hiện. Tab visual được giữ nguyên. Đây là giới hạn điều phối, không chặn owner mở app/test iPhone; không ghi sai thành6/6 completed hoặc hứa coordinator chạy nền.

## F. Lỗi sửa và vấn đề còn lại

**Đã xử lý:** SDK54/Go58 mismatch; package/native/test-tool alignment; renderer mismatch và type declarations phát sinh khi upgrade; assertion QA không chứng minh same-step; hướng dẫn SDK54 cũ được sửa hoặc đánh dấu lịch sử. Metro54 cũ chết vì watcher đường dẫn dependency biến mất khi cài lại; đã xác nhận shell về prompt và khởi động Metro58 với clear cache, không chạy hai server8081.

**Không có P0/P1 phần mềm còn tái hiện trong tập kiểm tra. Các P2/giới hạn còn lại:**

| Mục | Ảnh hưởng / xử lý hiện tại |
|---|---|
| A-01 stale camera callback | Harness cho thấy callback native cũ vẫn có thể báo ready/error sau disable/retry; Promise availability/permission có alive guard. Chưa chứng minh native OS phát callback như vậy; background pause độc lập còn bảo vệ phiên. Cần hardening epoch trước mở rộng live integration; quan sát IP-08/11/19 |
| A-02 provenance | Trace tự động gọi controller.action nên progress/error ghi source manual, tick ghi mock. Không tạo live/AI claim, nhưng khó phân biệt thao tác script/người dùng |
| A-03 save failure | Kết quả giữ RAM và export; không tự retry-save session đó. Đóng app trước khi export khi save đã lỗi có thể mất bản chưa lưu; write chưa crash-atomic |
| Visual fidelity/accessibility | Font hệ thống thay Be Vietnam Pro; result actions ở dưới vùng cuộn; cần thử màn ngang ngắn/font scale/2m. PM tính white/teal #0F9D8A **3.38:1**, dưới4.5:1 cho chữ thường; không mặc định coi RN16DIP/browser16px là chữ lớn14pt theo WCAG. P2 cần hoàn thiện trước mức accessibility/release cao hơn; không tuyên bố WCAG/pixel-match |
| Dependency advisories | Production3 moderate cùng chuỗi expo→fingerprint→minimatch, glob amplification DoS; code app không nhận glob từ người dùng. Đây là suy luận phạm vi từ source/audit, chưa phải security audit. npm đề xuất downgrade Expo52 nên không áp dụng. All-deps install report23 (1low/22moderate); cần triage trước release, không audit fix/override tuỳ tiện |
| Native gates | Camera/audio/rotation/statusbar/persistence/share sheet thật chưa kiểm; SDK58/iOS27 resizing có thể khiến orientation lock không hiệu lực. Expo Go package support cần owner mở app xác nhận |

Tệp thay đổi của vòng này (gắn yêu cầu Phase1–6; không đụng medical/CV):

| Tệp/nhóm | Vì sao |
|---|---|
| `mobile/package.json`, `mobile/package-lock.json`, `mobile/app.json`, `mobile/tsconfig.json` | Phase2: SDK58, native/test packages và type config tương thích |
| `mobile/tests/qa/final-acceptance.test.ts` | Phase3/4:4 independent tests cho stale permission,2 trace và fatal same-step |
| `tools/mobile/visual-smoke.mjs` | Phase4: thêm đối số thư mục evidence tuỳ chọn, giữ nguyên default và hành vi smoke; tránh ghi đè ảnh54 |
| `docs/mobile/SDK58_MIGRATION.md`, `FINAL_ARCHITECTURE_REVIEW.md`, `FINAL_REQUIREMENTS_QA.md`, `FINAL_VISUAL_REVIEW.md` | Phase2/3: bằng chứng migration và3 review riêng |
| `docs/mobile/FINAL_TECHNICAL_ACCEPTANCE.md` | Phase6: báo cáo A–J và checklist owner |
| `docs/mobile/README.md`, `ARCHITECTURE.md`, `ACCEPTANCE.md`, `IMPLEMENTATION_REPORT.md` | Phase5/6: sửa hướng dẫn chạy/SDK, phân biệt lịch sử với evidence mới |
| `docs/mobile/ORCA_RUN_STATE.md`, `ORCA_TASK_LEDGER.md`, `tasks/FINAL-QA-{SOL,TERRA,LUNA,GEMINI}.md` | Phase3/6: ownership, receipt, checkpoint và task specs |
| `docs/mobile/evidence/final-qa/` | Log tests, audit/Metro/preservation/manifest,11 PNG và smoke record mới |

`mobile/App.tsx`, toàn bộ `mobile/src/` và tests cũ giữ hash baseline. [19 reference web/CV](evidence/reference-hashes.json) không đổi. Không commit/push/merge/publish/deploy hoặc thay đổi nhánh/HEAD.

## G. Camera/audio/orientation trên thiết bị

**iPhone vật lý: CHƯA TEST, chưa có bằng chứng PASS.** Test native hiện dùng mock. Chưa xác minh camera sau, quyền OS, speaker/TTS tiếng Việt/silent mode, orientation/notch/safe area, background/reacquisition, filesystem và share sheet trên máy thật. Không compile native iOS trên Windows.

## H. Tích hợp Han và duyệt y khoa

Han + Vinh cần chốt runtime/provider, capabilities, schema/event identity, đồng hồ, distinct breath events, quyền reset compression count, missing/tracking signals, latency và hiệu năng iPhone theo [HAN_INTEGRATION.md](HAN_INTEGRATION.md), [AI_SIGNALS](../contracts/AI_SIGNALS.md), [DECISIONS](../DECISIONS.md). Không đếm hơi từ confidence liên tục, không fake live AI. Medical reviewer duyệt quy trình/prompt/threshold/severity/claims trước release. Chưa có live inference nên không tuyên bố on-device CV đã được xác minh.

## I. Hướng dẫn iPhone và biên bản UAT

Chỉ thực hiện với búp bê và nội dung mô phỏng. Trước khi test ghi: mẫu iPhone ___; iOS ___; phiên bản Expo Go ___; SDK hỗ trợ ___; giờ test +07 ___; người test ___; mạng LAN ___; kết quả ___; ảnh/lỗi tái hiện ___ (không chứa dữ liệu người tham gia).

Metro đã xác minh đang ở terminal **Expo SDK58 iPhone UAT**, QR/URL `exp://192.168.2.10:8081`. Dùng server này nếu còn sống. Nếu cần khởi động lại: Ctrl+C trong đúng terminal đó, rồi từ root repository PowerShell:

```powershell
npm.cmd --prefix mobile start -- --go --lan --port 8081 --clear --max-workers 2
```

Checkout mới chưa có dependencies: `npm.cmd --prefix mobile ci` trước khi start. SDK58 đã lock; không tự nâng RN hoặc chạy audit fix. `npx.cmd expo start --help` đã được đọc để xác minh flags. Giữ terminal mở; iPhone và máy tính cùng LAN, cho Expo Go quyền Local Network nếu được hỏi. Quét QR từ server mới bằng Camera iPhone, mở Expo Go. Nếu cần đăng nhập, owner tự thao tác; không gửi credentials. Nếu LAN không tới được PC, ghi lỗi/firewall/Wi-Fi trước; chưa cài tunnel hoặc thay đổi firewall. Khi mismatch, ghi nguyên văn Go SDK và project SDK, không suy đoán từ app-store copy.

| ID | Thao tác owner trên iPhone | Kết quả cần quan sát | Trạng thái |
|---|---|---|---|
| IP-01 | Mở QR Metro đã xác minh; quan sát welcome | App mở, không màn đỏ/mismatch; MÔ PHỎNG/DRAFT, chỉ luyện tập và115 rõ; không clock/battery giả | CHƯA TEST |
| IP-02 | Bắt đầu → Cho phép camera → từ chối ở prompt OS | Hiện chưa có quyền; không crash/preview giả; có retry và demo không camera; không xin microphone | CHƯA TEST |
| IP-03 | Trong Cài đặt iOS của Expo Go bật Camera; quay lại app → Thử lại | Vào chọn tình huống; quyền đã cấp có hiệu lực. Nếu OS không hỏi lại sau denial, bật trong Cài đặt | CHƯA TEST |
| IP-04 | Chọn đuối nước → đặt máy → Thử loa | Nghe âm thử và có feedback; âm lượng đủ. Tắt silent mode để kiểm tra cơ bản trước; ghi riêng hành vi silent/Bluetooth | CHƯA TEST |
| IP-05 | Tắt Portrait Orientation Lock trong Control Center; xoay ngang tại màn yêu cầu | Có thể tiếp tục; không che nút bởi notch/home indicator. Quay lại menu/result có bố cục phù hợp | CHƯA TEST |
| IP-06 | Vào calibration có camera; di chuyển búp bê trong khung; chưa tick checklist | Preview camera sau thật; không tự nhận diện/tick hoặc tự tiến khi chưa xác nhận thủ công | CHƯA TEST |
| IP-07 | Tick cả3 mục; bỏ1 mục trước lock/countdown; tick lại | Callback cũ không mở training; chỉ bộ checklist mới đầy đủ và camera sẵn sàng mới đếm ngược | CHƯA TEST |
| IP-08 | Quan sát calibration → countdown → training | Preview không tắt giữa bước; giữ màn sáng; không fake số đo; không xin microphone | CHƯA TEST |
| IP-09 | Để drowning trace tự chạy khoảng32s sau countdown | Nghe prompt tiếng Việt nếu voice có sẵn; warning không chặn; fatal dừng đúng bước, clear mới tiếp tục; không tự bỏ bước | CHƯA TEST |
| IP-10 | Trong training mở điều khiển nội bộ → tạo fatal và mất theo dõi → clear fatal | Bước cũ được giữ; tracking pause còn hiệu lực; Next bị khóa. Khôi phục tracking mới tiến được | CHƯA TEST |
| IP-11 | Đang training → Home/khóa màn hình → chờ → mở lại | Camera/audio nhả khi nền; phiên không tiến trong nền; quay lại cần Tiếp tục sau khi quay lại; camera thu nhận lại | CHƯA TEST |
| IP-12 | Dừng phiên → Tiếp tục phiên, sau đó Dừng → Kết thúc và xem kết quả | Resume đúng bước; kết quả dừng khác hoàn tất; timeline/fatal history không bị xóa | CHƯA TEST |
| IP-13 | Hoàn tất trace → Xem kết quả → Lịch sử → chọn → Xuất kết quả | Chưa đánh giá, score/pass không được gán đạt; fatal history còn; mở share sheet JSON bằng thao tác rõ ràng | CHƯA TEST |
| IP-14 | Hoàn tất ít nhất1 phiên; đóng/mở lại app → Lịch sử | Native filesystem giữ đúng phiên, mở lại và xuất được. Không suy ra thành công lưu từ chỉ màn kết quả | CHƯA TEST |
| IP-15 | Thử lại từ result; làm calibration và chạy tiếp | Session mới, checklist reset; callback/lỗi phiên trước không làm tiến hoặc thay kết quả phiên mới | CHƯA TEST |
| IP-16 | Thử đường Demo không cần camera từ welcome/denied | Flow vẫn hoàn chỉnh; nhãn Không camera/MÔ PHỎNG rõ; không có preview hoặc AI giả | CHƯA TEST |
| IP-17 | Chọn demo co giật; chạy khoảng11s sau countdown | Chỉ1 lỗi mô phỏng, clear và kết quả demo giới hạn; không thành module y khoa đầy đủ | CHƯA TEST |
| IP-18 | Kiểm tra Lớp học/Tình huống khác; đổi portrait/landscape; chữ lớn; đọc từ khoảng2m | Placeholder Sắp có, không backend/login giả; không overflow/che thông báo fatal; nút đủ thao tác | CHƯA TEST |
| IP-19 | Nếu camera lỗi/không sẵn sàng, dùng retry/settings/demo không camera | Có thông báo phục hồi, không tự tiến khi camera chưa ready; không cần reset/xóa lịch sử | CHƯA TEST |

Storage-failure được kiểm bằng fault injection tự động; **không cần cố làm đầy ổ hoặc phá dữ liệu trên iPhone**. Nếu native save/load/export lỗi tự nhiên, giữ thông báo, kết quả RAM và nguyên văn bước tái hiện; kiểm History có xem lại được trong phiên. Share sheet mở không chứng minh đã gửi/lưu sang ứng dụng khác.

## J. Vinh cần nghiệm thu

1. Xác nhận thiết bị/Go SDK thực tế, launch SDK58 và ký kết quả IP-01–19; báo lỗi kèm bước tái hiện và phiên bản. Chỉ xác nhận iPhone PASS sau khi thực hiện, đặc biệt camera/audio/orientation/background/persistence/share sheet.
2. Chấp nhận phạm vi mock DRAFT, camera chỉ preview, không CV/medical pass; quyết định mức chênh lệch Figma/font/contrast còn chấp nhận cho UAT và ưu tiên các P2 A-01–03. Những mục này chưa tự đóng như đã sửa.
3. Cùng Han chốt contract/runtime/counter và kế hoạch đo iPhone; mời medical reviewer đóng các quyết định chuyên môn.
4. Bất kỳ commit/push/publish/deploy hoặc build phân phối/tài khoản có phí là quyết định riêng chưa thực hiện. Tuỳ chọn housekeeping Orca: owner có thể approve lệnh worker_done đang chờ ở tab visual để đóng receipt, hoặc giữ nguyên Keep open; không cần làm mục này để chạy iPhone UAT. Không tự tắt Keep open thay owner.

