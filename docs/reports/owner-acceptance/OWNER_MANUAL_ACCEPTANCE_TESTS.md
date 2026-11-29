# AIdRight · Kiểm thử nghiệm thu thủ công cho Owner

Bản này dùng cho baseline `backend/final-polish-20261129` HEAD `cd1f9c99bc84d340e8037887971ed958026e512a`, cùng với bản nghiệm thu cuối đã được Sol khóa bằng manifest sau khi hoàn tất batch. Migration ledger của snapshot phải đến `20261128001400` (01400). Chạy trên local thử nghiệm riêng; không dùng tài khoản, dữ liệu, ảnh hoặc video thật. Không công bố mật khẩu, QR, PIN hoặc token trong bằng chứng. Kết quả dưới đây để Owner tự điền; chưa có ca nào được coi là đã chạy. Nếu một thao tác không làm được, ghi **BLOCKED**, thông báo reviewer và giữ dữ liệu hiện trạng; không đoán PASS.

## Chuẩn bị bản nguồn và môi trường

Nhờ reviewer chuẩn bị bản nghiệm thu cuối đã được Sol khóa bằng manifest, trong bản sao repository **mới, sạch** trên baseline nêu trên. Không áp patch vào bản đang có công việc, stash hay backup. Nếu dùng gói snapshot, xác minh HEAD, diff và manifest theo thủ tục phát hành kèm gói; không dùng gói Final Polish lịch sử làm thay thế snapshot hiện tại. Reviewer cần ghi HEAD, nhánh, hash manifest và migration ledger đã kiểm tra trước khi chạy.

```bash
cd /workspace/aidright-review
git rev-parse HEAD
git status --short
npx --offline supabase@3.4.0 migration list
sha256sum -c /tmp/aidright-final-audit/source.manifest.sha256
```

Chỉ tiếp tục nếu HEAD là baseline nêu trên, reviewer đối chiếu mọi thay đổi trong snapshot cuối với manifest và xác nhận ledger đến `01700`. Mọi dòng manifest phải `OK`; nếu lỗi hoặc thiếu file, dừng và xin snapshot đúng. SHA-256 kiểm tra file được liệt kê, không tự xác thực nguồn phát hành hay loại trừ file thừa: reviewer đối chiếu danh sách nguồn. Không commit, checkout, reset hay thay đổi Git history. Reviewer có thể xác minh và bàn giao môi trường đã khóa cho Owner.

**Stack local.** Cần Docker đang chạy, Node, Python 3, Supabase CLI `3.4.0` đã cài hoặc có sẵn trong cache, các image Supabase đã có sẵn. Nếu thiếu, nhờ reviewer chuẩn bị theo quy trình được phép; không tự tải dependency. Từ bản sao đã xác minh, reviewer có thể dùng các terminal riêng:

```bash
cd /workspace/aidright-review
npx --offline supabase@3.4.0 --version
npx --offline supabase@3.4.0 start
```

```bash
cd /workspace/aidright-review
python3 -m http.server 8126 --bind 127.0.0.1
```

Trước khi chạy `start`, reviewer xác nhận Docker thử nghiệm không có project `aidright-dev` đang chứa dữ liệu cần giữ và các cổng `54321`, `54322`, `8126` còn trống. Nếu xung đột, dùng Docker cô lập hoặc cấu hình project ID và cổng mới trong **bản sao riêng để chạy Supabase**. Source phục vụ web vẫn là bản đã kiểm manifest. Nếu thiếu CLI/cache/image, yêu cầu reviewer chuẩn bị theo quyền đã được cấp. `start` dựng stack local cùng migration. Đối với stack có sẵn, phải đối chiếu ledger đến `20261128001400` (`01400`). Tuyệt đối giữ các DB hiện hữu và kiểm Edge `station` hoạt động trước khi bắt đầu.

Mở **`http://127.0.0.1:8126/web/instructor/?api=live`** cho giảng viên và **`http://127.0.0.1:8126/web/app/?api=live`** cho trạm. Mặc định Web dùng fixtures, nên reviewer xác nhận URL có `?api=live`. Trong DevTools → Application/Storage → Local Storage của đúng origin, reviewer đặt `aidright.supabaseUrl` thành API local đã xác minh và `aidright.supabasePublishableKey` thành publishable key của stack local, rồi tải lại ở từng profile. Có thể lấy thông tin local bằng `npx --offline supabase@3.4.0 status` trong thư mục cấu hình stack. Chỉ dùng publishable key cho trình duyệt. Với máy thứ hai, cần cấu hình mạng riêng và secure context cho camera. Reviewer người lớn đồng ý thử có thể mô phỏng trên đạo cụ để Vision nhận tín hiệu. Sử dụng hồ sơ giả, không quay học viên thật và không lưu hoặc đính kèm khung hình. Nếu camera hoặc mô hình chưa sẵn sàng, ghi BLOCKED cho ca cần hoàn thành lượt.

Reviewer chuẩn bị hai tài khoản local tổng hợp riêng `gv1@aidright.test`, `gv2@aidright.test` với mật khẩu thử nghiệm riêng được trao an toàn. Seed có hai email này nhưng mật khẩu có thể được sinh ngẫu nhiên; **không giả định biết mật khẩu seed**, không chạy lại seed lên DB hiện hữu. Có thể tạo tài khoản mới trên instance thử nghiệm riêng nếu reviewer xác nhận và cung cấp thông tin đăng nhập. Dùng hai profile trình duyệt riêng A/B để tách phiên. Không ghi mật khẩu vào tài liệu.

**Dữ liệu mẫu.** giảng viên A tạo `OA-NguoiLon` tại `DonVi-GiaLap`, ngày hiện tại, địa điểm `Phong-GiaLap`, loại `Thí điểm – can thiệp`, 1 trạm, module `CPR`, `Cấp 1`, `Gối`; danh sách mỗi dòng một tên tổng hợp `An Gia Lap`, `Binh Gia Lap`. Nhập ba ngày kiểm tra hợp lệ theo định dạng giao diện, lần lượt hôm nay, ngày mai và sau 14 ngày. A tạo thêm `OA-U18`, bật `Lớp có học viên dưới 18 tuổi`, dùng các mã tổng hợp có sẵn (gồm `HS-01`, `HS-02`); không nhập tên người. B tạo lớp `OB-NguoiLon` với học viên tổng hợp `Chi Gia Lap`. Tất cả chỉ là dữ liệu giả; phiếu nghiên cứu bên dưới cũng chỉ là trạng thái giả, không đại diện đồng ý thực tế.

Ghi ngày giờ, phiên bản trình duyệt, hệ điều hành, xác nhận URL live và snapshot, tình trạng stack, từng bước thực hiện và ảnh đã che QR/PIN/token vào bằng chứng. Khi so CSV, lưu bản tổng hợp ở nơi riêng và không đính kèm dữ liệu thật. PASS từng ca chỉ chứng minh quan sát giao diện trong điều kiện đó; dùng [bằng chứng kỹ thuật](BACKEND_ACCEPTANCE_EVIDENCE.md) và reviewer để quyết định toàn requirement. Không kiểm thử bypass, payload độc hại hoặc tái hiện khai thác.

**Handoff QR D4 → C1.** D4 render QR mã hóa token hiện hành; Final Polish đã kiểm thử round-trip bằng Chromium/ZBar. M07 vẫn phải ghi riêng kết quả quét thủ công/camera. Nếu camera hoặc quét không hoạt động, ghi BLOCKED cho handoff bằng QR; reviewer có thể tiếp tục riêng kiểm backend bằng token local hợp lệ do RPC bắt đầu/đổi QR trả, nhập qua form C1 `/web/app/?api=live#/c1-mo-tram?forceManual=1`. Không ghi token vào tài liệu. M02–M04, M08–M11 phụ thuộc có trạm live.

## Các ca kiểm thử

### M01 — R01 · Đăng nhập và tách lớp hai giảng viên

- **Mục tiêu.** quan sát lớp của A/B tách nhau trên UI. **Chuẩn bị.** hai profile, hai tài khoản local. **Dữ liệu.** A, B và các lớp tổng hợp trên.
- **Bước.** (1) A mở URL giảng viên, đăng nhập bằng màn `Đăng nhập`; tạo lớp A theo M05. (2) B đăng nhập ở profile riêng, tạo lớp B. (3) Vào danh sách `Lớp` từng profile, mở lớp của mình, so danh sách.
- **Mong đợi/PASS.** mỗi profile thấy lớp thuộc mình, không thấy roster/lớp thử nghiệm của tài khoản kia trong điều hướng thông thường. **FAIL.** thấy hoặc sửa được dữ liệu của tài khoản kia. **Bằng chứng.** ảnh danh sách đã che thông tin đăng nhập, thời điểm, tên profile và lớp.
- **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** UI không chứng minh ACL, RLS, `anon` hoặc bypass; reviewer chạy kiểm thử R01 chuyên biệt.

### M02 — R02 · Ranh giới payload và quyền bảo trì

- **Mục tiêu.** xác minh nghiệp vụ thông thường hoạt động, tách phần không quan sát được. **Chuẩn bị.** stack và A. **Dữ liệu.** lớp tổng hợp.
- **Bước.** tạo và mở lớp theo M05/M07; ghi nhận chức năng bình thường và chuyển R02 cho reviewer chạy test Edge/DB về schema, 64 KiB, ACL `MAINTAIN`.
- **Mong đợi/PASS.** luồng thông thường hoạt động; ghi riêng kết quả automated đã được reviewer chứng minh. **FAIL.** luồng hợp lệ lỗi, hoặc automated cho phép quyền/payload bị cấm. Nếu chưa có automated: **BLOCKED cho R02**, không suy ra PASS từ UI. **Bằng chứng.** ảnh UI và tham chiếu log reviewer không chứa credentials.
- **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________

### M03 — R03 · Ghi lượt và kết thúc buổi

Trong local tổng hợp, gửi hai yêu cầu có cùng UUID và toàn bộ nội dung. Xác nhận một dòng và cặp 201/200. Thay duration hoặc thời điểm nhưng dùng lại UUID phải nhận 409. Dùng lượt đã ghép khi vẫn mở buổi để kiểm tra replay theo học viên gốc.

- **Mục tiêu.** lượt hợp lệ hiện đúng học viên và buổi. **Chuẩn bị.** M05, M07; camera và thiết bị tập hoạt động. **Dữ liệu.** `An Gia Lap`.
- **Bước.** chọn An trên trạm, xác nhận `Đúng, bắt đầu`, hoàn thành một lượt; trên web kiểm kết quả tương ứng rồi bấm `Kết thúc buổi`. Mở lại chi tiết lớp và kiểm trạng thái, số kết quả.
- **Mong đợi/PASS.** một lượt hiển thị đúng An và đúng buổi, buổi đã kết thúc. **FAIL.** sai học viên/buổi, mất hoặc lặp kết quả, buổi không kết thúc. **Bằng chứng.** ảnh màn hình đã che QR/PIN, thời gian và số kết quả trước/sau.
- **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** thứ tự tranh chấp ghi/đóng, khóa và replay UUID cần automated hai kết nối R03, không thể chứng minh bằng bấm tay.

### M04 — R04 · Phiếu đồng ý tổng hợp (tùy chọn)

- **Mục tiêu.** tách hiệu lực rút khỏi lời bảo đảm giữ luyện tập. **Chuẩn bị.** lớp thí điểm mới chỉ có một học viên giả và một lượt duy nhất để nhận biết ngay khi mất dòng. **Dữ liệu.** `An Gia Lap` hoặc `HS-01`.
- **Bước.** Vào `Phiếu đồng ý`, kiểm `Chưa nộp` và bấm `Đánh dấu đã nộp` trên đúng dòng. Với U18, chỉ đánh dấu sau khi đã giả lập đủ hai phiếu, rồi kiểm cả hai cột `Nhà trường` và `Phụ huynh`. Tạo một lượt kiểm tra trong lớp thí điểm. Lượt mới chỉ dùng luyện tập theo F06, kể cả khi đã nộp phiếu. Tải CSV luyện tập. Để thử rút quyền trên cờ đã lưu, reviewer dùng fixture có cờ lịch sử trong DB cô lập tổng hợp theo M12. Chỉ với dữ liệu giả, bấm `Rút đồng ý nghiên cứu`. Ghi lời hứa “Bản ghi luyện tập của lớp được giữ lại.” trong hộp thoại, xác nhận rồi tải lại CSV luyện tập. Reviewer kiểm lại snapshot nghiên cứu trên mẫu cô lập.
- **Mong đợi/PASS.** tách hai kết quả. Nghiên cứu PASS khi fixture mang cờ lịch sử có trong snapshot trước rút và biến mất sau rút. Lời hứa luyện tập PASS khi CSV luyện tập giữ nguyên minh chứng của lượt. **FAIL.** còn lượt nghiên cứu, hoặc lượt luyện tập biến mất hay chuyển thành `Chưa tập` dù hộp thoại hứa giữ. **Bằng chứng.** ảnh lời hứa đã che thông tin, bốn CSV giả, giờ thao tác. Nếu chưa có lượt đủ điều kiện: BLOCKED.
- **Kết quả thực tế / PASS / FAIL / BLOCKED / KHÔNG THỬ:** ____________________
- **Giới hạn.** Chính sách retention và CSV đã tải vẫn chờ Owner. Reviewer dùng ca hai kết nối R04 để xác minh hai thứ tự khóa.

### M05 — R05 · Tạo lớp, học viên và lịch

- **Mục tiêu.** kiểm tra lớp đầy đủ sau lưu và kiểm tra nhập sai ở UI. **Chuẩn bị.** A; dữ liệu mẫu ở trên.
- **Bước.** `Lớp` → `Tạo lớp`, điền `Tên lớp`, `Đơn vị`, `Ngày`, `Địa điểm`, `Loại lớp`, `Số trạm`, `Module`, `Cấp`, `Đạo cụ`, roster và ba ngày `Kiểm tra trước`, `Kiểm tra sau`, `Sau 2 tuần`; bấm `Lưu lớp`. Mở lớp kiểm roster, lịch và thông tin. Với tên lớp thử khác, để trống tên rồi bấm `Lưu lớp`, quay lại danh sách.
- **Mong đợi/PASS.** lớp hợp lệ có đủ thông tin và lịch; nhập sai được báo và không tạo lớp sai. **FAIL.** thiếu học viên/lịch, tạo lớp sai hoặc báo thành công nhưng không tìm thấy. **Bằng chứng.** ảnh form, lỗi và chi tiết lớp.
- **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** xác thực UI không chứng minh transaction rollback khi DB lỗi; reviewer chạy pgTAP R05.

### M06 — R06 · Gửi tạo lớp và retry

Trong cùng tab và tài khoản, ngắt phản hồi tạo lớp sau khi máy chủ commit. Nạp lại trang D3 rồi nhập đúng nội dung gốc. Xác nhận cùng lớp. Khi thử nội dung khác trên yêu cầu đang chờ, kiểm tra xung đột. Dùng hộp xác nhận “Tạo yêu cầu mới” sau khi đối chiếu danh sách lớp và xác nhận hai yêu cầu có chủ ý độc lập.

- **Mục tiêu.** quan sát thao tác gửi thông thường không tạo lớp trùng. **Chuẩn bị.** A, tên mới `OA-Retry`, dữ liệu tổng hợp. **Bước.** điền như M05, bấm `Lưu lớp` một lần, chờ kết quả; trở lại danh sách và đếm lớp cùng tên. Nếu giao diện còn đang xử lý, không tạo lại qua form khác.
- **Mong đợi/PASS.** có đúng một lớp với dữ liệu đã nhập. **FAIL.** có nhiều lớp hoặc không có lớp dù báo thành công. **Bằng chứng.** ảnh danh sách và thời điểm gửi. **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** ca này không tạo tình huống commit thành công nhưng mất phản hồi, không kiểm cùng UUID hay fingerprint. Reviewer phải chạy harness R06 cho retry, đồng thời và rollback; reload/tab mới có giới hạn riêng.

### M07 — R07 · Bắt đầu buổi, QR và trạm

- **Mục tiêu.** mở trạm đúng buổi và kết thúc. **Chuẩn bị.** lớp A đã có lịch, app live trên cùng máy và camera. **Dữ liệu.** lớp `OA-NguoiLon`.
- **Bước.** mở chi tiết lớp, chọn `Bắt đầu buổi`. Trên app vào `Cá nhân` → `Mở chế độ trạm` → `Quét mã QR`. Dùng QR của đúng buổi hoặc nhập mã theo hướng dẫn, chọn số trạm, đặt PIN 4 chữ số và bấm `Bắt đầu căn chỉnh` để tới danh sách học viên. Thử đóng buổi trên Web bằng `Kết thúc buổi` sau khi đã ghi kết quả cần cho M03 và M08. Không lưu QR/PIN.
- **Mong đợi/PASS.** Ghi riêng handoff thủ công và backend sau khi có token hợp lệ. Final Polish đã xác minh D4 QR round-trip với Chromium/ZBar; manual PASS cho handoff khi D4 QR được quét và C1 nhận token đúng. Backend PASS khi trạm vào đúng lớp/roster và sau đóng buổi không mở thêm. **FAIL.** QR giải mã sai, sai lớp hoặc mở được trạm mới sau đóng. Reviewer có thể tiếp tục backend bằng token tổng hợp theo chuẩn bị, giữ riêng kết quả handoff. **Bằng chứng.** ảnh che mã/PIN, trình duyệt, tên lớp và giờ mở/đóng. Camera không hoạt động thì ghi BLOCKED cho quan sát thiết bị và ghi riêng kết quả source/automated.
- **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** expiry và mở/đóng đồng thời cần automated R07; thiết bị camera hoặc quét không sẵn là BLOCKED.

### M08 — R08 · Danh tính và lớp dưới 18

Ghép chỉ được giữa hồ sơ tạm chưa ghép và hồ sơ chính thức chưa ghép trong cùng lớp. Bỏ trống lý do phải bị từ chối. Kiểm tra UUID/nội dung/ngày lượt giữ nguyên, lý do và actor có trong audit. Thử giảng viên khác, khác lớp, nguồn/đích đã ghép và đổi đích cũ. Retry cùng UUID qua provenance chỉ được ACK khi nội dung gốc khớp; payload khác phải xung đột. Ở D2.1, lớp nháp chỉ xóa sau khi xác nhận. Lớp có buổi đang mở bị chặn. Lưu trữ lớp có kết quả rồi kiểm tra kết quả vẫn còn.

- **Mục tiêu.** quan sát lựa chọn học viên và giảm thiểu tên U18. **Chuẩn bị.** lớp A người lớn và `OA-U18`, mỗi lớp một buổi mở. **Dữ liệu.** An, Binh, `HS-01`, `HS-02` tổng hợp.
- **Bước.** mở trạm người lớn, chọn An, hoàn thành một lượt và đối chiếu web; lặp với Binh. Tạo lớp U18 bằng công tắc `Lớp có học viên dưới 18 tuổi`, kiểm các mã có sẵn, mở trạm và kiểm danh sách, kết quả, CSV lớp.
- **Mong đợi/PASS.** hai lượt gắn đúng từng người; U18 chỉ hiện/xuất mã, không có tên. **FAIL.** gắn nhầm người/buổi hoặc lộ tên U18. **Bằng chứng.** ảnh roster/kết quả và CSV giả.
- **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** UI không chứng minh `display_name IS NULL` tại DB hay bảo vệ các đường ghi đặc quyền. Reviewer kiểm R08 và dữ liệu DB tổng hợp. Heartbeat/import đặc quyền có thể còn tham chiếu nguồn đã ghép cùng lớp cho mục đích lịch sử; RPC lượt mới phải từ chối nguồn đó.

### M09 — R09 · Mất mạng, thử lại và buổi đã đóng

- **Mục tiêu.** quan sát hàng chờ trên cùng trạm và xử lý khi buổi đóng. **Chuẩn bị.** hai buổi thử riêng, trạm mở khi online, app đã tải đủ, camera hoạt động; dùng công cụ offline của trình duyệt cho tab trạm, giữ tab giảng viên online. **Dữ liệu.** An, Binh giả.
- **Bước.** trong buổi 1, chuyển tab trạm offline và làm một lượt An. Vào `Thoát trạm`, nhập PIN để tới màn còn lượt chưa gửi, ghi số chờ. Bật online và bấm `Thử gửi lại`. Nếu gặp backoff, đợi đến 60 giây rồi thử lại một lần. Kiểm Web đúng một lượt. Với buổi 2, offline làm lượt Binh, giữ tab và dữ liệu trạm. Dùng Web `Kết thúc buổi`, đưa trạm online và dùng cùng nút retry. Kiểm cả trạng thái chờ và Web.
- **Mong đợi/PASS.** buổi mở đồng bộ đúng một lượt; buổi đóng không âm thầm ghi lượt mới hoặc báo đã gửi khi không được xác nhận, mục chưa gửi được giữ để đối soát. **FAIL.** mất lượt, ghi sai buổi/người, lặp lượt hoặc báo thành công sai. Nếu không thể thấy/truy cập mục chờ sau đóng, ghi BLOCKED và chuyển reviewer; không xóa dữ liệu.
- **Bằng chứng.** ảnh trạng thái mạng/hàng chờ và số lượt web theo thời gian, không chụp token. **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** retry, ACK sai, mục lỗi riêng và backoff cần automated R09; M09b kiểm đường đối soát và không tiếp nhận lượt đến muộn.

### M09b — O05 · Đối soát lượt chờ trên thiết bị

- **Mục tiêu.** xác nhận D6 kiểm quyền lớp trước khi đọc queue, hiển thị rõ từng bản queue và không tự đổi/xóa lượt. **Chuẩn bị.** stack local thử nghiệm, hai lớp thuộc hai tài khoản khác nhau; trạm tổng hợp có queue offline cho lớp A; cùng trình duyệt/profile đã đăng nhập tài khoản A. Giữ nguyên storage cho đến khi reviewer ghi nhận kết quả.
- **Bước.** mở D6 lớp A, bấm “Kiểm tra dữ liệu trên thiết bị”; xác nhận màn hình chỉ hiện sau RPC kiểm quyền. Chọn từng bản IndexedDB/localStorage nếu có, nhập lý do và chạy đối soát. Ghi trạng thái mỗi lượt và số mục giữ riêng tại từng mirror. Thêm mục thử nghiệm xác định sai schema và mục không có classId, rồi kiểm mục hợp lệ còn đối soát được. Sau đó thử mở trực tiếp D6 của lớp B khi đang là tài khoản A; không tiếp tục nếu giao diện cho phép đọc queue. So số lượng queue và UUID trước/sau, rồi để reviewer kiểm audit DB tổng hợp.
- **Mong đợi/PASS.** chủ lớp hợp lệ thấy từng bản riêng, nhận nhãn khớp/chờ/mâu thuẫn/không xác minh được; queue và `turn_results` giữ nguyên; audit ghi người thực hiện, lý do và trạng thái. Tài khoản khác bị từ chối trước khi storage được đọc. **FAIL.** đọc storage trước gate, hai mirror bị gộp, lượt bị tạo/sửa/xóa, hoặc lớp khác được đọc.
- **Bằng chứng.** video/ảnh đã che dữ liệu định danh, UUID tổng hợp trước/sau, audit row tổng hợp và log trình duyệt không chứa token/PIN. **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** Thiết bị thật và chuyển gói giữa hai thiết bị vẫn chờ. Dùng fixture đã xác minh khi thử import. Không xóa queue để dọn ca test.

### M10 — R10 · Dữ liệu chờ sau tải lại

- **Mục tiêu.** quan sát lưu cục bộ qua reload. **Chuẩn bị.** buổi còn mở, trạm offline và một lượt chờ theo M09; cùng trình duyệt/profile. **Dữ liệu.** An giả.
- **Bước.** ghi số chờ, tải lại trang trạm khi offline; nếu được yêu cầu, mở lại cùng trạm/buổi sau khi online, chờ đồng bộ và đối chiếu web. Không xóa storage, cache, profile hoặc cài lại app.
- **Mong đợi/PASS.** lượt chờ vẫn có thể khôi phục và gửi đúng một lần; không báo đã lưu nếu mất dữ liệu. **FAIL.** lượt biến mất, bị đổi người/buổi hoặc bị nhân đôi. Nếu trang không tải được offline hoặc không mở lại được cùng buổi, BLOCKED, giữ storage cho reviewer.
- **Bằng chứng.** ảnh số chờ trước/sau reload và kết quả sau nối mạng. **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** không chứng minh IndexedDB commit/abort, eviction hoặc nhiều tab; reviewer chạy automated R10.

### M11 — R11 · Danh sách tại trạm

- **Mục tiêu.** quan sát roster đúng lớp và trạng thái. **Chuẩn bị.** M07, hai học viên người lớn, lớp U18; dữ liệu giả.
- **Bước.** mở trạm từng lớp, so danh sách với web, dùng `Tìm tên` tìm An; so các mã U18. Nếu đã làm M04, đối chiếu trạng thái phiếu hiển thị.
- **Mong đợi/PASS.** đủ học viên đúng lớp, tìm đúng và U18 chỉ hiện mã; trạng thái phù hợp dữ liệu giả. **FAIL.** thiếu, thừa, sai lớp hoặc lộ tên. **Bằng chứng.** ảnh hai danh sách đã che mã truy cập. **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** hai học viên không chứng minh 1.250 dòng, một RPC, tải đồng thời hay tốc độ; reviewer đối chiếu R11.

### M12 — R12 · Xuất CSV

Xác nhận nghiên cứu bị khóa mặc định. Dùng DB local tổng hợp riêng có cấu hình bật trong giao dịch kiểm thử và rollback để kiểm tra một snapshot, timestamp UTC, phạm vi, consent và quyền lớp khác. Với luyện tập, dùng hơn 1.000 dòng và gây lỗi request snapshot. D6 phải báo thất bại và không tải tệp một phần.

- **Mục tiêu.** đối chiếu nội dung xuất với lớp và phiếu giả. **Chuẩn bị.** các lượt M03/M08; dữ liệu tổng hợp. **Bước.** vào lớp → `Xuất`, bấm `Tải Excel cả lớp`, mở CSV bằng bảng tính và so học viên, ngày, kết quả; kiểm lớp U18 chỉ có mã. Nút nghiên cứu trên stack mặc định phải báo đang khóa. Reviewer đối chiếu snapshot bật trong transaction test với M04.
- **Mong đợi/PASS.** file mở được, dữ liệu khớp lượt và phiếu, U18 không có tên. **FAIL.** thiếu/sai dòng quan sát được, sai lớp, hoặc lộ tên. **Bằng chứng.** CSV giả và ảnh màn hình tương ứng. Nếu chưa có lượt/phiếu phù hợp, ghi BLOCKED cho phần đó.
- **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________
- **Giới hạn.** Reviewer đối chiếu kiểm thử 1.251 dòng và thay đổi đồng thời ở R12. Mỗi bản xuất mới lấy một snapshot. Lỗi request phải dừng tải file.

### M13 — R13 · Điều kiện sẵn sàng và quyết định

- **Mục tiêu.** Owner thấy rõ phạm vi chứng cứ trước quyết định. **Chuẩn bị.** kết quả M01–M12, log reviewer và ma trận. **Dữ liệu.** kết quả thử local tổng hợp.
- **Bước.** đối chiếu từng R01–R13 với [ma trận](OWNER_ACCEPTANCE_DECISION_MATRIX.md); yêu cầu reviewer xác minh ca BLOCKED, khóa, RLS, retry và CSV. Ghi các điều kiện còn thiếu về thiết bị thật, staging HTTPS, backup/restore, rollback release, consent/retention và y khoa trước Pilot.
- **Mong đợi/PASS.** mỗi mục có trạng thái, bằng chứng và giới hạn; các mục chưa chứng minh được ghi rõ, Owner tự quyết định. **FAIL.** coi fixture, SKIPPED, thao tác UI hay local là bằng chứng staging/Pilot, hoặc ẩn mục thiếu. **Bằng chứng.** ma trận đã điền và tham chiếu log. **Kết quả thực tế / PASS / FAIL / BLOCKED:** ____________________

Owner ghi quyết định riêng cho từng requirement trong ma trận: `ACCEPT`, `CONDITIONAL ACCEPT`, `REJECT` hoặc `DEFER`; với quyết định có điều kiện ghi người chịu trách nhiệm, hạn và bằng chứng cần bổ sung.
