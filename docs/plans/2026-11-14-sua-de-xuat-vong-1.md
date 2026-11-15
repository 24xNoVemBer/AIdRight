# Sửa bản đề xuất Vòng 1 theo hướng C – Kế hoạch

> **Cho người thực hiện:** làm lần lượt từng việc, đánh dấu `- [ ]` khi xong. Đây là việc sửa tài liệu, không phải viết mã. Bước "kiểm tra" là đọc lại phần vừa sửa và dò những từ bị cấm. Bước "lưu" là lưu phiên bản trên Claude Docs. **Không commit gì vào repo khi Han chưa bảo.**

**Mục tiêu:** bản đề xuất First AIde trên Claude Docs kể đúng hướng C, sẵn sàng để Han duyệt trước ngày 22/11/2026. Còn lại 23–25/11 để điền form và nộp.

**Cách làm:** sửa trực tiếp tài liệu https://claude.ai/artifact/MP78g6xCWAnNTHQzRx83Sr qua công cụ Claude Docs, mỗi việc sửa một phần. Ba việc tìm số liệu (việc 1) làm trước, vì nội dung các phần sau dựa vào kết quả của chúng.

**Công cụ:** Claude Docs (đọc trước hướng dẫn `topic.editing`), tìm kiếm web.

**Bản định hướng (căn cứ):** `docs/specs/2026-11-14-huong-c-design.md`. Người thực hiện đọc cả bản định hướng lẫn kế hoạch này.

## Ràng buộc chung

- Hạn nộp: sáng 25/11/2026. Bản sửa xong để Han duyệt: 22/11/2026.
- Viết tiếng Việt. Gọi tên sản phẩm là "First AIde", không dùng tên cũ "Kịp Thở".
- Câu giới thiệu một dòng, dùng đúng nguyên văn: "First AIde là huấn luyện viên sơ cứu trong điện thoại, bắt lỗi ngay lúc tập, bắt đầu từ hồi sinh tim phổi."
- Không dùng "chứng nhận", "cấp chứng nhận" hay "chứng chỉ" cho thứ app tạo ra. Dùng "bản ghi luyện tập". Chỉ được nhắc chứng chỉ khi nói đơn vị đào tạo là bên cấp.
- Co giật không được gọi là module. Nó là một tình huống trong module "Tư thế nằm nghiêng an toàn".
- Không đưa con số nào chưa có nguồn. Con số nào chưa kiểm chứng thì ghi rõ "chưa kiểm chứng".
- Giữ nguyên phần Vấn đề, Kiến trúc kỹ thuật, An toàn y khoa và Quyền riêng tư. Chỉ được sửa những chỗ mâu thuẫn với hướng C.

## Chỗ dễ sai cần soi khi rà

1. **Câu chữ cũ còn sót** ở phần không thuộc việc nào, ví dụ "Vòng 1 làm chắc module đuối nước", "demo co giật", "thu 150–200 clip". Việc 8 dò toàn bộ tài liệu để bắt.
2. **Số liệu thành tích phải khớp với README của repo** (`web/vision/README.md`, `kill_test_1/`):
   - Đo nhịp ép đạt 7/8 clip, sai số trung bình (MAE) 3,28 lần/phút.
   - Nhấc búp bê bắt đủ 20/20 lần, không báo nhầm lần nào. Thử trên iPhone 4/4.

   Việc 6 phải đối chiếu.
3. **Hồ sơ trông như nhồi hai ý.** Mỗi phần phải đi theo một mạch: thói quen sai → app bắt lỗi → bắt đầu từ CPR → tình huống đuối nước là demo. Việc 9 đọc lại toàn bài theo mạch này.
4. **Tự chấm điểm sai thang.** Bản cũ chấm theo 6 tiêu chí C1–C6, không khớp với 5 tiêu chí chính thức của P-Innovation. Việc 2 thay bằng 5 tiêu chí.
5. **Khẳng định về pháp lý quá tay.** Nếu chưa xác nhận Thông tư 19/2016 còn hiệu lực, không viết như sự thật đã chắc chắn. Việc 1 kiểm, việc 5 viết theo kết quả.

---

### Việc 1: Tìm và kiểm số liệu (làm trước)

**Kết quả:** ghi chú nguồn ở `C:\Users\LEGION\AppData\Local\Temp\claude\75f69004cd9f1816\6ee3fa45-708a-441e-ad72-cfd807f0bc48\scratchpad\nguon-huong-c.md`. Mỗi mục có đường dẫn và câu trích ngắn.

- [ ] **1a.** Thông tư 19/2016/TT-BYT còn hiệu lực không, có bị sửa hay thay thế không? Đọc trên thuvienphapluat.vn hoặc vbpl.vn. Ghi lại thời lượng huấn luyện còn đúng không: 4 giờ / 2 giờ mỗi năm; 16 giờ / 8 giờ mỗi năm.
- [ ] **1b.** Tìm số liệu Việt Nam về sai lầm khi cầm máu hoặc garô. Từ khóa: "sơ cứu cầm máu sai", "garô sai cách", bài trên Tạp chí Y học Việt Nam, Tạp chí Y học Cộng đồng. Không có số liệu Việt Nam thì dùng nghiên cứu quốc tế về người không chuyên ép cầm máu sai, và ghi rõ đó là số liệu nước ngoài.
- [ ] **1c.** Tìm đối thủ: tìm trên App Store, Google Play và Google Scholar với các từ khóa "AI first aid training camera", "pose estimation CPR feedback", "recovery position detection". Ghi tên, chúng làm được gì, và chúng có bắt lỗi trình tự hoặc lỗi tư thế không.
- [ ] **1d. Kiểm tra:** mỗi mục có ít nhất một nguồn, hoặc ghi "không tìm thấy" kèm các từ khóa đã thử.

### Việc 2: Tóm tắt

**Phần cần sửa:** "## Tóm tắt", gồm tiêu đề và 7 dòng tóm tắt.

- [ ] **2a.** Sửa câu mở đầu thành câu giới thiệu một dòng (xem Ràng buộc chung). Sản phẩm là app tập sơ cứu cho mọi nạn nhân.
- [ ] **2b.** Dòng "Giải pháp": thêm luồng 3 cấp học (tập từng kỹ năng → làm theo quy trình có nhắc → tình huống không nhắc) và ý "tập được bằng đồ trong nhà".
- [ ] **2c.** Dòng "Mô hình": người trả tiền đầu tiên là đơn vị đào tạo sơ cứu và Chữ thập đỏ. Qua họ đến doanh nghiệp (Thông tư 19) và trường học (Quyết định 2993). Gói tổ chức gồm bảng quản lý lớp, **bản ghi luyện tập** và nhắc ôn lại.
- [ ] **2d.** Dòng "Lộ trình":
  - Vòng 1: module CPR với tình huống đuối nước, đã chạy trên điện thoại.
  - MVP: CPR người lớn và CPR trẻ em, module cầm máu, thí điểm có nhóm đối chứng.
  - Năm 2: module tư thế nằm nghiêng an toàn (có tình huống co giật), hóc dị vật, rắn cắn.
- [ ] **2e.** Thay dòng tự chấm C1–C6 bằng 5 tiêu chí của P-Innovation (cấp thiết và giá trị thực tiễn; tính mới; khả thi kỹ thuật; khả thi kinh doanh; nguồn lực), thang 5. Mỗi tiêu chí kèm nửa câu lý do.
- [ ] **2f. Kiểm tra:** đọc lại. Không còn chữ "chứng nhận" và không còn chữ "module co giật". Câu giới thiệu đúng nguyên văn.

### Việc 3: Giải pháp

**Phần cần sửa:** "## Giải pháp: AI đóng vai người kèm cặp".

- [ ] **3a.** Thêm một bảng ngắn gồm 3 cấp học. Lấy nguyên nội dung mục 4.3 của bản định hướng, kể cả quy tắc đạt 3 lần liên tiếp và lịch ôn lại sau 2–4 tuần.
- [ ] **3b.** Thêm bảng 4 mức đạo cụ, lấy nội dung mục 4.2. Thêm câu "không bao giờ ép thật lên người".
- [ ] **3c.** Sửa đoạn "Chế độ lớp học":
  - Bỏ "cấp chứng nhận kỹ năng", thay bằng "xuất bản ghi luyện tập". Đơn vị đào tạo dùng bản ghi này khi họ cấp chứng nhận.
  - Mô tả cách dùng: mỗi trạm tập một máy, học viên dùng chung theo lượt, tập trên manikin.
- [ ] **3d.** Sửa đoạn "Chế độ cá nhân": đổi "phụ huynh, giáo viên" thành "bất kỳ ai". Ghi thêm: tập ở nhà bằng gối hoặc thú bông.
- [ ] **3e.** Ở phần "### Quyền riêng tư", thêm một câu: dữ liệu ra khỏi điện thoại chỉ gồm tên hiển thị, mã lớp và kết quả. Học sinh dưới 18 tuổi chỉ dùng mã số. Đây là phần bổ sung duy nhất cho mục này.
- [ ] **3f. Kiểm tra:** ví dụ "Nhấc búp bê lên → Đặt xuống!…" vẫn còn, vì đó là tình huống đuối nước dùng làm demo.

### Việc 4: Danh mục module

**Phần cần sửa:** "## Danh mục module và thứ tự mở rộng".

- [ ] **4a.** Sửa tiêu chí (1) thành: "có bằng chứng người ta làm sai, và cái sai nằm ở động tác tay mà xem video không sửa được". Ba tiêu chí còn lại giữ nguyên.
- [ ] **4b.** Thay bảng 6 module cũ bằng bảng mới, giữ các cột cũ (lỗi camera bắt, động tác được chấm, đạo cụ, giai đoạn):
  1. CPR: người lớn, trẻ em, tình huống đuối nước. Lỗi camera bắt: nhấc lên, vác, dốc ngược; tay rời ngực; nhịp ép sai. Vòng 1 làm tình huống đuối nước; MVP làm đủ. Nhũ nhi làm sau MVP.
  2. Cầm máu bằng ép trực tiếp. Lỗi: buông tay sớm, ép sai chỗ. Đạo cụ: khăn. Giai đoạn MVP.
  3. Tư thế nằm nghiêng an toàn, gồm tình huống bất tỉnh còn thở và tình huống co giật. Lỗi: đưa tay hoặc vật tới miệng, đè giữ tay chân. Đạo cụ: người đóng vai. Năm 2.
  4. Hóc dị vật. Năm 2.
  5. Rắn cắn. Năm 2, cần cố vấn độc chất.
  6. Tai nạn giao thông. Năm 2.

  Giữ những ý cũ còn đúng cho các module 4–6.
- [ ] **4c.** Viết lại đoạn "Vì sao thứ tự này", theo mục 4.1 của bản định hướng:
  - CPR có trong mọi khóa học, dùng chung cho ngừng tim và đuối nước, và kỹ thuật đã chạy.
  - Cầm máu tập một mình được và là kỹ năng tay đúng nghĩa.
  - Co giật chủ yếu là kiến thức "đừng làm", nên gộp vào module nằm nghiêng an toàn.
- [ ] **4d. Kiểm tra:** bảng có 6 dòng. Không dòng nào gọi co giật là module riêng.

### Việc 5: Mô hình kinh doanh

**Phần cần sửa:** "## Mô hình kinh doanh, khách hàng, kênh và giá", gồm các phần con.

- [ ] **5a.** Xếp lại bảng phân khúc theo mục 4.4 của bản định hướng:
  1. Đơn vị đào tạo sơ cứu, Chữ thập đỏ.
  2. Doanh nghiệp, đi qua bên số 1.
  3. Trường học và trung tâm bơi.
  4. Tài trợ.
  5. Úc.

  Ở dòng doanh nghiệp, ghi căn cứ Thông tư 19 theo kết quả 1a, kèm thời lượng huấn luyện.
- [ ] **5b.** Bảng "Gói và giá": đổi "chứng nhận có mã xác thực" thành "bản ghi luyện tập, xuất được cho hồ sơ huấn luyện". Giữ nguyên câu "giá chưa có căn cứ".
- [ ] **5c.** Phần "Kênh tiếp cận": thay bằng các cửa gần nhất (chi hội hoặc câu lạc bộ Chữ thập đỏ trong PTIT, trường cấp 3 cũ, mentor cuộc thi). Mục tiêu là xin thử một buổi.
- [ ] **5d.** Thông điệp "Một huấn luyện viên, 30 học viên…" và bộ câu phỏng vấn giữ nguyên.
- [ ] **5e. Kiểm tra:** không còn chữ "chứng nhận". Thông tư 19 được viết đúng mức chắc chắn mà kết quả 1a cho phép.

### Việc 6: Đối thủ và Lộ trình

**Phần cần sửa:** "## Đối thủ và khác biệt" và "## Lộ trình".

- [ ] **6a. Đối thủ:** thêm vào bảng những đối thủ mới tìm được ở 1c. Ở dòng "Ứng dụng camera đo nhịp ép tim", ghi rõ First AIde khác ở chỗ bắt lỗi tư thế và lỗi trình tự (nhấc, dốc ngược, tay rời ngực), chứ không chỉ đo nhịp. Xóa câu "Danh sách trên chưa đầy đủ…" nếu 1c đã tìm xong.
- [ ] **6b. Lộ trình Vòng 1:** thay bảng ngày 10–25/11 bằng hai phần:
  - **Đã làm:**
    - Kill test 1 đo nhịp ép: 7/8 clip đạt, MAE 3,28.
    - Phát hiện tay rời ngực (PR #1).
    - Phát hiện nhấc búp bê: 20/20 lần, không báo nhầm, thử trên iPhone 4/4 (PR #2).
    - Thổi ngạt và ngửa đầu: người tập tự xác nhận.
  - **Còn lại đến 25/11:** sửa hồ sơ, xin thử một buổi ở một đơn vị, tìm cố vấn y tế.

  Số liệu đối chiếu với `web/vision/README.md`.
- [ ] **6c. Lộ trình MVP**, theo lịch ươm tạo của cuộc thi (cuối tháng 12/2026 đến tháng 2/2027):

  | Tháng | Việc |
  |---|---|
  | 12/2026 | App di động; hoàn chỉnh module CPR, tình huống đuối nước |
  | 1/2027 | CPR người lớn và CPR trẻ em; bảng quản lý lớp bản đầu; máy chủ cho giảng viên |
  | 2/2027 | Module cầm máu |
  | 3/2027 | Thí điểm có nhóm đối chứng: hơn 30 học viên, 2 tổ chức, đo lại sau 2 tuần (trùng bán kết) |
  | 4/2027 | Chung kết |

- [ ] **6d. Năm 2:** module tư thế nằm nghiêng an toàn (gồm tình huống co giật), hóc dị vật, rắn cắn, tai nạn giao thông; hợp đồng trả phí đầu tiên; thử thị trường Úc. Bỏ "chứng nhận có mã xác thực".
- [ ] **6e. Kiểm tra:** con số ở 6b khớp với README. Không còn mốc "thu 150–200 clip" và "demo co giật".

### Việc 7: Rủi ro, chỉ số, việc cần kiểm chứng, bước tiếp theo

**Phần cần sửa:** "## Rủi ro", "## Chỉ số thành công", "## Việc cần kiểm chứng, bước tiếp theo và nguồn".

- [ ] **7a. Rủi ro:**
  - Dòng 2 ("thêm một app CPR"): cách giảm giữ nguyên, mở demo bằng lỗi dốc ngược.
  - Dòng 11 ("phạm vi quá rộng"): đổi thành "Vòng 1 chỉ demo module CPR với tình huống đuối nước; các module khác là lộ trình".
  - Thêm một dòng: "Bị coi là cấp chứng chỉ trái phép". Cách giảm: app chỉ ghi lại kết quả luyện tập, chứng chỉ do đơn vị đào tạo cấp.
- [ ] **7b. Chỉ số:**
  - Dòng "Recall lỗi nguy hiểm, mục tiêu 25/11 ≥ 85%": ghi kết quả thật của phát hiện nhấc (20/20). Nói rõ chưa đo cho các lỗi khác.
  - Dòng "Học viên đã tập, mục tiêu 25/11 là 10": giữ nguyên nếu đội còn định thử; nếu không thì đổi thành "—".

  Han quyết khi duyệt.
- [ ] **7c. Cần kiểm chứng:**
  - Đánh dấu "đã kiểm" những mục việc 1 đã kiểm xong.
  - Thêm "Cố vấn y tế, cần có trước phỏng vấn Vòng 2".
  - Thêm "Đối chiếu với giáo trình Chữ thập đỏ Việt Nam".
- [ ] **7d. Bước tiếp theo:** thay đoạn ngày 10/11 bằng các việc từ 14/11 đến 25/11.
- [ ] **7e. Kiểm tra:** đọc lại ba phần, không còn mốc ngày đã qua mà ghi như chưa làm.

### Việc 8: Rà toàn bộ tài liệu tìm chữ cũ

- [ ] **8a.** Đọc toàn bộ tài liệu hoặc tìm trong đó các chữ: "chứng nhận", "chứng chỉ", "co giật", "Vòng 1 (làm chắc)", "150–200", "Kịp Thở", "C1", "trẻ em" (xem có chỗ nào hiểu là sản phẩm chỉ dành cho trẻ em không).
- [ ] **8b.** Sửa từng chỗ trái với Ràng buộc chung. Riêng "co giật" trong phần Vấn đề được giữ.
- [ ] **8c. Kiểm tra:** chạy lại 8a, không còn chỗ nào vi phạm.

### Việc 9: Đọc lại theo mạch câu chuyện, gửi Han duyệt

- [ ] **9a.** Đọc từ đầu đến cuối như một giám khảo chỉ có 5 phút. Mỗi phần phải nối được vào mạch: thói quen sai → app bắt lỗi → bắt đầu từ CPR → tình huống đuối nước là demo → đơn vị đào tạo trả tiền. Ghi lại chỗ nào lạc mạch và sửa.
- [ ] **9b.** Gửi Han đường dẫn tài liệu, kèm danh sách mọi chỗ người thực hiện tự quyết (ví dụ cách viết dòng tự chấm, đối thủ mới thêm).
- [ ] **9c.** Chờ Han duyệt. Hạn: 22/11.

## Không thuộc kế hoạch này

Những việc này người khác làm, hoặc làm trong kế hoạch sau:
- Liên hệ xin thử một buổi: thành viên kinh tế làm.
- Báo Vinh về hướng C: Han làm.
- Điền form đăng ký và làm PDF minh họa: kế hoạch tiếp theo, sau khi Han duyệt bản đề xuất.
- Xác nhận có người IELTS 6.0: Han làm.
