-- Chính sách phân quyền mức dòng (RLS) cho cả 8 bảng
-- Hợp đồng dữ liệu: docs/plans/2026-11-26-backend-d1.md

alter table public.orgs enable row level security;
alter table public.instructors enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.class_sessions enable row level security;
alter table public.stations enable row level security;
alter table public.turn_results enable row level security;
alter table public.consents enable row level security;

-- Khoá quyền ghi ở mức bảng cho anon và các bảng chỉ đọc đối với authenticated
-- (Giữ quyền SELECT ở mức bảng để RLS trả về 0 dòng cho anon thay vì lỗi quyền bảng)
revoke insert, update, delete, truncate on
  public.orgs,
  public.instructors,
  public.classes,
  public.students,
  public.class_sessions,
  public.stations,
  public.turn_results,
  public.consents
from anon;

revoke insert, update, delete, truncate on
  public.orgs,
  public.instructors,
  public.stations,
  public.turn_results
from authenticated;

revoke all on function public.has_research_consent(uuid) from public;
grant execute on function public.has_research_consent(uuid) to authenticated, service_role;

-- 1. orgs: giảng viên chỉ đọc được đơn vị của chính mình
create policy orgs_select_own
  on public.orgs
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.instructors i
      where i.id = auth.uid()
        and i.org_id = orgs.id
    )
  );

-- 2. instructors: giảng viên chỉ đọc được hồ sơ của chính mình
create policy instructors_select_own
  on public.instructors
  for select
  to authenticated
  using (id = auth.uid());

-- 3. classes: giảng viên đọc/ghi các lớp có instructor_id = auth.uid()
create policy classes_all_own
  on public.classes
  for all
  to authenticated
  using (instructor_id = auth.uid())
  with check (instructor_id = auth.uid());

-- 4. students: giảng viên đọc/ghi học viên thuộc lớp của mình
create policy students_all_own
  on public.students
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.classes c
      where c.id = students.class_id
        and c.instructor_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.classes c
      where c.id = students.class_id
        and c.instructor_id = auth.uid()
    )
  );

-- 5. class_sessions: giảng viên đọc/ghi buổi học thuộc lớp của mình
create policy class_sessions_all_own
  on public.class_sessions
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.classes c
      where c.id = class_sessions.class_id
        and c.instructor_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.classes c
      where c.id = class_sessions.class_id
        and c.instructor_id = auth.uid()
    )
  );

-- 6. consents: giảng viên đọc/ghi phiếu đồng ý học viên thuộc lớp của mình
create policy consents_all_own
  on public.consents
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.students s
      join public.classes c on c.id = s.class_id
      where s.id = consents.student_id
        and c.instructor_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.students s
      join public.classes c on c.id = s.class_id
      where s.id = consents.student_id
        and c.instructor_id = auth.uid()
    )
  );

-- 7. stations: giảng viên chỉ đọc trạm thuộc lớp của mình (chỉ service_role được ghi)
create policy stations_select_own
  on public.stations
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.class_sessions cs
      join public.classes c on c.id = cs.class_id
      where cs.id = stations.class_session_id
        and c.instructor_id = auth.uid()
    )
  );

-- 8. turn_results: giảng viên chỉ đọc kết quả lượt tập thuộc lớp của mình (chỉ service_role được ghi)
create policy turn_results_select_own
  on public.turn_results
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.class_sessions cs
      join public.classes c on c.id = cs.class_id
      where cs.id = turn_results.class_session_id
        and c.instructor_id = auth.uid()
    )
  );
