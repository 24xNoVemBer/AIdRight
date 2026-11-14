# Bàn giao prototype First AIde — 13/11/2026

**Lịch sử delivery SDK54 — đã được thay thế cho nghiệm thu hiện tại:** xem [FINAL_TECHNICAL_ACCEPTANCE.md](FINAL_TECHNICAL_ACCEPTANCE.md). Vòng QA mới đã nâng Expo58.0.25 / React19.3.0 / RN0.88.1 để khớp Go58 owner báo; các số70 test, Doctor18/18, bundle và khẳng định App Store54 bên dưới chỉ là bằng chứng/giả định của lượt cũ. Không dùng chúng làm hướng dẫn SDK hiện hành. Hướng dẫn chạy hiện tại ở [README.md](README.md).

Đã tích hợp ứng dụng mock-first tại `mobile/`. Đây là bản huấn luyện DRAFT, chưa được xác nhận chạy trên thiết bị thật và chưa được duyệt y khoa. Không phải bản production.

## A. Kiến trúc và SDK

React Native + Expo + TypeScript; không thêm server, tài khoản lớp học hoặc cơ sở dữ liệu đám mây. `src/core/` thuần TypeScript, tách khỏi UI/native services; `src/app/` phối hợp luồng màn hình và kịch bản demo; `src/platform/` chứa camera/audio/orientation/storage; `src/ui/` dùng React Native primitives.

Đã cài Expo **54.0.38**, RN **0.81.5**, React **19.1.0**. Chọn SDK54 cho đường cài Expo Go từ App Store: [tài liệu Expo chính thức](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/) được kiểm tra lại ngày 13/11/2026 xác nhận App Store dừng ở SDK54; SDK55+ không có trên đó. Không tự nâng theo SDK58 mới nhất trên selector. Xem [quyết định khả thi](ARCHITECTURE.md) và [bằng chứng scaffold](SCAFFOLD_EVIDENCE.md).

## B. Khả thi iPhone

Đã xác nhận Metro khởi động, trả `/status` HTTP200 và manifest iOS SDK54 HTTP200. Terminal Orca **Expo iPhone demo** đang phục vụ LAN `exp://192.168.2.10:8081` và hiển thị QR; địa chỉ có thể đổi nếu mạng thay đổi. Đây là development server cục bộ, không phải bản đã phát hành.

Vinh cần cài/mở Expo Go tương thích SDK54, nối iPhone và máy tính cùng LAN, quét QR bằng Camera. Chỉ đăng nhập tài khoản Expo nếu Expo Go yêu cầu; không cần cung cấp thông tin đăng nhập cho agent. Đường App Store SDK54 không yêu cầu mua membership Apple Developer. Nếu bản Go thực tế không tương thích, giữ nguyên mã và ghi nhận lỗi để xác định đường cài; không tự chuyển sang build trả phí/TestFlight.

## C. Tệp và phạm vi thay đổi

| Nhóm | Tệp chính | Mục đích |
|---|---|---|
| App/native setup | `mobile/App.tsx`, `index.ts`, `app.json`, `package.json`, lockfile, `tsconfig.json` | Entry, native lifecycle, scripts và dependency SDK54 |
| Điều phối | `mobile/src/app/flow.ts`, `demo.ts` | Navigation, generation guards, trace demo |
| Domain | `mobile/src/core/{types,config,session,mock-controller,index}.ts` | Contract, validation, reducer, Mock Provider |
| Native ports | `mobile/src/platform/{camera.tsx,audio.ts,resources.ts,results.ts,policy.ts,index.ts}` | Permission/preview, audio, orientation/wake, local JSON/export |
| UI | `mobile/src/ui/{tokens.ts,Primitives.tsx,PreparationScreens.tsx,TrainingScreens.tsx}` | Màn hình, HUD, trạng thái và kết quả |
| Tests/assets | `mobile/tests/`, `mobile/assets/speaker-test.wav` | Core, failure paths, component và integration tests; beep thử loa |
| Bằng chứng | `docs/mobile/`, `tools/mobile/visual-smoke.mjs` | Traceability, review, ảnh render và smoke runner |
| Recovery | `tools/failover/`, `docs/mobile/FAILOVER_RUNBOOK.md` | Observer hữu hạn và hướng dẫn resume; không tự chuyển coordinator |

[Manifest](evidence/mobile-source-manifest.json) liệt kê 36 tệp source/config/test/asset với SHA256, gồm lockfile. Tất cả chưa commit. Branch vẫn `feat/vinh-app-state-machine`, HEAD `30a4c4b13608e42faefbb67c824cae7d8695616d`. `.gitignore` và các tệp untracked có trước được giữ nguyên; không stage/commit/merge/reset/push/chuyển branch. Kiểm tra lại [19 hash tham chiếu](evidence/reference-hashes.json): **0 thay đổi** trong các tệp web/CV được chụp baseline. Không sửa `kill_test_1/` hoặc Figma.

## D. Màn hình và tương tác

Đã nối onboarding → permission/denied hoặc camera-free → chọn drowning/seizure → đặt điện thoại/thử loa → xoay máy → chuẩn bị tài nguyên mock → calibration bằng checklist thủ công → countdown → training → completion/stop → result/history/export/retry.

UI-01–11 và các biến thể được đối chiếu từng mục trong [ACCEPTANCE.md](ACCEPTANCE.md). Training có cảnh báo, fatal, tracking loss, clearance và trở lại bước cũ. Demo seizure giới hạn một lỗi synthetic. Classroom/join/code/module tương lai có nhãn **Sắp có**, không có backend hoặc đăng nhập giả. Không dựng clock/battery/Wi-Fi của hệ điều hành trong nội dung app.

Kịch bản drowning tự chạy khoảng **32 giây**, seizure khoảng **11 giây** sau countdown. Điều khiển test được ghi nhãn; tạm dừng playback trước khi thao tác thủ công để tránh trace tự chuyển trạng thái. Đây là thời gian trình diễn, không phải thời lượng hoặc ngưỡng y khoa.

## E. Application Core

Config có version và runtime validator; sự kiện có session/event identity, thời gian và provenance; Mock Provider deterministic. Fatal ưu tiên trước tiến bước, nhiều pause reason độc lập, clear không xóa pause khác, duplicate/stale/wrong-session không được thay đổi kết quả, không coi thiếu dữ liệu là đúng. Completion tách assessment; score/pass và số đo chưa có dữ liệu vẫn null/not_assessed. Fatal history luôn được giữ.

Đã sửa generation guards của callback permission/calibration và lỗi storage khiến History che mất kết quả còn trong RAM. Có regression tests và [review tích hợp độc lập](INTEGRATION_REVIEW.md). Core có [9 acceptance tests độc lập](CORE_QA.md); người viết core không tự phê duyệt core của mình.

## F. Camera và audio

Camera sau, yêu cầu quyền theo thao tác người dùng, denial/unavailable/retry/settings, background cleanup và camera-free fallback đã có source + mock tests. Một camera owner xuyên calibration/countdown/training; không sao chép hành vi dừng camera khi countdown kết thúc của web cũ. Không ghi hoặc upload video; không yêu cầu microphone.

Thử loa bằng WAV local và hướng dẫn tiếng Việt tạm qua TTS; queue có hủy/preemption fatal và cleanup. Orientation/keep-awake/safe area dùng native APIs. Không có nhịp CPR được chứng nhận; beep không chứng minh tốc độ ép tim. Tất cả hành vi phần cứng, silent mode và giọng TTS trên iPhone còn **NOT TESTED**. Chi tiết: [NATIVE_EVIDENCE.md](NATIVE_EVIDENCE.md).

## G. Kiểm thử thực tế

Chạy từ `mobile/`; các kết quả sau đã được coordinator/worker kiểm tra trên mã tích hợp hiện tại, không suy ra từ log bị ngắt do quota:

| Lệnh/kiểm tra | Kết quả | Giới hạn |
|---|---|---|
| `npm.cmd run typecheck` | PASS | TypeScript |
| `npm.cmd run test:core` | **42/42 PASS** | Domain, demo, flow, QA độc lập, native policy |
| `npm.cmd run test:native -- --runInBand` | **28/28 PASS**, 6 suites | App8, training6, prep5, adapter9; native ports được mock |
| `npx.cmd expo install --check` | PASS | Scaffold dependency validation; dependencies không đổi sau đó |
| `npx.cmd expo-doctor --verbose` | **18/18 PASS** | Bằng chứng scaffold, không phải iPhone run |
| `npx.cmd expo export --platform web --output-dir dist/web --max-workers 2` | PASS, 275 modules | React Native Web bundle |
| `npx.cmd expo export --platform ios --output-dir dist/ios --no-bytecode --max-workers 2` | PASS, 637 modules | JavaScript bundle; chưa compile native iOS |
| `node tools/mobile/visual-smoke.mjs f08f1faa-0a27-4770-a803-23f53848c777` (từ root, Orca page đang mở) | PASS, **11 ảnh / 14 checks** | Web render tại 320×740, 390×844, 844×390 |
| `git diff --check` | PASS | Tracked diff; source mới có manifest riêng |

[Visual smoke record](evidence/visual-smoke.json), [review render độc lập](VISUAL_QA.md). Không ghi nhận P0/P1 còn mở trong phạm vi phần mềm đã kiểm tra. Lỗi ban đầu/RED tests vẫn được lưu trong lịch sử review, đã được thay bằng kết quả rerun cụ thể.

`npm audit --omit=dev` ở scaffold ghi nhận 14 advisories (2 high); không chạy audit fix hoặc khẳng định đã xử lý. Cần triage trước release; review hiện tại chưa xác lập đường lỗi P0/P1 có thể tái hiện trong prototype.

## H. Trạng thái thiết bị

**NOT TESTED:** cài/mở trên iPhone thật, OS permission/settings, camera thật, loa/TTS/silent mode, xoay máy/notch/safe area, background/reacquisition, đọc ở khoảng 2 m, FileSystem và share sheet. Vinh cần thực hiện checklist trong [ACCEPTANCE.md](ACCEPTANCE.md). Metro/web screenshot/JS bundle không chứng minh các mục này.

Web filesystem không được Expo FileSystem hỗ trợ: UI giữ kết quả trong RAM và báo lỗi lưu; History vẫn xem được, export báo không khả dụng/lỗi. Native persistence/export đã có adapter và fault-path tests, chưa xác minh trên thiết bị.

## I. Chênh lệch Figma còn lại

Tham chiếu đúng file `NXHHRTDV58TV5yHlfcYan9`, page `15:2`; không thay bằng bản cũ. Handoff đã inventory 26 variants; PM xem reference welcome/HUD qua MCP. Reviewer cuối dùng V2 spec/handoff vì không lấy được screenshot bytes Figma trong phiên riêng. **Không tuyên bố pixel-match toàn bộ 26 variants.**

System font fallback được ghi nhận thay Be Vietnam Pro; chưa bundle font. 11 ảnh web chỉ bao phủ các trạng thái đại diện; các variant chưa chụp và native safe area cần kiểm tra thêm. Ví dụ: [HUD](evidence/training-844x390-final.png), [fatal](evidence/fatal-844x390-final.png), [history recovery](evidence/history-390x844-final.png).

## J. Han và y khoa

Live CV **PENDING**. Cần Han/Vinh thống nhất runtime/model, capabilities, schema, event/clock identity, compression count ownership, distinct breath events, tracking/latency và bằng chứng iPhone. Chỉ thay provider adapter sau khi xác minh Expo Go hay development-build requirements; không dựng fake live producer/bridge. Xem [HAN_INTEGRATION.md](HAN_INTEGRATION.md).

Medical reviewer phải duyệt prompts/procedures/thresholds/severities và public claims. App hiện dùng fixture synthetic DRAFT, không chứng nhận đạt kỹ năng.

## K. Khởi động

Từ root repository, PowerShell:

```powershell
Set-Location mobile
if (-not (Test-Path node_modules)) { npm.cmd ci }
npm.cmd start -- --go --lan --port 8081
```

Nếu terminal **Expo iPhone demo** hiện có vẫn chạy, dùng QR của nó; không tạo server thứ hai cùng cổng. `Ctrl+C` trong terminal đó để dừng. Hướng dẫn thao tác đầy đủ: [README.md](README.md).

## L. Việc còn lại trước mốc 15/11

1. Vinh thực hiện nghiệm thu iPhone bằng QR, xác nhận phiên bản iOS/Expo Go và ghi kết quả từng mục; sửa lỗi thiết bị nếu phát hiện.
2. Medical review và Han CV tiếp tục là các gate riêng; không ngăn trình diễn mock có disclosure.
3. Hoàn thiện font/so sánh các variant chưa chụp nếu cần cho mức fidelity cao hơn; chưa phải gate được xác minh trên native.
4. Failover tự động **NOT VERIFIED / NOT ENABLED**: không có chuyển Codex → Gemini → Codex thật. Có observer PowerShell hữu hạn nhưng chính sách hiện tại chặn chạy script; không bypass, không tạo service/scheduled task. Gemini CLI bounded smoke thành công, worker Figma bị chặn approval đã dừng an toàn và thay bằng Codex. Manual resume và checkpoint là đường recovery hiện tại: [FAILOVER_RUNBOOK.md](FAILOVER_RUNBOOK.md).

16 task Orca đã completed; không còn task implementation đang chạy. Không có coordinator Gemini tiếp quản. Checkpoint/ledger bảo tồn Run `run_ac9074bfef84`; không hứa chạy nền sau khi coordinator kết thúc. Vinh giữ quyền nghiệm thu cuối.
