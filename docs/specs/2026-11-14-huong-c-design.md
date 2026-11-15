# First AIde – Định hướng sản phẩm (hướng C)

2026-11-14 · Han · Trạng thái: Han đã chọn hướng C ngày 14/11; **nội dung tài liệu này đang chờ Han duyệt**. Các chỗ ghi *(đề xuất của Claude)* là quyết định Claude tự điền, Han cần xem lại.

Tài liệu này chốt định hướng mới của First AIde sau buổi rà soát ngày 14/11/2026. Nó là căn cứ để (1) sửa bản đề xuất nộp Vòng 1 P-Innovation 2027 (hạn sáng 25/11/2026) và (2) định hướng phần mềm từ MVP trở đi. Bản đề xuất gốc: https://claude.ai/artifact/MP78g6xCWAnNTHQzRx83Sr.

## 1. Ý định và lý do

- **First AIde là app tập sơ cứu cho mọi nạn nhân, không chỉ trẻ đuối nước.** Camera điện thoại theo dõi người tập, bắt lỗi ngay lúc làm sai và sửa bằng lời nhắc tiếng Việt.
- **Câu chuyện giữ nguyên:** "Người Việt muốn cứu nhưng làm sai". Mở bằng ví dụ trẻ đuối nước bị dốc ngược, vì đây là ví dụ mạnh nhất, rồi mở rộng: ngừng tim, co giật, rắn cắn...
- **Câu giới thiệu một dòng:** "First AIde là huấn luyện viên sơ cứu trong điện thoại, bắt lỗi ngay lúc tập, bắt đầu từ hồi sinh tim phổi."
- **Vì sao đổi:** module đầu tiên trước đây là đuối nước trẻ em. Như vậy thị trường hẹp, bên trả tiền chính (trường học) lại ít tiền, và "nạn nhân chỉ là trẻ em" là giới hạn không cần thiết. CPR là kỹ năng chung của ngừng tim và đuối nước ở mọi lứa tuổi. CPR cũng có trong mọi khóa sơ cứu mà doanh nghiệp bắt buộc phải học.

### Vì sao chọn hướng C (so với các hướng khác)

P-Innovation chấm 5 tiêu chí: cấp thiết và giá trị thực tiễn, tính mới, khả thi kỹ thuật, khả thi kinh doanh, nguồn lực thực hiện ([PTIT](https://ptit.edu.vn/p-innovation-2027-chinh-thuc-khoi-dong-tiep-noi-hanh-trinh-doi-moi-sang-tao/)). Trang công bố không ghi thang điểm.

| Hướng | Mạnh | Yếu | Kết luận |
|---|---|---|---|
| A. Giữ cũ: module 1 là đuối nước trẻ em | Câu chuyện cảm xúc, số liệu Việt Nam mạnh, tính mới cao (bắt lỗi dốc ngược) | Kinh doanh yếu (trường ít tiền), thị trường hẹp | Bỏ |
| B. Mới hẳn: CPR người lớn và cầm máu, bỏ câu chuyện đuối nước | Kỹ thuật đã chạy; doanh nghiệp bắt buộc theo Thông tư 19 | Đối thủ là các app đếm nhịp ép đã có, nên tính mới thấp; cầm máu chưa có số liệu Việt Nam; 11 ngày phải viết lại gần hết | Bỏ |
| **C. Kết hợp** | Có câu chuyện và tính mới của A, có kỹ thuật và kinh doanh của B; chỉ phải sửa 3 phần của bản đề xuất | Kể không gọn sẽ trông như nhồi hai ý | **Han chọn ngày 14/11** |

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu**
- Người tập ít mắc lỗi nguy hiểm hơn sau khi tập, so với học bằng video hoặc tờ rơi. Đây là chỉ số chính.
- Giảng viên một lớp đông biết từng học viên sai ở đâu.
- Kỹ năng được giữ nhờ ôn lại định kỳ.

**Không làm (ít nhất đến hết MVP)**
- Không dùng trong lúc cấp cứu thật.
- Không đo độ sâu ép tim hay thể tích thổi. Camera và gối không đo được.
- Không cấp chứng chỉ sơ cứu.

**Phản mục tiêu** (chạy đúng kỹ thuật vẫn coi là thất bại nếu xảy ra)
- App chấm "đạt" trong khi người tập vẫn còn lỗi chết người.
- App khiến người tập ép tim hoặc ép bụng thật lên một người.
- Video của người tập, nhất là học sinh, bị gửi ra khỏi điện thoại.
- App tự nhận là cấp chứng chỉ, cạnh tranh với chính đơn vị đào tạo mà mình muốn bán cho.

## 3. Ràng buộc

- Hạn nộp Vòng 1 là sáng 25/11/2026. Vòng 1 là sơ tuyển bằng hồ sơ viết, không cần video. Vòng 2 phỏng vấn vào tuần 1 tháng 12. Ươm tạo và làm MVP từ cuối tháng 12/2026 đến tháng 2/2027. Bán kết tháng 3/2027, chung kết tháng 4/2027.
- Thể lệ: đội tối đa 3 người, **ít nhất một người IELTS 6.0** (cần xác nhận đội đã có).
- Đội: Han làm thị giác máy tính; Vinh làm app; một thành viên khối kinh tế.
- Chưa có búp bê CPR. Vòng 1 tập trên gối. Thao tác ngửa đầu, thổi ngạt, lấy vật trong miệng thì người tập tự bấm xác nhận.
- Chưa có quan hệ với bên trả tiền nào.

## 4. Những gì đã quyết

### 4.1 Danh mục module

| Thứ tự | Module | Giai đoạn | Ghi chú |
|---|---|---|---|
| 1 | **CPR**: người lớn, trẻ em, và tình huống đuối nước | Vòng 1 và vòng 2: tình huống đuối nước. MVP: thêm ngừng tim người lớn và CPR trẻ em. Nhũ nhi (ép bằng hai ngón) để sau MVP | Tình huống đuối nước: thổi ngạt trước, bắt lỗi nhấc, vác, dốc ngược nạn nhân |
| 2 | **Cầm máu bằng ép trực tiếp** | MVP | Tập một mình với một cái khăn, ép lên chỗ "vết thương" trên tay mình. Camera kiểm tra tay đặt đúng chỗ và giữ ép liên tục đủ lâu |
| Sau | **Tư thế nằm nghiêng an toàn** (gồm tình huống bất tỉnh còn thở và tình huống co giật), hóc dị vật, rắn cắn, tai nạn giao thông | Sau MVP | Cần theo dõi hai người, hoặc cần cố vấn chuyên môn |

**Co giật không thành module riêng** (Han chốt 14/11).
- Phần lớn sơ cứu co giật là kiến thức "đừng làm": đừng nhét vật vào miệng, đừng đè giữ, đừng cho uống nước. Kiến thức này video cũng dạy được.
- Chỉ có hai phần cần camera:
  - Đặt tư thế nằm nghiêng sau cơn.
  - Bài thử phản xạ ở cấp 3: app phát tiếng hối thúc kiểu "nó cắn lưỡi kìa, lấy đũa đây!", camera kiểm tra tay người tập có đưa về phía miệng nạn nhân không.
- Vì vậy co giật trở thành một tình huống trong module Tư thế nằm nghiêng an toàn.
- Số liệu co giật (chỉ 16% người chăm sóc biết không được nhét vật vào miệng) vẫn giữ trong phần Vấn đề của hồ sơ, làm ví dụ cho câu "muốn cứu nhưng làm sai".

**Demo Vòng 1 và Vòng 2 dùng tình huống đuối nước** *(đề xuất của Claude)*. Lý do:
- Những gì đã làm đều thuộc tình huống này: đo nhịp ép, phát hiện tay rời ngực, phát hiện nhấc búp bê, thổi 5 nhịp đầu, và các màn hình Vinh đang làm.
- Câu chuyện của hồ sơ cũng mở bằng trẻ đuối nước.

Hồ sơ trình bày đây là *một tình huống của module CPR*. Ngừng tim người lớn dùng chung phần ép tim; khác ở chỗ không có lỗi nhấc, và thổi ngạt sau 30 lần ép thay vì thổi trước. Nếu ban tổ chức cho thử trực tiếp ở buổi phỏng vấn tuần 1 tháng 12, mang demo này đến, tập trên gối.

**Tiêu chí chọn module đổi** (Han chốt 14/11). Bản đề xuất gốc có 4 tiêu chí. Tiêu chí (1) cũ là "có số liệu Việt Nam về thói quen sai". Tiêu chí (1) mới là: **có bằng chứng người ta làm sai, và cái sai nằm ở động tác tay mà xem video không sửa được.** Ba tiêu chí còn lại giữ nguyên.
- Theo tiêu chí mới, cầm máu đạt: người tập hay buông tay quá sớm, ép sai chỗ, ép không đủ mạnh.
- Vẫn tìm thêm số liệu Việt Nam về cầm máu để đưa vào hồ sơ, xem mục 7.

### 4.2 Đạo cụ có 4 mức

| Mức | Đạo cụ |
|---|---|
| 0 | Không có gì, tập một mình |
| 1 | Hai người, không có thiết bị |
| 2 | Đồ trong nhà thay thế: gối thay người lớn khi tập CPR; thú bông thay trẻ em hoặc nhũ nhi; khăn thay băng; thước hoặc đũa thay nẹp |
| 3 | Đồ chuyên dụng: manikin CPR, máy AED tập |

- Mỗi module có hai bản chấm: một cho đồ thay thế, một cho đồ thật.
- **Cách đặt máy trong MVP** *(đề xuất của Claude)*:
  - Ở lớp học, đạo cụ chính là manikin của đơn vị đào tạo (mức 3). Mỗi trạm tập có một điện thoại hoặc máy tính bảng, nhiều học viên dùng chung theo lượt. Mỗi lượt, học viên chọn tên mình trong danh sách lớp. Cách này giống bản đề xuất gốc.
  - Khi tự tập ở nhà, đạo cụ chính là gối hoặc thú bông (mức 2).
  - Vì vậy, phải thu dữ liệu cả trên manikin lẫn trên gối.
- Không bao giờ yêu cầu ép tim hoặc ép bụng thật lên người.

### 4.3 Luồng học: 3 cấp cho mỗi module

1. **Cấp 1, tập từng kỹ năng:** chỉ tập một kỹ năng (ví dụ chỉ ép tim), app sửa ngay ("nhanh lên", "thẳng tay"). Đạt 3 lần liên tiếp thì mở kỹ năng tiếp theo.
2. **Cấp 2, làm theo quy trình có nhắc:** app nhắc từng bước. Làm sai hoặc làm bước nguy hiểm thì app dừng, giải thích, rồi cho làm lại bước đó.
3. **Cấp 3, tình huống không nhắc:** có chấm điểm. Lỗi chết người vẫn dừng ngay. Kết quả gợi ý nên tập lại kỹ năng cấp 1 nào.

- **Ôn lại** sau 2–4 tuần bằng một bài cấp 3 ngắn. Cách này giống chương trình RQI của AHA: tập ít, nhưng tập thường xuyên.
- Người đã biết sơ cứu có thể làm bài cấp 3 luôn.

### 4.4 Người trả tiền

| Thứ tự | Bên trả tiền | Lý do |
|---|---|---|
| 1 | **Đơn vị đào tạo sơ cứu, Chữ thập đỏ** | Họ chính là bên dạy doanh nghiệp và trường học; họ có sẵn manikin |
| 2 | Doanh nghiệp, đi qua bên số 1 | Thông tư 19/2016/TT-BYT: người lao động học lần đầu 4 giờ, nhắc lại 2 giờ mỗi năm; lực lượng sơ cứu học 16 giờ, nhắc lại 8 giờ mỗi năm. Doanh nghiệp đã có ngân sách |
| 3 | Trường học, trung tâm bơi | Quyết định 2993/QĐ-BGDĐT: chương trình dạy bơi an toàn có phần sơ cứu đuối nước. Trường ít tiền, nên đi qua Chữ thập đỏ, Sở GD hoặc nhà tài trợ |
| — | Cá nhân | Miễn phí. Là kênh lan tỏa, không phải nguồn tiền |

- **Chưa quen bên nào**, nên đi cửa gần nhất trước:
  - Chi hội hoặc câu lạc bộ Chữ thập đỏ ngay trong PTIT.
  - Trường cấp 3 cũ của các thành viên.
  - Mentor của cuộc thi.
- Mục tiêu trước mắt là **xin thử một buổi** trong một lớp sơ cứu có sẵn, chưa phải bán.

### 4.5 Chức năng chính

**Học viên**
- Chọn module, tập theo 3 cấp.
- Xem kết quả sau mỗi lần tập.
- Nhận nhắc ôn lại.

**Giảng viên**
- Tạo lớp và lấy mã lớp. Học viên nhập mã để vào.
- Xem bảng kết quả từng người: đạt cấp nào, hay sai ở đâu.
- Xuất danh sách kết quả, để doanh nghiệp làm hồ sơ chứng minh đã huấn luyện theo Thông tư 19.

**Hai nguyên tắc**
- App chỉ ghi lại kết quả luyện tập, không cấp chứng chỉ.
- Video được xử lý ngay trên điện thoại; chỉ gửi đi các con số kết quả.

**Bản xuất kết quả là "bản ghi luyện tập"** *(đề xuất của Claude)*:
- Nội dung: ai tập, ngày nào, module nào, đạt cấp nào, các lỗi còn mắc.
- Đơn vị đào tạo dùng bản này làm minh chứng khi chính họ cấp chứng nhận.
- Những chỗ trong bản đề xuất gốc và màn hình MVP ghi "chứng nhận" hay "cấp chứng nhận" thì đổi thành "bản ghi luyện tập". Bỏ mục "chứng nhận có mã xác thực" ở Năm 2.

**Dữ liệu học viên ra khỏi điện thoại** *(đề xuất của Claude)*:
- Chỉ gồm tên hiển thị do giảng viên nhập, mã lớp, và kết quả từng lượt tập. Không có video, không có ảnh.
- Học sinh dưới 18 tuổi chỉ dùng mã số, không dùng tên. Phải có nhà trường và phụ huynh đồng ý trước, như bản đề xuất gốc.
- Vì vậy MVP cần một máy chủ nhỏ để giảng viên đăng nhập và xem lớp. Học viên không cần tài khoản.

**Chuẩn chấm** *(đề xuất của Claude)*:
- Theo hướng dẫn AHA/ILCOR 2025, như bản đề xuất gốc. Danh sách lỗi chết người lấy từ đó.
- Trước khi bán, cố vấn y tế đối chiếu với giáo trình Chữ thập đỏ Việt Nam. Nếu hai bên khác nhau (ví dụ thứ tự thổi ngạt, có cho phép chỉ ép tim không), làm theo giáo trình của đối tác.
- Hiện **chưa có cố vấn**. Việc tìm cố vấn ghi ở mục 7.

## 5. Ảnh hưởng tới bản đề xuất Vòng 1

**Phải sửa**
1. **Tóm tắt:** đổi thành app sơ cứu cho mọi nạn nhân, bắt đầu bằng CPR, và dùng câu giới thiệu một dòng ở mục 1.
2. **Danh mục module và thứ tự:** dùng bảng ở mục 4.1, và thêm phần 3 cấp học cùng 4 mức đạo cụ.
3. **Mô hình kinh doanh:** thứ tự bên trả tiền theo mục 4.4, thêm Thông tư 19. Trung tâm bơi lùi xuống vị trí 3.
4. **Lộ trình Vòng 1:** ghi lại đúng những gì đã làm:
   - Đo nhịp ép đạt 7/8 clip.
   - Phát hiện tay rời ngực.
   - Phát hiện nhấc búp bê: 20/20 lần nhấc, không báo nhầm lần nào, thử trên iPhone 4/4.
   - Thao tác thổi ngạt và ngửa đầu do người tập tự xác nhận.

   Bỏ các mốc chưa làm: thu 150–200 clip, demo co giật.

**Giữ nguyên:** phần Vấn đề (câu chuyện và số liệu), Kiến trúc kỹ thuật, An toàn y khoa, Quyền riêng tư, Đối thủ (thêm một dòng giải thích vì sao First AIde không chỉ là app đếm nhịp: nó bắt lỗi tư thế và lỗi trình tự).

## 6. Ảnh hưởng tới phần mềm

- Các màn hình Vinh đang làm, như màn 05 (khóa khung) và màn 09 (bắt lỗi nhấc), dùng được cho hướng mới. Không cần làm lại.
- Tín hiệu `doll_lifted`, `hands_on_chest` và nhịp ép đã merge (PR #1 và #2), giữ nguyên.
- Chế độ lớp học và luồng 3 cấp là việc của giai đoạn MVP, không làm trước 25/11. Từ nay đến 25/11, công sức chủ yếu dồn vào viết hồ sơ. Vinh làm tiếp các màn hình đang dở cho demo đuối nước.
- **Giữ đợt thí điểm có nhóm đối chứng tháng 3/2027** như lộ trình gốc: hơn 30 học viên, so với học bằng video hoặc tờ rơi, đo lại sau 2 tuần. Không có đợt này thì không chứng minh được chỉ số chính. Vì vậy MVP phải có bài kiểm tra trước và sau, ghi lại dữ liệu nghiên cứu, và mẫu phiếu đồng ý.

## 7. Còn mở

1. ~~Module 2 nên là cầm máu hay co giật?~~ Đã chốt là cầm máu, xem mục 4.1.
2. **Đội đã có người IELTS 6.0 chưa?** Đây là điều kiện bắt buộc của thể lệ.
3. **Cố vấn y tế:** chưa có. Cần có trước buổi phỏng vấn Vòng 2, vì giám khảo gần như chắc chắn sẽ hỏi.
4. **Cần kiểm chứng:**
   - Thông tư 19/2016 có bị sửa đổi hay thay thế chưa.
   - Cơ chế thu phí lớp kỹ năng ở trường.
   - Số liệu Việt Nam về sai lầm khi cầm máu.

## 8. Để người làm tự quyết

- Văn phong và độ dài từng phần khi sửa bản đề xuất.
- Thời gian ép bao lâu thì coi là "đủ lâu" khi chấm cầm máu: lấy theo hướng dẫn sơ cứu hiện hành và hỏi cố vấn.
- Giao diện của chế độ lớp học (thiết kế ở giai đoạn MVP).
