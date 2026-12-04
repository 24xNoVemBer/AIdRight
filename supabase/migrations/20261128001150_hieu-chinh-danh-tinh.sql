begin;

lock table public.students in access exclusive mode;

do $$
declare
  v_invalid_merge bigint;
begin
  select count(*) into v_invalid_merge
  from public.students source
  join public.students target on target.id = source.merged_into
  where not source.is_temp or target.is_temp or target.merged_into is not null;

  if v_invalid_merge <> 0 then
    raise exception 'existing_invalid_student_merge'
      using errcode = '23514', detail = format('invalid_merge=%s', v_invalid_merge);
  end if;
end;
$$;

-- Mọi liên kết đều đi từ hồ sơ tạm sang hồ sơ chính thức cùng lớp.
-- Đích chính thức không có merged_into nên không thể hình thành chuỗi ghép.
alter table public.students
  add column merge_target_is_temp boolean generated always as (false) stored,
  add constraint students_merged_source_is_temp check (merged_into is null or is_temp),
  add constraint students_id_class_temp_key unique (id, class_id, is_temp),
  drop constraint students_merge_same_class_fkey,
  add constraint students_merge_official_target_fkey
    foreign key (merged_into, class_id, merge_target_is_temp)
    references public.students (id, class_id, is_temp);

-- Các đường ghi Edge/import vẫn tạo và sửa roster, nhưng chỉ RPC có thể thiết lập liên kết ghép.
revoke insert, update on table public.students from service_role;
grant insert (id, class_id, code, display_name, is_temp),
      update (id, class_id, code, display_name, is_temp)
on table public.students to service_role;

create table private.student_identity_corrections (
  source_student_id uuid not null,
  target_student_id uuid not null,
  class_id uuid not null references public.classes (id) on delete cascade,
  actor_id uuid not null,
  reason text not null,
  corrected_at timestamptz not null default clock_timestamp(),
  primary key (source_student_id, class_id),
  check (source_student_id <> target_student_id),
  constraint student_identity_corrections_reason_length check (char_length(reason) between 1 and 200),
  foreign key (source_student_id, class_id) references public.students (id, class_id) on delete cascade,
  foreign key (target_student_id, class_id) references public.students (id, class_id) on delete cascade
);

create index student_identity_corrections_target_idx
  on private.student_identity_corrections (target_student_id, class_id);
create index student_identity_corrections_class_idx
  on private.student_identity_corrections (class_id);

alter table public.turn_results
  add constraint turn_results_id_class_key unique (id, class_id);

create table private.student_identity_correction_results (
  result_id uuid primary key,
  source_student_id uuid not null,
  class_id uuid not null,
  foreign key (result_id, class_id) references public.turn_results (id, class_id) on delete cascade,
  foreign key (source_student_id, class_id)
    references private.student_identity_corrections (source_student_id, class_id) on delete cascade
);

create index student_identity_correction_results_source_idx
  on private.student_identity_correction_results (source_student_id, class_id);

alter table private.student_identity_corrections enable row level security;
alter table private.student_identity_correction_results enable row level security;
revoke all on table private.student_identity_corrections, private.student_identity_correction_results
  from public, anon, authenticated, service_role;

create or replace function public.resolve_temp_student(p_temp_id uuid, p_target_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_class_id uuid;
  v_class_kind text;
  v_locked_students bigint;
  v_temp_is_temp boolean;
  v_temp_merged_into uuid;
  v_target_is_temp boolean;
  v_reason text;
  v_keep_research boolean;
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select c.id, c.kind into v_class_id, v_class_kind
  from public.classes c
  join public.students s on s.class_id = c.id
  where s.id = p_temp_id and c.instructor_id = v_uid
  for share of c;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if p_temp_id = p_target_id then
    raise exception 'invalid_merge' using errcode = '22023';
  end if;

  -- Khóa nhất quán cùng điểm đồng bộ với record_station_result và hai RPC consent.
  perform s.id from public.students s
  where s.id in (p_temp_id, p_target_id) and s.class_id = v_class_id
  order by s.id
  for update;
  get diagnostics v_locked_students = row_count;

  if v_locked_students <> 2 then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  v_reason := pg_catalog.regexp_replace(p_reason, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  if v_reason is null or v_reason = '' then
    raise exception 'merge_reason_required' using errcode = '22023';
  end if;
  if pg_catalog.char_length(v_reason) > 200 then
    raise exception 'merge_reason_too_long' using errcode = '22023';
  end if;

  select s.is_temp, s.merged_into into v_temp_is_temp, v_temp_merged_into
  from public.students s where s.id = p_temp_id;
  select s.is_temp into v_target_is_temp
  from public.students s where s.id = p_target_id;

  if v_temp_merged_into = p_target_id and exists (
    select 1 from private.student_identity_corrections correction
    where correction.source_student_id = p_temp_id and correction.class_id = v_class_id
      and correction.target_student_id = p_target_id
  ) then
    return;
  end if;

  if not v_temp_is_temp or v_temp_merged_into is not null or v_target_is_temp then
    raise exception 'invalid_merge' using errcode = '22023';
  end if;

  -- Đọc consent bằng snapshot mới sau khi đợi khóa. Không bật cờ đã tắt của lượt cũ.
  select v_class_kind <> 'thuong'
    and public.has_research_consent(p_temp_id)
    and public.has_research_consent(p_target_id)
  into v_keep_research;

  insert into private.student_identity_corrections (source_student_id, target_student_id, class_id, actor_id, reason)
  values (p_temp_id, p_target_id, v_class_id, v_uid, v_reason);

  with moved_results as (
    update public.turn_results tr
    set student_id = p_target_id,
        include_in_research = tr.include_in_research and v_keep_research
    where tr.student_id = p_temp_id
    returning tr.id, tr.class_id
  )
  insert into private.student_identity_correction_results (result_id, source_student_id, class_id)
  select id, p_temp_id, class_id from moved_results;

  update public.stations st set current_student_id = p_target_id
  where st.current_student_id = p_temp_id;

  update public.students s set merged_into = p_target_id
  where s.id = p_temp_id;
end;
$$;

revoke all on function public.resolve_temp_student(uuid, uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.resolve_temp_student(uuid, uuid, text) to authenticated;

-- Lời gọi từ bản Web cũ được kiểm tra quyền và trả lỗi thiếu lý do khi hợp lệ.
create or replace function public.resolve_temp_student(p_temp_id uuid, p_target_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  select public.resolve_temp_student(p_temp_id, p_target_id, null::text);
$$;

revoke all on function public.resolve_temp_student(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.resolve_temp_student(uuid, uuid) to authenticated;

commit;
