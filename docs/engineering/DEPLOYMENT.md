# Deploy web demo lên Cloudflare

Link demo: https://floral-boat-0416.lqv15112007.workers.dev/app/

Workflow `.github/workflows/deploy.yml` tự chạy:

- **Mở hoặc cập nhật PR vào `main`:** chạy `npm run test:all`, kiểm tra `web/app/precache.json` và thử đóng gói. Không deploy.
- **`main` thay đổi:** chạy lại các bước trên. Qua hết mới deploy thư mục `web/` rồi so `app/precache.json` trên link với commit và mở thử trang app, trang giảng viên. Test lỗi thì link giữ nguyên bản cũ.

Đây là bản demo, không phải Staging hay Production theo `DEFINITION_OF_DONE.md`. Workflow không động tới Supabase (migration, Edge Function).

## Cài đặt một lần

Cần quyền vào tài khoản Cloudflare đang giữ Worker `floral-boat-0416`.

1. Cloudflare: tạo API token bằng mẫu **Edit Cloudflare Workers**, chỉ chọn đúng tài khoản đó. Chép thêm **Account ID**.
2. GitHub: vào **Settings → Secrets and variables → Actions → New repository secret**, tạo hai secret:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`

Không ghi token vào repo, log hay ảnh chụp.

## Deploy lại hoặc quay về bản cũ

- **Deploy lại:** GitHub → **Actions → Kiểm thử và deploy web → Run workflow**, chọn `main`.
- **Quay về bản cũ:** Cloudflare → Worker `floral-boat-0416` → **Deployments** → chọn bản cũ → **Rollback**. Sau đó revert commit lỗi trên `main`, nếu không lần deploy sau sẽ đưa lỗi trở lại.

Nếu test báo `precache.json` đã cũ, chạy `node web/app/tools/precache.mjs` rồi commit file đó.
