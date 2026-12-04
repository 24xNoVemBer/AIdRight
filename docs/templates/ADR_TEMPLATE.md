# ADR-`<NNNN>`: `<Tiêu đề ngắn gọn của quyết định kiến trúc>`

> Lưu tại `docs/adr/<NNNN>-<slug>.md` (4 chữ số, ví dụ `0007-ten-quyet-dinh.md`) và cập nhật mục lục tại `docs/adr/README.md`. Luôn phân tách rõ `AS-IS` vs `REPORTED` và tách Rationale thành `EVIDENCED` vs `INFERRED` / `UNKNOWN`.

- **Status:** `PROPOSED` | `APPROVED` | `RECONSTRUCTED` · `AS-IS` | `PARTIAL` | `REPORTED — Codex Cloud` | `SUPERSEDED` | `DEPRECATED` | `UNKNOWN`
- **Date:** `YYYY-MM-DD`
- **Scope:** `<Các file / migration / phân hệ chịu ảnh hưởng>`

---

## Context

Mô tả bài toán kỹ thuật, ràng buộc sản phẩm/y khoa/quyền riêng tư (`under18`, zero media egress, consent, offline...) và lý do cần quyết định kiến trúc này.

---

## Decision

Phát biểu rõ ràng quyết định kiến trúc. Nếu là ADR tái dựng có chênh lệch giữa workspace và báo cáo ngoài, tách rõ 2 mục con:

### Đang thực thi (`AS-IS` tại `<commit hash>`)
- `...`

### Đề xuất / Đã báo cáo (`PROPOSED` hoặc `REPORTED — Codex Cloud`, nếu có)
- `...`

---

## Alternatives

1. **Phương án thay thế A:** Ưu điểm, nhược điểm và lý do không chọn.
2. **Phương án thay thế B:** Ưu điểm, nhược điểm và lý do không chọn.

---

## Rationale

### `EVIDENCED`
- Các cơ sở có bằng chứng trực tiếp trong source code, spec, kế hoạch hoặc quyết định Owner (kèm đường dẫn file & dòng).

### `INFERRED`
- Các suy luận kỹ thuật hợp lý rút ra từ cấu trúc hệ thống nhưng không có ghi chép gốc xác nhận tường minh.

### `UNKNOWN`
- Các điểm chưa đủ bằng chứng hoặc chưa có quyết định nghiệp vụ từ PO / Owner / Cố vấn y tế.

---

## Consequences

### Tích cực
- `...`

### Đánh đổi
- `...`

### Rủi ro còn tồn tại & Tác động bảo mật (`SECURITY.md`)
- Nêu rõ tác động lên RLS, khóa giao dịch, UUID idempotency, `under18`, consent, payload `<= 64 KB`, và khóa lưu trữ cục bộ (`first-aide-db`, `first-aide-app-*`, `first-aide-vision-v1`).

---

## Evidence

- `path/to/file:L10-L30` — mô tả ngắn gọn bằng chứng kiểm chứng trực tiếp từ source code.
- `docs/...` — tài liệu spec/plan/báo cáo liên quan.

---

## Open questions

1. **Owner / PO / Cố vấn y tế:** `<Quyết định chưa chốt cần phê duyệt trước khi thay đổi>`
2. **Kỹ thuật:** `<Điểm cần đo đạc hoặc kiểm chứng thêm>`
