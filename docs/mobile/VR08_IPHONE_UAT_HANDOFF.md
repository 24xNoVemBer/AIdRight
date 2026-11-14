# First AIde — bàn giao iPhone UAT (VR-08)

**READY FOR IPHONE UAT — chưa phải IPHONE UAT PASS hoặc RELEASE READY.** Chủ sở hữu kiểm thử và chấp nhận trên máy thật. Phát triển sẽ tạm dừng sau bàn giao; backend đang OWNER_HOLD.

## Mở bản hiện tại

Đã kiểm tra ngày14/11/2026, khoảng09:02+07, trên máy Windows của dự án:

- Terminal Orca **First AIde iPhone UAT Metro**, handle `term_4a62fa2c-eb91-489f-866b-f603b2b382de`, đang giữ Metro và QR của bản này.
- URL hiện tại: **`exp://192.168.2.10:8081`**. Đây là địa chỉ Wi-Fi vừa xác minh, không phải URL cố định khi đổi mạng.
- Localhost và `http://192.168.2.10:8081/status`: HTTP200, `packager-status:running`.
- Manifest iOS: HTTP200, First AIde / `first-aide-mobile`, SDK58.0.0, runtime`exposdk:58.0.0`. Launch asset HTTP200,4,350,028bytes. Bằng chứng: [vr08-runtime.json](evidence/visual-recovery/vr08-runtime.json).
- Cài đặt tại repo: Expo58.0.25, React19.3.0, React Native0.88.1. Dependency check/Doctor20 và iOS JavaScript export PASS; chưa chạy/cài native trên iPhone trong vòng này.

Giữ máy tính và iPhone cùng Wi-Fi. Mở terminal trên, dùng Camera iPhone quét QR rồi mở trong Expo Go phù hợp SDK58. Theo [Expo — Start developing](https://docs.expo.dev/get-started/start-developing/), iOS vật lý yêu cầu CLI và Expo Go cùng tài khoản Expo. Nếu chưa đăng nhập, chủ sở hữu tự đăng nhập trên hai thiết bị; agent không thực hiện tài khoản/credential. Không cần cung cấp mật khẩu trong báo cáo. SDK hoặc tài khoản không khớp phải ghi BLOCKED kèm nguyên văn lỗi, không tự đổi SDK.

Nếu cần đăng nhập CLI, chủ sở hữu chạy trong thư mục `mobile`:

```powershell
Set-Location D:\project\First_AIde\mobile
npx.cmd expo login
```

**Metro đang chạy: không khởi động bản thứ hai.** Nếu terminal đã đóng, chạy từ repository:

```powershell
Set-Location D:\project\First_AIde
npm.cmd --prefix mobile start -- --go --lan --port 8081 --max-workers 2
```

Lệnh đã được kiểm tra với Expo CLI cục bộ; `.cmd` tránh vấn đề script-policy của npm.ps1. QR sẽ được in trong terminal. Xem [Expo CLI](https://docs.expo.dev/more/expo-cli/) về LAN, QR và `--go`. Nếu IP thay đổi, dùng QR/URL mới của terminal. Không tự thay firewall, mở tunnel, mua dịch vụ hay publish build. Kiểm tra HTTP từ chính host đã PASS; đường truyền từ iPhone thực tế còn NOT TESTED. Nếu không kết nối, ghi Wi-Fi/phiên bản/lỗi và kiểm tra LAN trước.

## Cách ghi nhận kết quả

Mọi dòng dưới đây hiện là **NOT TESTED trên thiết bị thật**. Điền PASS / FAIL / BLOCKED, ngày giờ, iPhone/iOS/Expo Go version, cỡ chữ, hướng màn hình, bước tái hiện và ảnh/video màn hình không có dữ liệu cá nhân. Không suy luận PASS từ web hoặc Jest. Không ghi/tải video camera người tập; phiên demo dùng búp bê và sự kiện giả lập.

| ID | Thao tác / màn hình | Kết quả cần quan sát | Máy thật |
|---|---|---|---|
| U01 | Quét QR, tài khoản/SDK, lần mở đầu | Vào welcome, không crash/red screen; ghi phiên bản iPhone/iOS/Go | NOT TESTED |
| U02 | UI01 và Back/History/Classroom | Logo/thứ tự3bước/safety rõ; chỉ một status bar thật; History truy cập được; Classroom ghi Sắp có, không đăng nhập giả | NOT TESTED |
| U03 | UI02 → cấp quyền | Chỉ xin camera khi bấm; ưu tiên camera sau; không xin microphone | NOT TESTED |
| U04 | Từ chối quyền lần đầu | UI02b giải thích preview/no-AI; Thử lại và demo không camera dùng được | NOT TESTED |
| U05 | Từ chối vĩnh viễn → Mở Cài đặt | Mở đúng host Expo Go/ứng dụng, bật lại rồi Thử lại; lỗi Settings không làm kẹt; không tự đổi quyền | NOT TESTED |
| U06 | Camera-free demo | Đi tiếp không cần camera; nhãn không camera/mô phỏng luôn trung thực | NOT TESTED |
| U07 | UI03, cả hai module, future cards | Đuối nước và demo1lỗi co giật chọn được; thời lượng kỹ thuật~32s/~11s, không ngụ ý quy trình y khoa dài như vậy; các mục chưa có bị vô hiệu/Sắp có | NOT TESTED |
| U08 | UI04 đặt máy, Thử loa | Hướng dẫn trí đặt máy đọc được; có âm hoặc phản hồi lỗi; tự xác nhận loa thật, không coi beep là nhịp CPR chuẩn | NOT TESTED |
| U09 | UI04b xoay máy, khóa xoay | Portrait/menu và landscape thích nghi; fallback rõ nếu OS không xoay; không mắc kẹt | NOT TESTED |
| U10 | UI04c chuẩn bị | Tiến độ là minh họa mô phỏng; không nói đang tải mô hình AI thật | NOT TESTED |
| U11 | UI05/05b, ba check thủ công | Đánh dấu vai/búp bê/sáng là thao tác người dùng, không kết luận nhận diện; trạng thái khóa/countdown rõ | NOT TESTED |
| U12 | UI06 → training | Camera preview liên tục theo lifecycle, không bị tắt chỉ vì countdown kết thúc; không phát sinh camera session trùng | NOT TESTED |
| U13 | UI07a–d, CPR HUD | Lời nhắc/timing là demo; call115 là bước mô phỏng, không gọi thật; không hiển thị số đo camera/BPM/độ sâu/điểm giả | NOT TESTED |
| U14 | Warning bắt đầu/xóa | Có chữ/icon và màu; cảnh báo không làm mất bước; nhãn mô phỏng rõ | NOT TESTED |
| U15 | Fatal bắt đầu/clear | Dừng tiến trình thường, nổi bật, âm thường bị ưu tiên/ngắt đúng; clear thủ công trở về đúng bước, giữ lịch sử fatal | NOT TESTED |
| U16 | Tracking + fatal đồng thời | Xóa một lý do không xóa lý do còn lại; chưa resume khi còn pause khác | NOT TESTED |
| U17 | Dừng phiên → Tiếp tục / Kết thúc | Hai hành động nhìn thấy/cuộn tới/bấm được; resume giữ trạng thái; kết thúc khác hoàn tất | NOT TESTED |
| U18 | Background/foreground | Không tự tiến trình khi nền; camera/audio được giải phóng/khôi phục phù hợp; có resume rõ sau quay lại | NOT TESTED |
| U19 | Tiếng Việt/audio/silent mode | TTS hoặc giải thích lỗi rõ; kiểm tra tiếng Việt thật, âm lượng và fatal priority; không kết luận từ mock test | NOT TESTED |
| U20 | Completion của cả hai module | Heading, toàn bộ safety/115 và Xem kết quả cuộn tới được khi ngang nhỏ/chữ lớn; bấm mở đúng results | NOT TESTED |
| U21 | Results/fatal/history | Chưa đánh giá/Chưa đo, score/pass không bịa; timeline đúng sự kiện phiên; fatal không mất khi clear | NOT TESTED |
| U22 | Retry/phiên mới, stopped result | Session mới; callbacks cũ không đổi phiên mới; stopped/completed được phân biệt | NOT TESTED |
| U23 | History rồi khởi động lại app | Kiểm tra lưu/đọc native thực tế; ghi lỗi, không coi in-memory history là persistence PASS | NOT TESTED |
| U24 | Xuất kết quả / hủy share sheet | Share sheet native mở hoặc có lỗi rõ; cancel không phá phiên; mở sheet không chứng minh file đã gửi. Không tự gửi dữ liệu tới người khác | NOT TESTED |
| U25 | Demo co giật | Chỉ1lỗi mô phỏng, không full module/chứng nhận; ghi nhận câu hoàn tất có ngữ cảnh đuối nước còn DRAFT để owner/medical reviewer quyết định | NOT TESTED |
| U26 | Empty/loading/error/disabled | History rỗng, lỗi camera/loa/lưu, retry/back và future disabled có đường phục hồi; tình huống không tạo được đánh BLOCKED | NOT TESTED |
| U27 | Notch/home indicator/safe area | Portrait/landscape không đè nội dung; status bar native, không clock9:41/battery/Wi-Fi vẽ giả | NOT TESTED |
| U28 | Dynamic Type/chữ lớn, khoảng cách~2m | Thử cỡ mặc định/lớn, màn nhỏ; cuộn được và nút lớn; ghi khả năng đọc/nghe thật từ khoảng cách sử dụng | NOT TESTED |

## Các giới hạn phải mang vào UAT

- VR07-A05 P2: chữ nút resume trong màn tạm dừng ở cỡ18px/800 chỉ3.382:1, dưới4.5:1. Đã đo và hoãn, không tuyên bố AA toàn app.
- VR07-V01 P2: ở320×740 với chữ1.3x, icon check trang trí chen vùng trống của safety; text/115/action được kiểm tra vẫn đọc/bấm được. Nút kết thúc có thể xuống nhiều dòng. Cần xem trên iPhone.
- Font hệ thống dự phòng thay Be Vietnam Pro: glyph/wrap chưa trùng thiết kế hoàn toàn.
- Web `expo-file-system`/export còn lỗi: History giữ trong bộ nhớ và báo lỗi lưu; Export phản hồi lỗi chung. Chưa chứng minh persistence qua reload. Không suy ra native lưu/share cũng lỗi hoặc đã PASS.
- Câu dự thảo về ép tim trong màn hoàn tất dùng chung vẫn xuất hiện sau demo co giật. Giữ như giới hạn nội dung cần owner/medical reviewer duyệt; không coi là chỉ dẫn lâm sàng hợp lệ. Toàn bộ prompt/quy trình/ngưỡng còn DRAFT.
- Han CV chưa tích hợp; preview không phải inference, checklist không phải nhận diện, số đếm/kết quả là mock/manual. Không có chứng nhận kỹ năng.

## Kết thúc bàn giao

Owner chấp nhận/ghi lỗi qua checklist trước khi lên kế hoạch tiếp. VR08 chỉ chuẩn bị phần mềm và lối mở trên iPhone; agent không tự phê duyệt phần cứng. Sau VR08, trạng thái phát triển **OWNER_REQUESTED_PAUSE**; BR01 bị BLOCKED OWNER_HOLD, chưa triển khai backend. Chỉ bắt đầu công việc mới khi owner chỉ đạo resume phạm vi cụ thể.
