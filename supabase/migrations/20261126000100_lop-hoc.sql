-- Lược đồ dữ liệu lớp học, học viên, buổi học, trạm, kết quả lượt tập và phiếu đồng ý (Đợt 1)
-- Hợp đồng dữ liệu: docs/plans/2026-11-26-backend-d1.md

create table public.orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

create table public.instructors (
  id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid not null references public.orgs(id),
  display_name text not null
);

create index instructors_org_id_idx on public.instructors (org_id);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.instructors(id),
  name text not null,
  kind text not null default 'thuong'
    check (kind in ('thuong', 'thi-diem-can-thiep', 'thi-diem-doi-chung')),
  under18 boolean not null default false,
  status text not null default 'open'
    check (status in ('open', 'done')),
  assigned_module text not null default 'cpr'
    check (assigned_module in ('cpr', 'cam-mau')),
  assigned_level smallint not null default 1
    check (assigned_level between 1 and 3),
  assigned_prop text,
  station_count smallint not null default 1
    check (station_count between 1 and 6),
  created_at timestamptz not null default now()
);

create index classes_instructor_id_idx on public.classes (instructor_id);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  code text not null,
  display_name text,
  is_temp boolean not null default false,
  merged_into uuid references public.students(id) on delete set null,
  constraint students_class_code_unique unique (class_id, code),
  constraint students_no_self_merge check (merged_into is null or merged_into <> id)
);

create index students_merged_into_idx
  on public.students (merged_into)
  where merged_into is not null;

create table public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  kind text not null
    check (kind in ('tap', 'kiem-tra-truoc', 'kiem-tra-sau', 'kiem-tra-sau-2-tuan')),
  scheduled_on date,
  status text not null default 'chua-bat-dau'
    check (status in ('chua-bat-dau', 'dang-dien-ra', 'da-xong')),
  started_at timestamptz,
  ended_at timestamptz,
  qr_token_hash text,
  qr_expires_at timestamptz
);

create index class_sessions_class_id_idx on public.class_sessions (class_id);

create unique index class_sessions_one_live_per_class_idx
  on public.class_sessions (class_id)
  where status = 'dang-dien-ra';

create index class_sessions_qr_token_hash_idx
  on public.class_sessions (qr_token_hash)
  where qr_token_hash is not null;

create table public.stations (
  id uuid primary key default gen_random_uuid(),
  class_session_id uuid not null references public.class_sessions(id) on delete cascade,
  number smallint not null check (number between 1 and 6),
  token_hash text not null,
  current_student_id uuid references public.students(id) on delete set null,
  pending_count integer not null default 0 check (pending_count >= 0),
  last_seen_at timestamptz,
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);

create index stations_class_session_id_idx on public.stations (class_session_id);
create index stations_token_hash_idx on public.stations (token_hash);

create unique index stations_active_number_per_session_idx
  on public.stations (class_session_id, number)
  where closed_at is null;

create table public.turn_results (
  id uuid primary key default gen_random_uuid(),
  class_session_id uuid not null references public.class_sessions(id) on delete cascade,
  station_id uuid references public.stations(id) on delete set null,
  student_id uuid not null references public.students(id) on delete cascade,
  is_test boolean not null default false,
  include_in_research boolean not null default false,
  module text not null check (module in ('cpr', 'cam-mau')),
  level smallint not null check (level between 1 and 3),
  outcome text not null check (outcome in ('pass', 'fail', 'interrupted')),
  recorded_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  payload jsonb not null default '{}'::jsonb
    check (octet_length(payload::text) <= 65536)
);

create index turn_results_class_session_id_idx on public.turn_results (class_session_id);
create index turn_results_student_id_idx on public.turn_results (student_id);
create index turn_results_station_id_idx
  on public.turn_results (station_id)
  where station_id is not null;

create table public.consents (
  student_id uuid primary key references public.students(id) on delete cascade,
  adult_on date,
  school_on date,
  parent_on date,
  withdrawn_at timestamptz
);

-- ============================================================================
-- Ràng buộc bảo vệ dữ liệu học viên dưới 18 tuổi: tuyệt đối không lưu display_name
-- ============================================================================
create or replace function public.enforce_under18_student_no_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.display_name is not null then
    if exists (
      select 1
      from public.classes c
      where c.id = new.class_id
        and c.under18
    ) then
      raise exception 'under18_name_forbidden'
        using errcode = 'check_violation',
              hint = 'Lớp dưới 18 tuổi chỉ lưu mã số, không lưu display_name.';
    end if;
  end if;
  return new;
end;
$$;

create trigger students_enforce_under18_no_name_trg
  before insert or update of class_id, display_name on public.students
  for each row
  execute function public.enforce_under18_student_no_name();

create or replace function public.enforce_under18_class_no_names()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.under18 then
    if exists (
      select 1
      from public.students s
      where s.class_id = new.id
        and s.display_name is not null
    ) then
      raise exception 'under18_name_forbidden'
        using errcode = 'check_violation',
              hint = 'Không thể bật under18 khi lớp đang có học viên mang display_name.';
    end if;
  end if;
  return new;
end;
$$;

create trigger classes_enforce_under18_no_names_trg
  before update of under18 on public.classes
  for each row
  execute function public.enforce_under18_class_no_names();

-- ============================================================================
-- Kiểm tra phiếu đồng ý nghiên cứu hợp lệ
-- ============================================================================
create or replace function public.has_research_consent(student_id uuid)
returns boolean
language sql
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.students s
    join public.classes cl on cl.id = s.class_id
    join public.consents co on co.student_id = s.id
    where s.id = has_research_consent.student_id
      and co.withdrawn_at is null
      and (
        (cl.under18 and co.school_on is not null and co.parent_on is not null)
        or (not cl.under18 and co.adult_on is not null)
      )
  );
$$;
