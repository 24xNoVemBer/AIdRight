# AIdRight · Bàn giao UI V2 cho Han

**Trạng thái dự án `UI_READY_FOR_AI_INTEGRATION` · Frontend Feature Freeze.** Ngày 03/12/2026, Owner nghiệm thu UX/UI V2 và Functional Frontend trong phạm vi đã thống nhất tại `0aec7a28949ba266e1b228bf91043491b18f10fc`, từ `mvp-v2/core`, precache `283cbfb089cd`. Owner chấp nhận các mục DEFER và giới hạn kiểm thử đã ghi nhận.

Nhánh bàn giao `handoff/ui-v2-20261203` giữ nguyên baseline chạy được và thêm tài liệu. Han bắt đầu công việc tích hợp trên `feature/ai-integration-v2`. Freeze giữ nguyên bố cục, copy, điều hướng và hành vi đã nghiệm thu. Các đề xuất thay đổi hợp đồng UI, nghiệp vụ, an toàn hoặc Backend cần được duyệt trước.

## Đọc theo thứ tự

1. [Điểm nối AI, Engine và Frontend](AI_INTEGRATION_HANDOFF.md) để hiểu luồng, observation và quyền sở hữu.
2. [Chạy và kiểm thử](RUN_AND_TEST_GUIDE.md) để lấy nhánh, mở app, dùng fixture, Fake Vision và camera thật.
3. [Nhiệm vụ tích hợp](AI_INTEGRATION_TASKS.md) và [Giới hạn đã biết](KNOWN_LIMITATIONS.md) để lên thứ tự thực hiện.
4. [Báo cáo nghiệm thu UI](FINAL_UI_REPORT.md) và [Kiểm định Back](OWNER_BACK_NAVIGATION_REPORT.md) để giữ hành vi đã duyệt khi nối producer.

## Nền Backend

Preflight trên remote `backend/final-polish-20261129` xác nhận HEAD `7e5b360b931439e250e211bc9c5e42df3f217b59` là tổ tiên của baseline UI. Merge base là chính revision này. So hai đầu nhánh tại thời điểm fetch có 41 commit chỉ phía UI và 0 chỉ phía Backend. Cây `supabase/`, `web/shared/` và `web/instructor/` trùng nhau. Danh sách đối chiếu và các phép thử còn lại nằm ở [Nhiệm vụ tích hợp](AI_INTEGRATION_TASKS.md#baseline-backend-và-khoảng-trống-tích-hợp). Đây là đối chiếu Git/source. Tích hợp runtime và AI Evaluation thuộc mốc tiếp theo.

Đọc [quy tắc repository](../../../AGENTS.md), [kiến trúc](../../architecture/SYSTEM_OVERVIEW.md), [API contracts](../../architecture/API_CONTRACTS.md) và [chuẩn kiểm thử](../../engineering/TESTING.md) theo phần đang làm.
