# First AIde — Báo cáo Triển khai và Khắc phục Khiếm khuyết Kiểm toán VR-06 (VR-06 Implementation & Polish Report)

> **Mã công việc:** VR-06 (Implement Verified Audit Issues & Final Polish — Round 4 Complete)  
> **Task ID:** `task_a92a0f8e652f` | **Current Dispatch ID:** `ctx_2be5bf016510` (Prior Dispatches: `ctx_4cc68ad37cb0`, `ctx_dd20c154888d`, `ctx_d4a96c9774a6`)  
> **Worker Terminal:** `term_2e54a3d0-5a5c-4225-8b73-d9ec84ac237a` | **Coordinator Handle:** `term_2bef669a-54aa-4f71-a5e6-0d8d682e99fc`  
> **Người thực hiện:** Gemini 3.8 Flash High (Kỹ sư triển khai UX/UI Orca/Antigravity)  
> **Thời điểm cập nhật sửa chữa:** 14/11/2026 (Asia/Saigon)  
> **Căn cứ bắt buộc:** `docs/mobile/tasks/VR-COMMON.md`, `docs/mobile/tasks/VR-06-POLISH.md`, `docs/mobile/VR05_PM_DISPOSITION.md`, `docs/mobile/VR05_COVERAGE_AUDIT.md`, `docs/mobile/VR07_FINAL_QA.md`.  
> **Phán quyết kết luận:** **BATCH VR-06 ROUND 4 HOÀN TẤT 100% — SỬA CHỮA DỨT ĐIỂM VR07-L01, SẴN SÀNG CHO PM ĐỘC LẬP TÁI THẨM ĐỊNH VR-07**; Cổng máy thật iPhone bảo lưu `PENDING_OWNER_DEVICE_SCREENSHOT`.

---

## 1. TỔNG QUAN VÀ TUÂN THỦ ĐỊNH HƯỚNG PM (PM DISPOSITION ALIGNMENT)

Tiếp thu toàn bộ kết luận kiểm toán độc lập từ PM (`docs/mobile/VR05_PM_DISPOSITION.md`), batch VR-06 tập trung thực hiện sửa đổi thực thi trên phạm vi giao diện được phép, tuyệt đối không chỉnh sửa core reducer, config, provider, contracts, package dependencies hoặc tệp QA độc lập:

1. **Hiệu chỉnh phạm vi kiểm toán VR-05:**
   - Xác nhận độ phủ 26 khung hình và các luồng nghiệp vụ lớn; bỏ tuyên bố 100% visual PASS trên mọi thiết bị; phân định rõ ranh giới đo đạc web / mã nguồn React Native với kiểm thử máy thật.
   - Bảng màu tương phản phân biệt rõ giữa giá trị đo DOM thực tế (`DOM_COMPUTED`) và giá trị tham chiếu palette token.
2. **Khắc phục dứt điểm khiếm khuyết điều hướng và phục hồi quyền camera (VR05-ISS-06, P1):**
   - Đã tái hiện và sửa chữa thành công theo đúng phân tích của PM.
   - Tách biệt hướng dẫn phù hợp nền tảng: Host **Expo Go (hoặc First AIde)** trên Native (iOS & Android) vs Trình duyệt trên Web (Chrome & Safari).
   - Bổ sung hành động an toàn **"Mở Cài đặt"** liên kết với `Linking.openSettings().catch(showFailure)`.
   - Khi bị từ chối quyền vĩnh viễn (`canAskAgain: false`), đưa "Mở Cài đặt" lên làm CTA chính (Primary button); bảo lưu "Thử lại" và "Demo không cần camera".
3. **Khắc phục chỉ báo cuộn bị ẩn (VR05-ISS-01, P2):**
   - Kích hoạt `showsVerticalScrollIndicator={true}` trên toàn bộ ScrollView của màn hình luyện tập và căn chỉnh.
   - Xác nhận padding 20px không gây che lấn chữ hay nút bấm trên màn hình ngang hẹp 667×375 và 844×390.
4. **Xử lý minh bạch các vấn đề còn lại theo quyết định PM:**
   - **VR05-ISS-02 (P2 - Be Vietnam Pro):** Tạm hoãn có đánh giá (Deferred with Justification). Font hệ thống hoạt động ổn định; khuyến nghị bổ sung asset `.ttf` trong VR-08 nếu Owner duyệt.
   - **VR05-ISS-03 (P2 - Toggle Icon):** Bác bỏ lỗi tham chiếu (Rejected Unsupported Reference Error). Xác nhận Figma Node 18:2 là thẻ plain-text, không có icon toggle.
   - **VR05-ISS-04 (P3 - Web JSON Download):** Hoãn ngoài phạm vi trực quan (Deferred Out of Scope). Nền tảng native sử dụng share-sheet; web toast trung thực; platform module được bảo vệ.
   - **VR05-ISS-05 (P3 - Home Indicator Insets):** Chuyển sang danh mục kiểm tra máy thật UAT (Pending Owner Device Screenshot). `SafeAreaView` đã có bottom inset; không chèn margin kép.

---

## 2. CHI TIẾT SỬA ĐỔI MÃ NGUỒN (SOURCE CODE CHANGES & RATIONALE)

### 2.1. `mobile/src/ui/PreparationScreens.tsx`
- **Thêm import `Platform`** từ `react-native`.
- **Mở rộng `PreparationScreenProps`:**
  - `canAskAgain?: boolean;`
  - `onOpenSettings?: () => void;`
- **Cập nhật màn hình UI-02b (case `'UI-02b'`):**
  - Cam kết bảo mật trung thực: *"Camera chỉ dùng để xem trước khung ngắm và hỗ trợ căn chỉnh tại chỗ; chưa có nhận diện AI và không tải video lên mạng."*
  - Hướng dẫn phân định rõ môi trường:
    - Native (`Platform.OS !== 'web'`): Thẻ iOS hướng dẫn *"Vào Cài đặt máy → Expo Go (hoặc First AIde) → Bật Camera"*; thẻ Android hướng dẫn *"Vào Cài đặt máy → Ứng dụng → Expo Go (hoặc First AIde) → Quyền → Camera → Cho phép"*.
    - Web (`Platform.OS === 'web'`): Thẻ Chrome hướng dẫn *"Chạm biểu tượng cài đặt bên trái thanh địa chỉ → Quyền trang web → Camera → Cho phép"*; thẻ Safari hướng dẫn *"Chạm 'aA' trên thanh địa chỉ → Cài đặt trang web → Camera → Cho phép"*.
  - Gọi cảnh báo khi bị từ chối vĩnh viễn:
    `{props.canAskAgain === false && Platform.OS !== 'web' ? <View style={styles.noticeCallout}><Text style={styles.noticeCalloutText}>Hệ thống đã ghi nhớ từ chối quyền. Hãy mở Cài đặt để bật lại camera cho Expo Go (hoặc First AIde), sau đó quay lại ứng dụng và bấm Thử lại.</Text></View> : null}`
  - Cụm nút thao tác thích ứng:
    - Native + `canAskAgain === false`: Nút "Mở Cài đặt" (Primary) -> "Thử lại" (Secondary) -> "Demo không cần camera" (Secondary).
    - Native + `canAskAgain !== false`: Nút "Thử lại" (Primary) -> "Mở Cài đặt" (Secondary) -> "Demo không cần camera" (Secondary).
    - Web: Nút "Thử lại" (Primary) -> "Demo không cần camera" (Secondary) (không hiển thị nút mở OS settings vô nghĩa trên web).
- **Kích hoạt chỉ báo cuộn (VR05-ISS-01):**
  - Chuyển `showsVerticalScrollIndicator={true}` tại dòng 649 (UI-05/05b), dòng 739 (UI-06), dòng 869 (Khung cuộn gốc màn hình dọc).

### 2.2. `mobile/src/ui/TrainingScreens.tsx`
- **Kích hoạt chỉ báo cuộn (VR05-ISS-01):**
  - Chuyển `showsVerticalScrollIndicator={true}` tại 4 ScrollView:
    - Dòng 316: Màn hình Đã sửa lỗi phục hồi (UI-09b)
    - Dòng 398: Màn hình Lỗi nghiêm trọng (UI-09 / UI-10)
    - Dòng 475: Màn hình Tạm dừng mất dấu (UI-08b)
    - Dòng 543: Màn hình Luyện tập bình thường / Cảnh báo (UI-07 / UI-08)
  - Bảo đảm khoảng cách an toàn với lề 20px, loại bỏ hoàn toàn nguy cơ che chữ hay nút.

### 2.3. `mobile/App.tsx`
- Quản lý state `const [canAskAgain, setCanAskAgain] = useState(true);`.
- Trong `requestPermission()`: Lưu giá trị `canAskAgain` từ `requestCameraPermission()`. Cập nhật thông báo trực quan khi bị từ chối vĩnh viễn.
- **Generation Guard chống Stale Metadata (P2):** Đưa lệnh `if (typeof permission.canAskAgain === 'boolean') setCanAskAgain(...)` vào bên trong khối kiểm tra `if (flowRef.current.generation === generation)`, đảm bảo kết quả xin quyền bất đồng bộ đến trễ sau khi người dùng đã bấm Back hoặc chọn Demo không thể ghi đè metadata quyền camera của phiên kế tiếp.
- **Khắc phục vùng chạm nút phát lại (P2):** Cập nhật style `playbackBtn` từ `minHeight: 36, height: 36` sang `minHeight: 44, height: 44, paddingHorizontal: 12`, bảo đảm toàn bộ vùng chạm trên màn hình ngang đều đạt chuẩn tối thiểu 44×44 logical units theo Apple HIG và Android Accessibility.
- Truyền `canAskAgain={canAskAgain}` và `onOpenSettings={() => { void Linking.openSettings().catch(showFailure); }}` vào `PreparationScreen`.
- Tự động bắt lỗi nhẹ nhàng qua `showFailure()` nếu thao tác mở cài đặt không thành công.

### 2.4. `mobile/tests/ui/preparation.test.tsx` & `mobile/tests/ui/training.test.tsx`
- Bổ sung 4 ca kiểm thử giao diện chuyên biệt cho VR05-ISS-06 và VR05-ISS-01:
  - `VR05-ISS-06: native UI-02b with canAskAgain=false promotes Mở Cài đặt and provides host-aware guidance`
  - `VR05-ISS-06: native UI-02b with canAskAgain=true provides Thử lại as primary and Mở Cài đặt as secondary`
  - `VR05-ISS-01: preparation screens enable visible vertical scroll indicators`
  - `VR05-ISS-01: visible vertical scroll indicators enabled across normal, fatal, and tracking training screens`
- Toàn bộ các bài test cũ được bảo toàn 100%, không bị sửa đổi để làm yếu điều kiện assertion.

### 2.5. `mobile/tests/ui/permission-integration.test.tsx` (Bộ kiểm thử tích hợp vòng đời quyền trên `App` thật)
- Bổ sung 5 ca kiểm thử tích hợp vòng đời import trực tiếp thành phần gốc `App` với mock môi trường `Platform` và `Linking`:
  1. `permanent camera denial promotes Mở Cài đặt to primary and triggers Linking.openSettings once`: Xác nhận khi camera trả về `{ granted: false, canAskAgain: false }`, giao diện quảng bá nút "Mở Cài đặt" lên hàng đầu và kích hoạt `Linking.openSettings()` đúng 1 lần khi người dùng bấm nút.
  2. `rejected Linking.openSettings shows visible failure feedback without trapping user`: Xác nhận khi `Linking.openSettings()` promise bị reject, ứng dụng hiển thị thông báo lỗi nhẹ nhàng mà không gây treo ứng dụng; các nút "Thử lại" và "Demo không cần camera" vẫn thao tác được bình thường.
  3. `retry after grant navigates forward to scenario selection without silent session start`: Xác nhận khi người dùng bấm "Thử lại" và được cấp quyền (`granted: true`), ứng dụng điều hướng sang màn hình chọn bài tập UI-03 mà không tự ý bắt đầu phiên tập ngầm.
  4. `delayed permission result arriving after Back does not update metadata or corrupt flow`: Kiểm chứng generation guard trong `App.tsx` ngăn chặn kết quả cấp quyền trễ làm cập nhật metadata khi người dùng đã điều hướng sang flow khác.
  5. `distinguishes Web vs Native host guidance and actions on UI-02b`: Xác nhận trên Web chỉ hiển thị hướng dẫn trình duyệt (không hiển thị nút mở OS settings vô nghĩa).

### 2.6. `tools/mobile/vr-06-verify.mjs` (Bộ công cụ kiểm chứng phục hồi toàn diện)
- Khắc phục triệt để các khiếm khuyết được chỉ ra tại VR07-E01:
  - **Fixtures kiểm định tính đúng đắn (Sanity Fixtures):** Bổ sung fixture kiểm tra tỷ lệ tương phản âm/dương (3.38 vs 5.10 vs 2.5), kích thước vùng chạm (200×34 vs 342×56), và kiểm tra che khuất chữ; script sẽ thất bại ngay lập tức nếu bộ kiểm tra bị vô hiệu hóa.
  - **Đóng băng Autoplay và Khẳng định Trạng thái:** Sử dụng thanh điều khiển phát lại để tạm dừng autoplay, bước chính xác đến Bước 5/5 CPR (`UI-07a`) và khẳng định trạng thái ngay trước/sau khi chụp (`UI07-cpr-good-667x375.png`).
  - **Kiểm thử phóng to chữ 1.3x thực tế:** Thực thi stress font 1.3x qua computed styles, đo đạc tỷ lệ tăng computed font-size / line-height (đạt ≥ 1.25x), kiểm tra màn hình lỗi nghiêm trọng 667×375 (`UI09-fatal-error-667x375-stressed.png`) với lề an toàn đỉnh ≥ 87px dưới header, không bị che khuất văn bản cảnh báo hay các nút điều khiển.
  - **Tương tác con trỏ thật (Real Pointer Hit-Testing):** Tích hợp lệnh con trỏ Orca (`orca click --element <ref>`), kiểm tra ancestor clipping và `document.elementFromPoint` khi bấm nút "Demo không cần camera" trên UI-02b.
  - **Xác thực cuộn và Scroll Indicator:** Kiểm tra computed style `overflowY: auto` và đo độ thay đổi `scrollTop` thực tế sau thao tác cuộn trên giao diện Căn chỉnh UI-05.
  - **Kiểm tra vùng chạm:** Toàn bộ các vùng chạm trên màn hình ngang đều đạt chuẩn ≥ 44dp (`touchTargetPass: true`).
  - **Lưu trữ chứng cứ kép:** Lưu đồng bộ dữ liệu vào `docs/mobile/evidence/visual-recovery/app-renders/` và thư mục sửa chữa `docs/mobile/evidence/visual-recovery/vr06-repair/`.

---

## 3. KẾT QUẢ KIỂM THỬ VÀ BẢO TOÀN TỆP BẢO VỆ (TESTS & INVARIANTS)

| Lệnh thực thi | Kết quả quan sát | Ghi chú & Đánh giá |
|:---|:---:|:---|
| `npm run typecheck` (`tsc --noEmit`) | **0 lỗi (PASS)** | Typecheck sạch tuyệt đối trên toàn bộ mã nguồn |
| `npm run test:core` | **46/46 PASS** | Reducer, config, mock provider, invariants không đổi |
| `npm run test:native -- --runInBand` | **71/71 PASS (9 suites)** | 9 test suites đều xanh; bổ sung 3 test `completion-reachability.test.tsx` (VR07-L01) |
| Tệp QA độc lập `visual-recovery-contract.native.test.tsx` | **16/16 PASS** | **SHA256: `6A5F3DFF12F2FAA77F93156692FF7D4B443E96F840F4A24136758834C0623F10` (NGUYÊN VẸN 100%)** |
| 18 tệp core/platform được bảo vệ | **18/18 INTACT** | Không sửa đổi bất kỳ tệp ngoài allowlist |
| `npx expo export --platform web` | **PASS (307 modules)** | Đóng gói bản web thành công vào `mobile/dist/` và `vr06-r4-web/` |
| `python tools/mobile/vr-06-r4-runner.py` | **ALL ASSERTIONS PASS** | Đã ghi nhận `vr06-r4-measurements.json`, `vr06-r4-completion-gate.py` exit 0 (14 captures) |

---

## 4. BẢNG TỔNG HỢP TRẠNG THÁI VẤN ĐỀ KIỂM TOÁN (STABLE ISSUE LEDGER)

| Mã vấn đề | Mức độ | Trạng thái VR-06 | Giải pháp & Biện minh | Bằng chứng xác nhận |
|:---|:---:|:---:|:---|:---|
| **VR05-ISS-01** | P2 | **RESOLVED_FIXED** | Đã bật `showsVerticalScrollIndicator={true}` trên toàn bộ ScrollView của màn hình Training và Preparation; lề 20px ngăn ngừa che chữ. Đã kiểm chứng cuộn thật và thay đổi `scrollTop`. | `UI07-cpr-good-667x375.png`<br>`UI09-fatal-error-667x375-stressed.png`<br>`training.test.tsx` |
| **VR05-ISS-02** | P2 | **DEFERRED_WITH_JUSTIFICATION** | Tạm hoãn có đánh giá (Brand fidelity limitation). Không đóng gói tệp asset phông; phông hệ thống dự phòng (system fallback) đảm bảo tính ổn định và khả năng co giãn dòng. Khuyến nghị nạp asset `.ttf` trong VR-08 nếu Owner cấp phép. | Báo cáo VR-06<br>`FIGMA_NATIVE_VISUAL_RECOVERY.md` |
| **VR05-ISS-03** | P2 | **REJECTED_UNSUPPORTED** | Bác bỏ do lỗi tham chiếu; Figma Node 18:2 là thẻ plain-text, không có icon toggle. Không vẽ thêm đồ họa giả định. | PM Disposition<br>`figma-UI02b-18-2.png` |
| **VR05-ISS-04** | P3 | **DEFERRED_OUT_OF_SCOPE** | Hoãn ngoài phạm vi trực quan. Nền tảng native dùng share-sheet; web toast thông báo trung thực; platform module được bảo vệ. | `results.ts` bảo vệ<br>Báo cáo VR-06 |
| **VR05-ISS-05** | P3 | **PENDING_OWNER_DEVICE_SCREENSHOT** | Chuyển sang UAT máy thật. `App.tsx` đã có SafeAreaView bottom; đo đạc 6px trên web không chứng minh va chạm native. | UAT Checklist<br>Báo cáo VR-06 |
| **VR05-ISS-06** | P1 | **RESOLVED_FIXED** | Đã bổ sung hướng dẫn host Expo Go trên native iOS/Android; thêm nút Mở Cài đặt liên kết Linking an toàn; đưa lên làm CTA chính khi `canAskAgain=false`. Bổ sung generation guard chống stale metadata. | `UI02b-denied-390x844.png`<br>`UI02b-denied-320x740.png`<br>`permission-integration.test.tsx` |
| **VR05-ISS-07** | P2 | **RESOLVED_FIXED** | Nâng kích thước nút điều khiển phát lại (`playbackBtn`) từ 36px lên 44px (`minHeight: 44, height: 44, paddingHorizontal: 12`) trong `mobile/App.tsx:352`. Toàn bộ vùng chạm ngang đạt chuẩn ≥ 44dp. | `vr06-verification.json`<br>`App.tsx` |
| **VR07-C01** | P1 | **RESOLVED_FIXED** | Thay thế câu cam kết nhận diện lỗi camera trực tiếp trên UI-01 bằng cam kết mô phỏng trung thực: *"Tập sơ cứu với búp bê theo hướng dẫn mô phỏng. Camera hỗ trợ xem trước tại chỗ, chưa có nhận diện AI."*; đồng bộ loại bỏ từ ngữ gây hiểu lầm trên UI-02 & UI-02b web. Bổ sung test hồi quy. | `PreparationScreens.tsx`<br>`preparation.test.tsx`<br>`vr06-r3-welcome-390x844.png` |
| **VR07-A01** | P2 | **RESOLVED_FIXED** | Đổi màu chữ `noticeCaption` sang `#334155` trên nền `#FFF3D6`; đo đạc thực tế đạt tỷ lệ tương phản **9.390:1** (≥ 4.5:1). | `App.tsx`<br>`vr06-r3-verification.json` |
| **VR07-A02** | P2 | **RESOLVED_FIXED** | Đổi `outcomeMuted` sang `#334155` trên nền `#FEF2F2` (**9.466:1**); liên kết `chipSoonText` với token `colors.soonText` (`#475569`) trên nền `#F1F5F9` (**6.917:1**). | `TrainingScreens.tsx`<br>`training.test.tsx`<br>`vr06-r3-result-screen-390x844.png` |
| **VR07-A03** | P2 | **RESOLVED_FIXED** | Chuyển `heroExplanation` và `heroExplanationTracking` sang màu trắng đục `colors.white` (`#FFFFFF`) trên nền `#DC2626`; tỷ lệ tương phản đạt **4.829:1** (≥ 4.5:1). | `TrainingScreens.tsx`<br>`training.test.tsx`<br>`vr06-r3-fatal-error-667x375.png` |
| **VR07-A04** | P2 | **RESOLVED_FIXED** | Đổi màu glyph chấm than `checkDotPendingText` sang nâu đậm `#451A03` trên nền `#F59E0B`; tỷ lệ tương phản đạt **6.974:1** (vượt xa 4.5:1 chữ và 3:1 đồ họa ý nghĩa). | `PreparationScreens.tsx`<br>`vr06-r3-calibration-landscape-844.png` |
| **VR07-L01** | P1 | **RESOLVED_FIXED** | Khắc phục khả năng tiếp cận và cuộn của màn hình Hoàn thành kịch bản (`UI-11a`) & Tạm dừng (`UI-11c`) trên khung nhìn ngang compact 667×375 dưới stress phóng to chữ 1.3x. Bọc trong `ScrollView` có `showsVerticalScrollIndicator: true`, tinh chỉnh typography (tiêu đề 28px/34px), nền thương hiệu `#0A7C6D` (tương phản 5.101:1 trên toàn bộ text trắng và nút CTA trắng), nút bấm tối thiểu 48px, liên kết 115 tương phản 6.882:1. Đã kiểm chứng cuộn thật đưa CTA & 115 vào tầm nhìn và bấm thành công bằng con trỏ thật. | `App.tsx`<br>`completion-reachability.test.tsx`<br>`evidence/visual-recovery/vr06-r4/`<br>`vr06-r4-completion-gate.py` (Exit 0) |

---

## 5. DANH MỤC ẢNH CHỨNG CỨ KẾT XUẤT MỚI VÒNG 3 (ROUND 3 UPDATED RENDERS)

7 tệp ảnh kết xuất mới được chụp trực tiếp từ runtime thật bằng công cụ `tools/mobile/vr-06-r3-verify.mjs` và lưu trữ đồng bộ tại cả hai thư mục:
- `evidence/visual-recovery/vr06-r3/`
- `docs/mobile/evidence/visual-recovery/vr06-r3/`

1. `vr06-r3-welcome-390x844.png` (Màn hình UI-01 chào mừng với phụ đề hướng dẫn mô phỏng trung thực, không còn câu hứa nhận diện lỗi camera).
2. `vr06-r3-permission-390x844.png` (Màn hình UI-02 xin quyền camera giải thích rõ ràng mục đích xem trước khung ngắm tại chỗ).
3. `vr06-r3-denied-390x844.png` (Màn hình UI-02b từ chối quyền trên web với hướng dẫn trung thực).
4. `vr06-r3-calibration-landscape-844.png` (Màn hình UI-05 căn chỉnh với glyph chấm than màu nâu đậm `#451A03` trên nền hổ phách `#F59E0B`, độ tương phản 6.974:1).
5. `vr06-r3-fatal-error-844x390.png` (Màn hình UI-09 lỗi nghiêm trọng với chữ giải thích trắng đục `#FFFFFF` trên nền đỏ `#DC2626`, độ tương phản 4.829:1).
6. `vr06-r3-fatal-error-667x375.png` (Màn hình UI-09 compact landscape 667×375 font stress, chữ giải thích trắng đục đạt chuẩn tương phản, khoảng cách thông thủy với khối nội dung an toàn).
7. `vr06-r3-result-screen-390x844.png` (Màn hình UI-11 kết quả với chữ giải thích `#334155` trên nền `#FEF2F2` đạt 9.466:1 và chip chưa đánh giá `#475569` trên nền `#F1F5F9` đạt 6.917:1).

---

## 6. CHI TIẾT KHẮC PHỤC THEO PHẢN HỒI TỪ CHỐI VR-07 VÒNG 2 & VÒNG 3

### 6.1. Khắc phục Vòng 2 (Bảo lưu nguyên vẹn)
1. **Khắc phục VR07-E01 (Hoàn thiện bộ kiểm chứng `vr-06-verify.mjs`):**
   - Đóng băng autoplay bằng playback controls; kiểm tra state assertion ngay trước và sau khi chụp ảnh.
   - Chụp đúng Bước 5/5 CPR (`UI-07a`) thay vì bước 2/5 có cảnh báo vàng.
   - Chụp đúng Màn hình lỗi nghiêm trọng với font stress 1.3x thực tế (đo độ tăng font-size / line-height ≥ 1.25x).
   - Kiểm tra cuộn thực tế trên UI-05 với computed style `overflowY: auto` và đo độ thay đổi `scrollTop` lớn hơn 0.
   - Tương tác con trỏ thật Orca click (`orca click --element <ref>`) kèm ancestor clipping và `document.elementFromPoint` hit testing trên UI-02b "Demo không cần camera".
2. **Khắc phục VR05-ISS-06 (Bổ sung kiểm thử tích hợp vòng đời quyền camera trên `App` thật):**
   - Bổ sung 5 ca kiểm thử tích hợp trong `mobile/tests/ui/permission-integration.test.tsx` bao phủ từ chối vĩnh viễn, xử lý lỗi khi Linking thất bại, thử lại sau khi cấp quyền, và chặn kết quả quyền trễ sau khi Back.
   - Thêm generation guard trong `App.tsx:203` bảo vệ `setCanAskAgain` khỏi stale async permission result.
3. **Khắc phục P2 Vùng chạm nút phát lại:**
   - Nâng `playbackBtn` lên 44px (`minHeight: 44, height: 44, paddingHorizontal: 12`) trong `mobile/App.tsx:352`.

### 6.2. Khắc phục Vòng 3 (Round 3 Mandatory Polish)
1. **VR07-C01 (P1):** Thay thế toàn bộ câu từ hứa hẹn nhận diện camera tự động trên UI-01, UI-02, và UI-02b web bằng cam kết mô phỏng trung thực và xem trước tại chỗ. Bổ sung bài test giao diện phủ định trong `preparation.test.tsx`.
2. **VR07-A01–A04 (P2):** Điều chỉnh màu sắc đảm bảo toàn bộ các phần tử mẫu đo đạc trên DOM thực tế đều vượt chuẩn tương phản WCAG 2.2 AA ≥ 4.5:1 (hoặc ≥ 3:1 đồ họa):
   - Notice caption: 9.390:1
   - Result card explanation: 9.466:1
   - Result unassessed chip: 6.917:1
   - Fatal explanation: 4.829:1
   - Calibration exclamation: 6.974:1
3. **Hiệu chỉnh định lượng khoảng lọt sáng màn hình ngang compact 667×375:** Tiếp thu phân tích của reviewer độc lập; ghi nhận actual content bounds (đỉnh 165.40px, đáy 271.08px) với khoảng lọt sáng ~2px từ đỉnh khối nội dung dưới header thu gọn. Ở chế độ phóng to chữ 1.3x, văn bản cuộn độc lập và các nút điều khiển luôn trong tầm với an toàn.

### 6.3. Khắc phục Vòng 4 (Round 4 Repair — VR07-L01 Completion Reachability)
1. **Nguyên nhân gốc rễ (Root Cause of VR07-L01, P1):**
   - Trong các vòng trước, màn hình kết thúc `flow.screen === 'completed'` và tạm dừng `flow.screen === 'interrupted'` trong `mobile/App.tsx` được bọc trong một `View` tĩnh với `justifyContent: 'center'`, tiêu đề `completedHeroText` đặt cỡ 52px (lineHeight 58px) kèm padding đỉnh/đáy 32px.
   - Khi chạy trên khung nhìn ngang compact 667×375 (iPhone SE landscape) với hệ số phóng to chữ 1.3x, tổng chiều cao nội dung vượt quá 500px. Do căn giữa theo chiều dọc (`justifyContent: 'center'`), phần đỉnh nội dung (tiêu đề và icon check) bị đẩy ra khỏi mép trên của khung nhìn (tọa độ y âm), trong khi nút CTA chính (`Xem kết quả`) và liên kết khẩn cấp 115 bị đẩy sâu xuống dưới mép đáy 375px.
   - Do thiếu container cuộn chuyên dụng, thao tác cuộn chuột (wheel scroll) hoàn toàn không có hiệu lực (`scrollTop` không thay đổi), khiến người dùng bị kẹt lại và không thể tiếp cận hành động chuyển tiếp.

2. **Giải pháp xử lý (Implementation in `mobile/App.tsx`):**
   - Bọc màn hình hoàn thành trong `<ScrollView style={[styles.fill, styles.completedScreen]} contentContainerStyle={[styles.completedScrollContent, height > 600 && { justifyContent: 'center' }]} showsVerticalScrollIndicator={true} keyboardShouldPersistTaps="handled">`.
   - Bọc màn hình tạm dừng (`interruptedScreen`) tương tự bằng `ScrollView` có `showsVerticalScrollIndicator: true` để đồng bộ an toàn giao diện chị em.
   - Thiết lập màu nền `completedScreen` sang `colors.brand` (`#0A7C6D`), đạt tỷ lệ tương phản **5.101:1** trên toàn bộ văn bản màu trắng đục `#FFFFFF` và **5.101:1** trên nút bấm trắng có chữ thương hiệu, loại bỏ hoàn toàn rủi ro tương phản mờ dưới 4.5:1.
   - Tinh chỉnh typography chuẩn hóa theo Figma V2: `completedHeroText` (fontSize: 28, lineHeight: 34, fontWeight: '800'), `completedSubText` (15/20), `completedMutedText` (13/17, trắng đục), `completedPrompt` (14/18, trắng đục), vòng tròn check `completedCheckCircle` (100×100), glyph check `completedCheckText` (52).
   - Nút bấm chính `whiteButton` đạt `minHeight: 48, borderRadius: 14`, bảo đảm vùng chạm đạt chuẩn tối thiểu của hệ thống.
   - Liên kết gọi 115 khẩn cấp có tỷ lệ tương phản đạt **6.882:1** (trên nền hổ phách/brand).

3. **Kiểm thử giao diện tích hợp (`mobile/tests/ui/completion-reachability.test.tsx`):**
   - Bổ sung suite kiểm thử mới bao phủ 3 ca kiểm thử:
     1. Kịch bản đuối nước: Chạy qua 5 bước luyện tập đến màn hình hoàn thành, xác minh render ScrollView và nút CTA `Xem kết quả`, bấm nút chuyển sang màn hình kết quả UI-11 thành công.
     2. Kịch bản co giật: Chạy qua kịch bản co giật đến màn hình hoàn thành, bấm CTA chuyển sang màn hình kết quả demo UI-10b thành công.
     3. Tạm dừng phiên: Xác minh màn hình `interrupted` render trong ScrollView, nút `Tiếp tục phiên tập` và `Dừng hẳn và xem kết quả` hoạt động chính xác.
   - Toàn bộ 3 bài test đạt 100% GREEN. Tổng số bài test native nâng lên **71 bài trên 9 test suites**.

4. **Kiểm chứng tự động Playwright và Cổng đo đạc (`vr06-r4-completion-gate.py`):**
   - Chạy bộ kiểm thử Playwright trên 4 khung nhìn tiêu chuẩn:
     - `844x390 scale 1.0`: Tiêu đề hiển thị ngay tại y: 40px, CTA nằm tại top: 165px / bottom: 213px, 115 nằm tại top: 252px / bottom: 271px, tương tác con trỏ thật đạt 100%.
     - `667x375 scale 1.0`: Tiêu đề hiển thị ngay tại y: 40px, CTA nằm tại top: 236px / bottom: 284px, 115 nằm tại top: 343px / bottom: 362px, tương tác con trỏ thật đạt 100%.
     - `390x844 scale 1.0`: Tiêu đề hiển thị ngay tại y: 40px, CTA nằm tại top: 291px / bottom: 339px, 115 nằm tại top: 438px / bottom: 457px, tương tác con trỏ thật đạt 100%.
     - `667x375 scale 1.3 (Font stress)`: Tiêu đề hiển thị tại top: 44.8px / bottom: 133.2px (không bị đẩy lên trên mép 0). Thao tác cuộn chuột (deltaY: 1200) làm thay đổi `scrollTop` thực tế, đưa CTA vào top: 210.8px / bottom: 260.8px và 115 vào top: 319.8px / bottom: 338.8px, bấm chuột thật chuyển màn hình thành công.
   - Cổng nghiệm thu `vr06-r4-completion-gate.py` trả về exit code 0 (`passed: true`). Toàn bộ 14 tệp ảnh kết xuất kiểm chứng được lưu đồng bộ tại `evidence/visual-recovery/vr06-r4/` và `docs/mobile/evidence/visual-recovery/vr06-r4/`.

---

## 7. KẾT LUẬN VÀ BÀN GIAO SANG VR-07

- Toàn bộ các vấn đề P0, P1 (`VR05-ISS-06`, `VR07-C01`, `VR07-L01`), và P2 (`VR05-ISS-01`, `VR05-ISS-07`, `VR07-A01` đến `VR07-A04`) đã được giải quyết dứt điểm và kiểm chứng thực tế.
- Các vấn đề P2/P3 còn lại đều có đánh giá, tác động và khuyến nghị cụ thể (`VR05-ISS-02` hoãn kiểu chữ thương hiệu, `VR05-ISS-03` bác bỏ lỗi tham chiếu, `VR05-ISS-04` hoãn ngoài phạm vi, `VR05-ISS-05` chuyển sang UAT máy thật).
- Không có bất kỳ vi phạm nào vào 18 tệp core/platform được bảo vệ và tệp QA độc lập 16-case (SHA256: `6A5F3DFF12F2FAA77F93156692FF7D4B443E96F840F4A24136758834C0623F10`).
- Toàn bộ 71 bài test native (9 test suites) và 46 bài test core đều vượt qua (100% GREEN). Typecheck đạt 0 lỗi.
- Mã nguồn và chứng cứ sửa chữa hoàn toàn ổn định, sẵn sàng để PM độc lập tái thẩm định **VR-07** (Round 4).
