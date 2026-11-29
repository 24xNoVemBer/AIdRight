begin;

lock table public.students, public.stations, public.turn_results in access exclusive mode;

do $$
declare
  v_stations bigint;
  v_results bigint;
begin
  select count(*) into v_stations
  from public.stations st join public.students s on s.id = st.current_student_id
  where s.merged_into is not null;

  select count(*) into v_results
  from public.turn_results tr join public.students s on s.id = tr.student_id
  where s.merged_into is not null;

  if v_stations + v_results > 0 then
    raise exception 'existing_merged_student_references'
      using errcode = '23503', detail = format('stations=%s, results=%s', v_stations, v_results);
  end if;
end;
$$;

-- Provenance vẫn dùng id gốc. Chỉ trạm và chủ thể kết quả dùng khóa hoạt động.
alter table public.students
  add column active_student_id uuid generated always as (
    case when merged_into is null then id end
  ) stored,
  add constraint students_active_id_class_key unique (active_student_id, class_id);

alter table public.stations
  drop constraint stations_student_class_fkey,
  add constraint stations_student_class_fkey
    foreign key (current_student_id, class_id) references public.students (active_student_id, class_id)
    on delete set null (current_student_id);

alter table public.turn_results
  drop constraint turn_results_student_class_fkey,
  add constraint turn_results_student_class_fkey
    foreign key (student_id, class_id) references public.students (active_student_id, class_id)
    on delete restrict;

-- Các đường DML trực tiếp có thể đã giữ khóa trạm/kết quả khi vào trigger.
-- Báo lỗi thử lại nếu học viên đang bị khóa để tránh chu trình với thao tác ghép.
create function private.lock_active_student_reference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
begin
  if tg_table_name = 'stations' then
    v_student_id := new.current_student_id;
  else
    v_student_id := new.student_id;
  end if;

  if v_student_id is not null then
    perform 1 from public.students s
    where s.active_student_id = v_student_id and s.class_id = new.class_id
    for key share nowait;

    if not found then
      raise exception 'inactive_student_reference' using errcode = '23503';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.lock_active_student_reference() from public, anon, authenticated, service_role;

-- Trigger verify chạy sau trigger set_session_class_on_insert.
create trigger stations_verify_active_student
  before insert or update of current_student_id, class_id on public.stations
  for each row execute function private.lock_active_student_reference();

create trigger turn_results_verify_active_student
  before insert or update of student_id, class_id on public.turn_results
  for each row execute function private.lock_active_student_reference();

create function public.station_heartbeat_atomic(
  p_session_id uuid,
  p_station_id uuid,
  p_student_id uuid,
  p_pending_count integer
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_class_id uuid;
begin
  select cs.class_id into v_class_id
  from public.class_sessions cs
  where cs.id = p_session_id and cs.status = 'dang-dien-ra'
  for share;

  if not found then
    raise exception 'station_closed' using errcode = 'P0001';
  end if;

  if p_student_id is not null then
    perform 1 from public.students s
    where s.active_student_id = p_student_id and s.class_id = v_class_id
    for key share;

    if not found then
      raise exception 'invalid_student_id' using errcode = '22023';
    end if;
  end if;

  update public.stations st
  set current_student_id = p_student_id,
      pending_count = p_pending_count,
      last_seen_at = pg_catalog.clock_timestamp()
  where st.id = p_station_id and st.class_session_id = p_session_id and st.closed_at is null;

  if not found then
    raise exception 'station_closed' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.station_heartbeat_atomic(uuid, uuid, uuid, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.station_heartbeat_atomic(uuid, uuid, uuid, integer)
  to service_role;

commit;
