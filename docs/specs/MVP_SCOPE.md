# Phạm vi MVP — AIdRight (`MVP_SCOPE.md`)

**Cập nhật lần cuối:** 2026-11-27  
**Audit baseline source code:** Commit `668b7ce` (xem `docs/CURRENT_STATE.md` mục 0 để đối chiếu `Current HEAD` và `Working tree status`).  
**Nguồn sự thật gốc:**
- Định hướng sản phẩm hướng C: `docs/specs/2026-11-14-huong-c-design.md` (Han chọn hướng C 14/11; một số chi tiết đánh dấu đề xuất của Claude chờ duyệt).
- Thiết kế UI/UX MVP: `docs/specs/2026-11-14-ui-ux-mvp-design.md`.
- Kế hoạch Backend Đ1: `docs/plans/2026-11-26-backend-d1.md`.
- Figma MVP (`0R6q7yDNWMyeBdWrxbrrhP`, 3 trang: `71:2`, `71:3`, `71:6`).

> **Quy ước nhãn trạng thái:** `APPROVED` (đã chốt trong spec), `AS-IS` (đang triển khai trong baseline `668b7ce`), `PROPOSED` (đề xuất trong spec, chưa duyệt chính thức), `WAITING_OWNER_DECISION` (mâu thuẫn/chưa chốt phạm vi — agent không tự quyết), `PLANNED` (dự kiến sau).

---

## 1. Mục tiêu, Không làm & Phản mục tiêu (`APPROVED` trong Spec 14/11)

- **Mục tiêu cốt lõi:**
  - Giảm tỷ lệ mắc lỗi nguy hiểm khi sơ cứu so với học bằng video hoặc tờ rơi (chỉ số chính cho đợt thí điểm có nhóm đối chứng).
  - Giúp giảng viên lớp đông biết từng học viên sai ở đâu và xuất **bản ghi luyện tập** (hỗ trợ hồ sơ Thông tư 19/2016/TT-BYT).
  - Hỗ trợ 3 nhóm người dùng rõ ràng: Người tự tập (A–B), Học viên tại trạm lớp học (C), Giảng viên (D).
- **Không làm (ít nhất đến hết MVP):**
  - Không dùng trong cấp cứu thật (có nút gọi 115 kèm hộp xác nhận trên Trang chủ).
  - Không đo độ sâu ép tim hay thể tích thổi (camera và gối không đo được — `depth` luôn là `"chưa đo"`).
  - Không cấp chứng chỉ sơ cứu (chỉ xuất `"bản ghi luyện tập"`).
  - Không có màn tự đăng ký cho giảng viên (tài khoản do đội tạo tay cho đơn vị thí điểm).
- **Phản mục tiêu (coi là thất bại nếu xảy ra dù kỹ thuật chạy đúng):**
  - Chấm `"đạt"` khi học viên vẫn còn lỗi nguy hiểm.
  - Gây hiểu lầm khiến người tập ép tim/ép bụng thật lên người sống.
  - Video/ảnh của người tập (đặc biệt học sinh dưới 18 tuổi) rời khỏi thiết bị.
  - Bài kiểm tra nghiên cứu dạy/gợi ý người làm bài làm sai lệch số liệu thí điểm.

---

## 2. Bản đồ Phạm vi Đ1 vs Đ2 vs Sau MVP

| Hạng mục | Đợt 1 — Đ1 (Trước thí điểm) | Đợt 2 — Đ2 (Sau thí điểm) | Sau MVP |
|---|---|---|---|
| **Module sơ cứu** | Module 1: **CPR** (người lớn, trẻ em, đuối nước). Module 2: **Cầm máu bằng ép trực tiếp**, không chấm bằng camera ở Đ1: bài tập có hướng dẫn, đo giữ ép và số lần nhấc tay bằng cảm ứng màn hình; trạm lớp học chỉ chạy CPR ([ADR-0007](../adr/0007-cam-mau-khong-dung-ai-d1.md)) (`AS-IS` UI/backend hỗ trợ `cpr`, `cam-mau`). | Hoàn thiện sau phản hồi thí điểm. | CPR nhũ nhi; Tư thế nằm nghiêng an toàn (gồm co giật); Hóc dị vật; Rắn cắn; Tai nạn giao thông; Đột quỵ (Owner thêm 04/12, chưa có spec). |
| **Luồng học 3 cấp** | Cấp 1 (từng kỹ năng), Cấp 2 (quy trình có nhắc), Cấp 3 (tình huống không nhắc, chấm điểm). Lưu cục bộ trên thiết bị cho tự tập (`AS-IS`). | Nhắc ôn lại định kỳ 2–4 tuần. | — |
| **App tự tập (Khu A–B)** | A0–A3 (chào, quyền camera, Trang chủ người mới & đang học, Tiến độ, Cá nhân), A1 (module & kỹ năng), B1–B7 (chọn đạo cụ, đặt máy, xoay ngang, căn chỉnh, đếm ngược, phiên tập, kết quả) — `AS-IS`. | Trang chủ trạng thái `"đến hạn ôn"` (`PLANNED`). | — |
| **Chế độ trạm (Khu C)** | C1–C6: quét/nhập QR lớp, thiết lập trạm + PIN giảng viên, chọn tên / tạo tên tạm, phiên tập & bài kiểm tra (`C5t` ẩn điểm), hàng đợi offline cơ bản, đổi người làm lượt khi chưa đồng bộ (`AS-IS` baseline Đ1). | Xem mục **Điểm mâu thuẫn phạm vi chờ Owner chốt** bên dưới. | — |
| **Web giảng viên (Khu D)** | D0 (đăng nhập, quên mật khẩu), D2 / D2.1 (danh sách & chi tiết lớp), D3 (tạo lớp thường / thí điểm can thiệp / đối chứng, cờ `under18`), D4 (buổi học trực tiếp, QR 10 phút, ghép tên tạm), D5 (chi tiết học viên), D6 (xuất CSV bản ghi luyện tập & nghiên cứu giả danh), D8 (phiếu đồng ý) — `AS-IS`. | Tổng quan đa lớp, Ôn lại, Quản lý Tổ chức / đa đơn vị (`PLANNED`). | — |
| **Backend & Dữ liệu** | Chỉ phục vụ Khu C & Khu D trên Supabase (PostgreSQL + Auth + Edge Function `station`). Khu A–B tự tập không lên server (`AS-IS`). | Mở rộng theo nhu cầu vận hành sau thí điểm (`PLANNED`). | — |

> [!IMPORTANT]
> **Điểm mâu thuẫn phạm vi cần Owner chốt (`WAITING_OWNER_DECISION` — KHÔNG tự đổi MVP scope):**
> Hai hạng mục **(1) Đối soát hàng đợi offline (`BE-P1-01`)** (xử lý lượt buổi đã đóng, mục thiếu `sessionId`, lỗi 4xx chặn hàng đợi) và **(2) Đổi danh tính học viên phía server sau khi lượt đã đồng bộ (`BE-P1-02`, `"Không phải tôi"` ở C5/C5t)** hiện có độ vênh mốc triển khai giữa các tài liệu lịch sử:
> - Báo cáo Codex Đ1 Hardening & Đ2A ghi nhận đây là các việc cần thiết kế ở đợt tiếp theo; trong `docs/BACKLOG.md` ban đầu xếp vào nhóm **P1 (trước Pilot)**, trong khi bảng MVP cũ xếp vào **Đ2 (sau Pilot)**.
> - **Owner cần quyết định tường minh** hai hạng mục này là **bắt buộc trước Pilot (`Pilot-ready`)** hay **hoãn sang Đ2 sau Pilot** (kèm quy trình xử lý tay nếu hoãn).

---

## 3. Ranh giới Kỹ thuật & Ranh giới AI của Đ1 (`AS-IS` tại `668b7ce`)

- **Chế độ API kép & Giao thức:** Cả App (`web/app/`) và Web giảng viên (`web/instructor/`) chạy mặc định ở chế độ `fixtures` và chuyển sang `live` khi có `?api=live` hoặc `localStorage["aidright.api"] === "live"` (`web/shared/api-config.js:90-103`). Local `AS-IS` chạy qua **HTTP localhost** (`http://127.0.0.1:54321`); Staging/Production bắt buộc **HTTPS** (`OPS-01`, `OPS-03`).
- **Thị giác máy tính & Ranh giới AI (`web/vision/`):** Chạy hoàn toàn trên trình duyệt; chi tiết phân tách **AI tự đo vs tự xác nhận vs giảng viên xác nhận vs chỉ số chưa đo được (`depth = "chưa đo"`) vs trường hợp AI không đủ bằng chứng** xem tại `docs/specs/BUSINESS_RULES.md` mục 5; phân tách **Software Testing vs AI Evaluation** xem tại `docs/engineering/TESTING.md` mục 5.
- **Tài khoản & Thiết bị:** Học viên không có tài khoản; máy trạm không có tài khoản Supabase Auth (dùng QR → Bearer `stationToken` qua Edge Function `station`).
