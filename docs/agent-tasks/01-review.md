# Review việc 01: kế hoạch UI Đ1 (Claude, 18/11)

Kết luận: **đạt về hướng đi, cần sửa 7 điểm** rồi mới giao Gói 0.

- Đồng ý chọn PWA. Han sẽ là người chốt cuối.
- Đồng ý dùng token hi-fi chốt (việc 04, Han duyệt 18/11).

## Phải sửa trong `docs/plans/ui-d1-plan.md`

1. **Ghi đúng nguồn token.**
   - Token lấy từ `design/hifi/final/` trên nhánh `ui/hifi-final`. Không dùng đường dẫn tuyệt đối sang worktree khác.
   - Thêm vào Gói 0: "bắt đầu từ nhánh đã gộp `ui/hifi-final`".
2. **Bỏ các lý do tương phản sai ở mục 3.1.** Số đo thật của giá trị Figma gốc:
   - chữ trắng trên `#1F5FD1` đạt 5.81:1, không phải 4.6;
   - `#5B636D` trên `#F8F7F4` đạt 5.68:1;
   - `#AEB6C2` trên `#12171D` đạt 8.81:1.

   Ghi lý do đổi là "theo hi-fi chốt (việc 04)". Không ghi là để "sửa lỗi tương phản".
3. **`Session/StatusBand`** chỉ dùng cho **cảnh báo**: nhịp chậm/nhanh, tay rời ngực, nhấc tay, máy nóng.
   - Bỏ các trạng thái `measuring` và `ok` khỏi chỗ dùng trên B6.
   - Lỗi nguy hiểm dùng `Session/DangerOverlay`, không dùng dải.
4. **Phụ thuộc giữa các gói.**
   - Gói 4 (HUD B6) **không** phụ thuộc Gói 3. Hai gói chỉ cần Gói 0, để 2 gói này chạy song song.
   - Gói 6 vẫn phụ thuộc Gói 4.
   - Vẽ lại sơ đồ cho khớp.
5. **Khoảng đệm đáy Trang chủ:** spec ghi khoảng 84. Nếu hi-fi chốt dùng 88 thì ghi rõ là theo hi-fi; nếu không thì dùng 84.
6. **Câu "đã kiểm chứng chạy ổn định trên Safari iOS (13/11)":** dẫn nguồn (file, commit hoặc log). Nếu không có nguồn thì đổi thành "chưa kiểm chứng" và đưa vào mục rủi ro.
7. **Component `Switch`** đang được dùng ở A3.1 nhưng chưa có trong mục 4. Thêm vào, hoặc ghi là dùng `<input type="checkbox">` theo hi-fi.

## Không cần sửa

- Câu hỏi 4 và 5 ở mục 7 đã chốt theo AGENTS.md. Giữ nguyên.
- Trang chủ làm 2 trạng thái ở Đ1 là đúng, vì trạng thái "đến hạn ôn" thuộc Đ2.

## Khi xong

- Commit lên `ui/plan-d1` với thông điệp "Kế hoạch UI Đ1: sửa theo review".
- Không push.
- Trả lời ngắn: đã sửa những điểm nào.
