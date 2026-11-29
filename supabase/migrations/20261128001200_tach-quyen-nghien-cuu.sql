begin;

-- Rút quyền nghiên cứu trong cùng giao dịch với ghi lượt qua khóa students.
create or replace function public.withdraw_consent(p_student_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  perform 1
  from public.students s
  join public.classes c on c.id = s.class_id
  where s.id = p_student_id
    and c.instructor_id = v_uid
  for update of s;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  insert into public.consents (student_id, withdrawn_at)
  values (p_student_id, now())
  on conflict (student_id) do update
    set withdrawn_at = excluded.withdrawn_at;

  -- Khóa các lượt theo UUID để hai lần rút nguồn/đích có thứ tự nhất quán.
  with affected as (
    select tr.id
    from public.turn_results tr
    where tr.include_in_research
      and (tr.student_id = p_student_id or exists (
        select 1 from private.student_identity_correction_results provenance
        where provenance.result_id = tr.id
          and provenance.source_student_id = p_student_id
      ))
    order by tr.id
    for no key update of tr
  )
  update public.turn_results tr
  set include_in_research = false
  from affected
  where tr.id = affected.id;
end;
$$;

revoke all on function public.withdraw_consent(uuid) from public, anon;
grant execute on function public.withdraw_consent(uuid) to authenticated, service_role;

-- Lượt đồng bộ và client cũ thiếu nguồn ghi trực tiếp chỉ dùng cho luyện tập.
create function public.record_station_result(
  p_result_id uuid,
  p_session_id uuid,
  p_station_id uuid,
  p_student_id uuid,
  p_module text,
  p_level smallint,
  p_outcome text,
  p_recorded_at timestamptz,
  p_payload jsonb,
  p_live_capture boolean
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_class_id uuid;
  v_session_kind text;
  v_session_status text;
  v_station_closed_at timestamptz;
  v_merged_into uuid;
  v_is_test boolean;
  v_include_in_research boolean;
  v_existing_session_id uuid;
  v_existing_student_id uuid;
  v_existing_include boolean;
begin
  -- 1. Khóa dòng buổi học bằng FOR SHARE (tương thích giữa các trạm, xung đột với FOR UPDATE của end_class_session).
  select cs.class_id, cs.kind, cs.status
  into v_class_id, v_session_kind, v_session_status
  from public.class_sessions cs
  where cs.id = p_session_id
  for share;

  if not found or v_session_status <> 'dang-dien-ra' then
    raise exception 'station_closed' using errcode = 'P0001';
  end if;

  -- 2. Khóa dòng học viên bằng FOR SHARE (điểm đồng bộ chung với FOR UPDATE của withdraw_consent,
  --    submit_consent và resolve_temp_student, kể cả khi học viên chưa có dòng trong consents).
  select s.merged_into into v_merged_into
  from public.students s
  where s.id = p_student_id
    and s.class_id = v_class_id
  for share;

  if not found or v_merged_into is not null then
    raise exception 'student_not_found' using errcode = 'P0001';
  end if;

  -- 3. Câu lệnh SELECT riêng biệt ngay sau khi giữ khóa students:
  --    Ở READ COMMITTED, câu lệnh mới lấy snapshot sau thời điểm nhận khóa nên luôn thấy trạng thái
  --    consents vừa được withdraw_consent hoặc submit_consent commit trước đó.
  select
    coalesce(p_live_capture, false)
    and (c.kind <> 'thuong')
    and exists (
      select 1
      from public.consents co
      where co.student_id = p_student_id
        and co.withdrawn_at is null
        and (
          (c.under18 and co.school_on is not null and co.parent_on is not null)
          or (not c.under18 and co.adult_on is not null)
        )
    )
  into v_include_in_research
  from public.classes c
  where c.id = v_class_id;

  v_include_in_research := coalesce(v_include_in_research, false);

  -- 4. Khóa dòng trạm bằng FOR NO KEY UPDATE (tránh lỗi nâng cấp khóa 40P01 khi cùng trạm gửi song song).
  select st.closed_at
  into v_station_closed_at
  from public.stations st
  where st.id = p_station_id
    and st.class_session_id = p_session_id
  for no key update;

  if not found or v_station_closed_at is not null then
    raise exception 'station_closed' using errcode = 'P0001';
  end if;

  v_is_test := (v_session_kind <> 'tap');

  -- 5. Chèn kết quả; khóa chính UUID phân xử gửi trùng đồng thời.
  insert into public.turn_results (
    id,
    class_session_id,
    station_id,
    student_id,
    is_test,
    include_in_research,
    module,
    level,
    outcome,
    recorded_at,
    payload
  )
  values (
    p_result_id,
    p_session_id,
    p_station_id,
    p_student_id,
    v_is_test,
    v_include_in_research,
    p_module,
    p_level,
    p_outcome,
    coalesce(p_recorded_at, pg_catalog.now()),
    coalesce(p_payload, '{}'::jsonb)
  )
  on conflict (id) do nothing;

  if found then
    update public.stations st
    set last_seen_at = pg_catalog.now(),
        current_student_id = null
    where st.id = p_station_id;

    return jsonb_build_object(
      'id', p_result_id,
      'duplicate', false,
      'include_in_research', v_include_in_research
    );
  end if;

  -- 6. Câu lệnh SELECT riêng sau ON CONFLICT DO NOTHING để đọc snapshot mới tại READ COMMITTED.
  select tr.class_session_id, tr.student_id, tr.include_in_research
  into v_existing_session_id, v_existing_student_id, v_existing_include
  from public.turn_results tr
  where tr.id = p_result_id;

  if not found
     or v_existing_session_id <> p_session_id
     or v_existing_student_id <> p_student_id
  then
    raise exception 'result_id_conflict' using errcode = '23505';
  end if;

  update public.stations st
  set last_seen_at = pg_catalog.now(),
      current_student_id = null
  where st.id = p_station_id;

  return jsonb_build_object(
    'id', p_result_id,
    'duplicate', true,
    'include_in_research', v_existing_include
  );
end;
$$;

revoke all on function public.record_station_result(
  uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, jsonb, boolean
) from public, anon, authenticated;
grant execute on function public.record_station_result(
  uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, jsonb, boolean
) to service_role;

-- Giữ hợp đồng cũ và dùng baseline an toàn khi không biết nguồn ghi.
create or replace function public.record_station_result(
  p_result_id uuid,
  p_session_id uuid,
  p_station_id uuid,
  p_student_id uuid,
  p_module text,
  p_level smallint,
  p_outcome text,
  p_recorded_at timestamptz,
  p_payload jsonb
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select public.record_station_result(
    p_result_id, p_session_id, p_station_id, p_student_id,
    p_module, p_level, p_outcome, p_recorded_at, p_payload, false
  );
$$;

commit;
