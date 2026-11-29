begin;

-- Chỉ RPC backend và RPC đối soát được kiểm tra nguồn gốc của lượt đã ghép.
-- Hàm kiểm tra trả trạng thái so khớp và không trả nội dung hoặc ghi dữ liệu.
alter function private.compare_pending_result(uuid,uuid,uuid,uuid,text,smallint,text,timestamptz,jsonb)
  security definer set search_path = '';
grant usage on schema private to service_role;
grant execute on function private.compare_pending_result(uuid,uuid,uuid,uuid,text,smallint,text,timestamptz,jsonb)
  to service_role;

create or replace function public.record_station_result(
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
  v_match text;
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

  if not found then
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

  -- UUID của hồ sơ đã ghép chỉ có thể xác nhận lượt gốc đã tồn tại.
  if v_merged_into is null then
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

  end if;

  -- Đọc lại dữ liệu sau khi khóa duy nhất phân xử hai lần gửi ở READ COMMITTED.
  v_match := private.compare_pending_result(
    v_class_id, p_session_id, p_student_id, p_result_id, p_module, p_level,
    p_outcome, p_recorded_at, coalesce(p_payload, '{}'::jsonb)
  );
  if v_match = 'pending' and v_merged_into is not null then
    raise exception 'student_not_found' using errcode = 'P0001';
  end if;

  if v_match <> 'exact_match' then
    raise exception 'result_id_conflict' using errcode = '23505';
  end if;

  -- Chỉ khóa lượt đã khớp để tránh chờ khóa lượt của học viên khác.
  select tr.include_in_research into v_existing_include
  from public.turn_results tr
  where tr.id = p_result_id and tr.class_id = v_class_id
  for share;

  if not found or private.compare_pending_result(
    v_class_id, p_session_id, p_student_id, p_result_id, p_module, p_level,
    p_outcome, p_recorded_at, coalesce(p_payload, '{}'::jsonb)
  ) <> 'exact_match' then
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


commit;
