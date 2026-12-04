# AIdRight · Kiểm định Back và chuyển module

Owner tái hiện lỗi tại `3f8944e`, sau đó trực tiếp xác nhận bản sửa `0aec7a2` với precache `283cbfb089cd`. Commit gồm 22 tệp app và test liên quan, diff khớp từng byte với ứng viên đã kiểm thử.

| Lỗi | Kết quả trước sửa | Hành vi đã nghiệm thu |
| --- | --- | --- |
| BACK-01 · Module và phần chuẩn bị | Results Back về B2. Back trên B2/B1 lặp giữa hai màn. | R04 sau phiên → đúng Module → Trang chủ. B2 → B1 → thẻ kỹ năng hoặc bước phù hợp theo cấp. |
| BACK-02 · Tóm tắt và chi tiết | Xoay dọc tạo thêm mục chi tiết, Back về tóm tắt rồi lại tự mở chi tiết. | Chi tiết thay tóm tắt trong cùng mục, giữ Result ID. |
| BACK-03 · Thử loa B2 | Callback đến muộn kéo người dùng sang B3 sau khi Back về B1. | B2 bỏ callback muộn khi đã rời màn. |
| BACK-04 · Camera sau End | Track dùng lại từ B4 còn live ở R04. | Stream giữ nguyên qua C05, đóng ở End. Browser Back/Forward qua kết quả không mở lại camera. |
| BACK-05 · Camera bị từ chối | Trang quyền camera nằm sau B4, Browser Back làm B4 xin quyền lại và lặp. | Trạng thái quyền thay B4 trong lịch sử, Browser Back về B2. |

History Back giữ module filter sau reload. Browser Forward mở chính ID đã chọn. Kết quả thiếu về History. B6 Browser Back mở C05 trong cùng instance. Bấm Back/End lặp không tạo bản ghi trùng. Nút Tập lại mở luồng chuẩn bị chủ động trước phiên mới. [Router](../../../web/app/js/core/router.js) · [Session view](../../../web/app/js/screens/goi4/session-view.js) · [Test hồi quy](../../../web/app/test/fac-nav-history.test.mjs) · [Test exact Result ID](../../../web/app/test/m23-result-id.test.mjs).

Chrome mô phỏng đã đi Home → CPR → Practice → C05 → Kết thúc → R04 → Module → Home → Cầm máu và chiều ngược lại. CPR dùng Fake Vision. Cầm máu dùng camera tổng hợp. Test so cùng instance, track, elapsed khi pause, Result ID, số bản ghi, bộ lọc và lịch sử. Thiết bị, audio và camera thật nằm ngoài lượt xác minh này.
