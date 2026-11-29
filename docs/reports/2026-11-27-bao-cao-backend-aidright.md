# AIdRight · Báo cáo tổng hợp backend

**Ngày 27/11/2026 · Nhánh `handoff/20261127` · HEAD `19797a0`**

P0 đã được chủ dự án nghiệm thu. Phần kỹ thuật từ Đ3A đến Đ5 đã qua review độc lập và kiểm chứng trên Supabase local, đang chờ nghiệm thu cuối của chủ dự án. Đ6 đã có kế hoạch kiểm chứng Staging và Pilot. Thay đổi mã, migration, test và tài liệu hiện nằm trong working tree Cloud. GitHub và production vẫn ở trạng thái trước đợt làm việc. [Checkpoint P0](2026-11-27-codex-p0-runtime-checkpoint.md) · [Checkpoint Đ3A–Đ5](2026-11-27-backend-autonomous-checkpoint.md) · [Kế hoạch Đ6](../plans/2026-11-27-backend-d6-staging-pilot.md)

## 1. Những việc đã làm

| Giai đoạn | Vấn đề ban đầu | Kết quả bàn giao |
|---|---|---|
| **Đ1 / P0** | Kết quả gửi lại có thể thiếu thông tin buổi. Quyền DB, kiểm tra payload và khả năng lưu hàng đợi cần được xác minh trên Supabase local. | Kiểm tra payload ở Edge, gắn hàng đợi theo `sessionId`, đối chiếu cả buổi và học viên khi retry. Sửa kiểm tra pgTAP và precache. Migration `00550` thu hồi quyền gọi helper consent của `anon`. |
| **Đ2A · Đóng buổi** | Giảng viên có thể đóng buổi giữa lúc trạm kiểm tra trạng thái và ghi kết quả. | RPC ghi kết quả kiểm tra và ghi trong một giao dịch. Hai thứ tự tranh khóa được kiểm chứng. Nếu đóng buổi hoàn tất trước, lượt mới bị từ chối. |
| **Đ2B-mini / Đ2B · Consent** | Cờ nghiên cứu tính trước tại Edge có thể dùng trạng thái consent cũ. | Cả ghi kết quả, rút và nộp lại phiếu đồng bộ trên dòng học viên. DB đọc consent sau khi lấy khóa và tự tính `include_in_research`. Giữ hành vi lưu/xóa hiện tại làm baseline kỹ thuật. |
| **P0-mini · Phân quyền** | PostgreSQL 17 cấp quyền `MAINTAIN` ngoài nhu cầu của `anon` và `authenticated`. | Migration `00700` thu hồi quyền trên tám bảng nghiệp vụ. RLS, ACL khác, quyền của chủ bảng và `service_role` được kiểm tra. |
| **Đ3A / Đ3A-mini · Tạo lớp** | Lỗi giữa nhiều lệnh ghi có thể để lại lớp thiếu học viên hoặc lịch. Mất phản hồi sau commit có thể tạo lớp trùng khi thử lại. | `create_class_atomic` ghi cả ba bảng trong một giao dịch. Khóa yêu cầu theo giảng viên và UUID giúp trả lại đúng lớp khi thử lại cùng dữ liệu. Kiểm tra quyền chủ lớp, rollback và trường hợp hai lần gửi chồng nhau. Migrations `00600`, `00800`. |
| **Đ3B · Toàn vẹn học viên** | Mở trạm có thể xen với đóng buổi. Lượt đến sau khi ghép học viên tạm có thể gắn vào hồ sơ đã ghép. Đổi thuộc tính dưới 18 có thể tranh với ghi tên. | Dùng khóa chung khi mở trạm và kết thúc buổi, kiểm tra trạng thái ghép dưới khóa học viên, bảo vệ tên lớp dưới 18 và giới hạn cột định danh được phép ghi từ phía giảng viên. Migrations `01000`, `01050`. |
| **Đ4 · Đồng bộ offline** | Một mục lỗi có thể chặn cả hàng đợi. Lỗi đọc hoặc lưu có thể bị báo thành hàng đợi rỗng hoặc đã ghi thành công. | Giữ nguyên UUID, học viên và buổi gốc. Lỗi vĩnh viễn từng lượt được cách ly tại chỗ để lượt hợp lệ phía sau tiếp tục. Lỗi tạm thời có backoff. IndexedDB chỉ báo lưu sau commit. Hai bản queue cũ khác nhau được giữ lại. |
| **Đ5 · Roster và CSV** | Roster gọi riêng cho từng học viên. Xuất CSV một lần có thể dừng ở giới hạn 1.000 dòng. | Roster gọi một RPC dành cho Edge. CSV luyện tập và nghiên cứu đọc theo trang, giữ kiểm tra quyền trên từng lần gọi. Migration `00900` và Web API. |

Đã lưu sáu skill theo dự án, với SHA nguồn cố định. Khả năng nạp bằng đường dẫn trực tiếp đã được kiểm tra. Discovery tự động trong một phiên Cloud mới vẫn chưa được xác minh. [Bảng skill](../../.agents/skills/README.md)

## 2. Kết quả kiểm thử

| Kiểm chứng trên dữ liệu mẫu | Kết quả |
|---|---|
| PostgreSQL 17.12 và pgTAP | Phát lại đủ **13 migration** trên DB sạch. **216/216** assertion trên DB sạch và trên stack tích hợp. |
| Khóa và quyền bằng các script PostgreSQL | **16/16**. Gồm 7 kiểm tra Đ2A/Đ2B, 3 kiểm tra retry tạo lớp và 6 kiểm tra Đ3B. |
| PWA và Edge live | **95/95**, không bỏ qua. Suite hàng đợi tập trung đạt **27/27**. |
| Web giảng viên và Vision | **22/22** và **14/14**. |
| PostgREST live | Giả lập mất phản hồi sau commit, thử lại trả cùng ID lớp. Mỗi loại CSV có **1.250 dòng**, tài khoản giảng viên khác bị từ chối. |
| Roster 1.250 học viên | **1.005 → 1** request đến PostgREST, trung vị **856 → 16 ms**, số dòng trả về **1.000 → 1.250**. Đây là phép đo trên cùng stack local với dữ liệu tổng hợp. |

Docker trả mã 125 khi dựng thêm một stack Supabase đầy đủ. Việc phát lại migration và pgTAP chạy trên DB mới tạo từ `template0`. Edge và PostgREST live được kiểm chứng trên stack cô lập đã nâng lên `01050`. Báo cáo này đối chiếu log đã lưu và trạng thái workspace, dựa trên kết quả chạy của đợt triển khai. [Lệnh và bằng chứng](2026-11-27-backend-autonomous-checkpoint.md#regression-cuối-trên-postgresql-1712)

## 3. Vấn đề còn mở

| Vấn đề | Ảnh hưởng và điều kiện để xử lý tiếp |
|---|---|
| **Consent và retention (`POL-01`)** | Baseline hiện tại xóa các dòng đã được đánh dấu dùng cho nghiên cứu của học viên khi rút đồng ý. Cần chủ dự án và nhóm nghiên cứu quyết định cách giữ hồ sơ đào tạo, xử lý CSV đã xuất, cấp lại consent và mốc hiệu lực với lượt offline lịch sử, gồm chính sách cho học viên dưới 18. |
| **Xóa dây chuyền (`INV-05`)** | Các FK hiện tại có thể xóa kết quả khi xóa đối tượng cha như lớp, buổi hoặc học viên. Cần chốt quyền xóa, cùng trường hợp phải giữ hồ sơ đào tạo. |
| **Sửa danh tính sau đồng bộ (`BE-P1-02`)** | Đ3B từ chối lượt mới với học viên đã ghép. Thiết bị có thể còn giữ UUID và định danh cũ khi kết quả đã được chuyển theo luồng ghép tên tạm. Quy trình xác minh và chuyển kết quả đã đồng bộ vẫn cần quyết định nghiệp vụ. |
| **Toàn vẹn của các đường ghi đặc quyền (`INV-01`)** | RPC kiểm tra quan hệ buổi, trạm và học viên. Tầng bảng vẫn dùng các khóa ngoại riêng lẻ, nên việc ghi trực tiếp ngoài RPC cần kiểm soát quan hệ chéo ở đường ghi đó. |
| **Đối soát lượt offline (`BE-P1-01`, `INV-06`, `INV-09`)** | Lượt thuộc buổi đã đóng, mất token sau reload hoặc mất phản hồi trước khi đóng buổi có thể cần xác minh với giảng viên. Nếu IndexedDB và localStorage có hai bản cũ khác nhau, cả hai được giữ và hàng đợi báo chưa xác định. Chưa có quy trình nghiệp vụ để chọn bản đúng và xử lý các lượt đã cách ly. |
| **Giới hạn của retry tạo lớp** | Sau reload, cần gửi lại cùng dữ liệu trong cùng phiên tab và còn khóa trong `sessionStorage`. Khi storage bị chặn, khóa chỉ còn trong bộ nhớ của trang. |
| **Tính nhất quán khi xuất CSV** | Mỗi trang đọc một snapshot riêng. Nếu dữ liệu đổi trong lúc xuất, các dòng có thể dịch qua ranh giới trang. Kiểm thử 1.250 dòng dùng dữ liệu mẫu ổn định. |
| **Staging và Pilot** | Các kết quả hiện ở mức `Local Verified`. Còn các cổng kiểm chứng HTTPS, Auth/SMTP, restore dữ liệu Staging, iOS Safari và Android Chrome thật, cùng phần nghiệm thu quyền riêng tư và y khoa. |

Nguồn đối chiếu cho các mục còn mở. [Backlog](../BACKLOG.md) · [ADR hàng đợi offline](../adr/0006-offline-queue-strategy.md) · [Kế hoạch Đ6](../plans/2026-11-27-backend-d6-staging-pilot.md)

## 4. Bàn giao

- **Mã và test chính.** Migration đến `01050`, Edge Function trạm, API Web giảng viên, storage và hàng đợi PWA. Tài liệu hợp đồng và kiểm thử đã được đồng bộ. [Migrations](../../supabase/migrations/) · [Hợp đồng API](../architecture/API_CONTRACTS.md) · [Hướng dẫn kiểm thử](../engineering/TESTING.md)
- **Khôi phục.** Stash trước khi đổi nhánh vẫn còn. Bản sao kỹ thuật trước báo cáo lưu tại `/workspace/scratch/aidright-recovery-wip.eqCbaU`, gồm patch tracked, tar untracked và manifest SHA-256. Đã diễn tập phục hồi **112 tệp** và kiểm lại checksum. Bản sao nằm trong Cloud workspace. [Checkpoint khôi phục](2026-11-27-backend-autonomous-checkpoint.md#safe-recovery-sau-gián-đoạn-usage)
