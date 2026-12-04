-- Kiểm tra QR và mở trạm trong cùng khóa với RPC kết thúc buổi.
create function public.open_station_atomic(
  p_qr_token_hash text,
  p_station_number integer,
  p_token_hash text
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_session public.class_sessions%rowtype;
  v_class public.classes%rowtype;
  v_opened_at timestamptz;
  v_station_id uuid;
begin
  select cs.* into v_session
  from public.class_sessions cs
  where cs.qr_token_hash = p_qr_token_hash
  order by cs.id
  limit 1
  for share;

  if not found then
    raise exception 'qr_invalid' using errcode = 'P0001';
  end if;

  -- Lấy giờ sau khi chờ khóa để từ chối QR đã hết hạn trong lúc chờ.
  v_opened_at := pg_catalog.clock_timestamp();
  if v_session.status <> 'dang-dien-ra' or v_session.qr_expires_at is null
     or v_session.qr_expires_at <= v_opened_at then
    raise exception 'qr_expired' using errcode = 'P0001';
  end if;

  if p_station_number is null or p_station_number not between 1 and 6 then
    raise exception 'invalid_station_number' using errcode = 'P0001';
  end if;

  select c.* into v_class
  from public.classes c
  where c.id = v_session.class_id;

  begin
    insert into public.stations (class_session_id, number, token_hash, opened_at, last_seen_at)
    values (v_session.id, p_station_number, p_token_hash, v_opened_at, v_opened_at)
    returning id into v_station_id;
  exception
    when unique_violation then
      raise exception 'station_taken' using errcode = '23505';
  end;

  return pg_catalog.jsonb_build_object(
    'station_id', v_station_id,
    'class', pg_catalog.jsonb_build_object(
      'id', v_class.id, 'name', v_class.name, 'kind', v_class.kind, 'under18', v_class.under18
    ),
    'session', pg_catalog.jsonb_build_object('id', v_session.id, 'kind', v_session.kind),
    'assignment', pg_catalog.jsonb_build_object(
      'module', v_class.assigned_module, 'level', v_class.assigned_level, 'prop', v_class.assigned_prop
    )
  );
end;
$$;

revoke all on function public.open_station_atomic(text, integer, text) from public, anon, authenticated;
grant execute on function public.open_station_atomic(text, integer, text) to service_role;

-- Kiểm tra trạng thái ghép ngay sau khi giữ khóa dòng học viên.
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
    (c.kind <> 'thuong')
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
  uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, jsonb
) from public, anon, authenticated;

grant execute on function public.record_station_result(
  uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, jsonb
) to service_role;

-- Cùng khóa dòng lớp cho thao tác ghi tên và đổi cờ under18 ở READ COMMITTED.
-- UPDATE lớp đã giữ khóa dòng cha trước trigger. Trigger của lớp đọc học viên
-- bằng câu lệnh riêng và không khóa dòng con để tránh chờ vòng với UPDATE học viên.
create or replace function public.enforce_under18_student_no_name()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_under18 boolean;
begin
  if new.display_name is not null then
    select c.under18 into v_under18
    from public.classes c
    where c.id = new.class_id
    for share;

    if v_under18 then
      raise exception 'under18_name_forbidden'
        using errcode = 'check_violation',
              hint = 'Lớp dưới 18 tuổi chỉ lưu mã số, không lưu display_name.';
    end if;
  end if;
  return new;
end;
$$;
