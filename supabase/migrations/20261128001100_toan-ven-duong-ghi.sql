begin;

-- Giữ tập dữ liệu được kiểm tra cố định đến khi ràng buộc có hiệu lực.
lock table public.class_sessions, public.students, public.stations, public.turn_results
  in access exclusive mode;

do $$
declare
  v_station_student bigint;
  v_result_student bigint;
  v_result_station bigint;
  v_merge_target bigint;
begin
  select count(*) into v_station_student
  from public.stations st
  join public.class_sessions cs on cs.id = st.class_session_id
  join public.students s on s.id = st.current_student_id
  where s.class_id <> cs.class_id;

  select count(*) filter (where s.class_id <> cs.class_id),
         count(*) filter (where st.class_session_id <> tr.class_session_id)
  into v_result_student, v_result_station
  from public.turn_results tr
  join public.class_sessions cs on cs.id = tr.class_session_id
  join public.students s on s.id = tr.student_id
  left join public.stations st on st.id = tr.station_id;

  select count(*) into v_merge_target
  from public.students source
  join public.students target on target.id = source.merged_into
  where source.class_id <> target.class_id;

  if v_station_student + v_result_student + v_result_station + v_merge_target <> 0 then
    raise exception 'existing_class_relationship_mismatch'
      using errcode = '23503',
            detail = format('station_student=%s, result_student=%s, result_station=%s, merge_target=%s',
                            v_station_student, v_result_student, v_result_station, v_merge_target);
  end if;
end;
$$;

-- Giá trị lớp lặp lại được lấy từ buổi có sẵn, dùng chung cho cả hai khóa ngoại.
alter table public.stations add column class_id uuid;
alter table public.turn_results add column class_id uuid;

update public.stations st
set class_id = cs.class_id
from public.class_sessions cs
where cs.id = st.class_session_id;

update public.turn_results tr
set class_id = cs.class_id
from public.class_sessions cs
where cs.id = tr.class_session_id;

alter table public.class_sessions
  add constraint class_sessions_id_class_key unique (id, class_id);

alter table public.students
  add constraint students_id_class_key unique (id, class_id),
  drop constraint students_merged_into_fkey,
  add constraint students_merge_same_class_fkey
    foreign key (merged_into, class_id) references public.students (id, class_id)
    on delete set null (merged_into);

alter table public.stations
  alter column class_id set not null,
  add constraint stations_id_session_key unique (id, class_session_id),
  drop constraint stations_class_session_id_fkey,
  drop constraint stations_current_student_id_fkey,
  add constraint stations_session_class_fkey
    foreign key (class_session_id, class_id) references public.class_sessions (id, class_id) on delete cascade,
  add constraint stations_student_class_fkey
    foreign key (current_student_id, class_id) references public.students (id, class_id)
    on delete set null (current_student_id);

create index stations_current_student_id_idx on public.stations (current_student_id)
  where current_student_id is not null;

alter table public.turn_results
  alter column class_id set not null,
  drop constraint turn_results_class_session_id_fkey,
  drop constraint turn_results_station_id_fkey,
  drop constraint turn_results_student_id_fkey,
  add constraint turn_results_session_class_fkey
    foreign key (class_session_id, class_id) references public.class_sessions (id, class_id) on delete cascade,
  add constraint turn_results_station_session_fkey
    foreign key (station_id, class_session_id) references public.stations (id, class_session_id)
    on delete set null (station_id),
  add constraint turn_results_student_class_fkey
    foreign key (student_id, class_id) references public.students (id, class_id) on delete cascade;

-- Giữ hợp đồng INSERT của Edge, RPC và import cũ. Nếu bên ghi gửi class_id,
-- khóa ngoại vẫn xác minh giá trị đó khớp với buổi và học viên.
create function private.set_session_class_on_insert()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.class_id is null then
    select cs.class_id into new.class_id
    from public.class_sessions cs
    where cs.id = new.class_session_id;

    if not found then
      raise exception 'class_session_not_found' using errcode = '23503';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.set_session_class_on_insert() from public, anon, authenticated, service_role;

create trigger stations_set_session_class_on_insert
  before insert on public.stations
  for each row execute function private.set_session_class_on_insert();

create trigger turn_results_set_session_class_on_insert
  before insert on public.turn_results
  for each row execute function private.set_session_class_on_insert();

commit;
