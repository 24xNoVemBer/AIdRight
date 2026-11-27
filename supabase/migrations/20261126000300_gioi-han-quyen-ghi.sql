-- Gia cố quyền ghi mức bảng và cột (Đ1 Hardening — Batch 1)
-- 1. Thu hồi các quyền mức bảng nằm ngoài kiểm tra từng dòng của RLS (TRUNCATE, REFERENCES, TRIGGER)
--    đối với PUBLIC, anon và authenticated trên toàn bộ 8 bảng nghiệp vụ.
-- 2. Giới hạn quyền ghi của giảng viên (authenticated) trên bảng class_sessions:
--    chỉ cho phép INSERT đúng 3 cột lập lịch (class_id, kind, scheduled_on);
--    mọi chuyển đổi trạng thái / mã QR bắt buộc đi qua RPC kiểm tra chủ lớp.

revoke truncate, references, trigger on
  public.orgs,
  public.instructors,
  public.classes,
  public.students,
  public.class_sessions,
  public.stations,
  public.turn_results,
  public.consents
from public, anon, authenticated;

revoke insert, update, delete on public.class_sessions
from public, anon, authenticated;

grant insert (class_id, kind, scheduled_on) on public.class_sessions
to authenticated;

drop policy if exists class_sessions_all_own on public.class_sessions;

create policy class_sessions_select_own
  on public.class_sessions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.classes c
      where c.id = class_sessions.class_id
        and c.instructor_id = auth.uid()
    )
  );

create policy class_sessions_insert_own
  on public.class_sessions
  for insert
  to authenticated
  with check (
    status = 'chua-bat-dau'
    and started_at is null
    and ended_at is null
    and qr_token_hash is null
    and qr_expires_at is null
    and exists (
      select 1
      from public.classes c
      where c.id = class_sessions.class_id
        and c.instructor_id = auth.uid()
    )
  );
