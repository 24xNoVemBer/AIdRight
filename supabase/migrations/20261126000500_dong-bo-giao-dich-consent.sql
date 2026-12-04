-- Đồng bộ khóa giao dịch đồng ý nghiên cứu (consents) và RPC ghi phiếu D8 (Đ2B — Batch 3)
-- 1. Chuyển phép tính include_in_research vào bên trong record_station_result bằng câu lệnh SELECT riêng
--    ngay sau khi khóa dòng students tại mức READ COMMITTED (bỏ tham số p_include_in_research từ Edge).
-- 2. Bổ sung RPC SECURITY DEFINER submit_consent cho màn D8 (kiểm tra chủ lớp not_owner, khóa students FOR UPDATE,
--    search_path = public, pg_temp, không bật ngược cờ lượt lịch sử).
-- 3. Thu hồi quyền ghi trực tiếp bảng consents khỏi PUBLIC, anon, authenticated (chỉ đọc qua RLS).
-- 4. Bảo toàn nguyên vẹn withdraw_consent hiện hành (không tự chốt chính sách POL-01).

drop function if exists public.record_station_result(
  uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, boolean, jsonb
);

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
  perform 1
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

-- ============================================================================
-- RPC cho màn D8: submit_consent(p_class_id, p_student_id, p_submitted_on)
-- Khóa dòng students FOR UPDATE, kiểm tra chủ lớp (not_owner), ghi phiếu theo loại lớp
-- (người lớn vs dưới 18 tuổi), không bật ngược cờ include_in_research của lượt lịch sử.
-- ============================================================================
create or replace function public.submit_consent(
  p_class_id uuid,
  p_student_id uuid,
  p_submitted_on date
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_under18 boolean;
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select c.under18
  into v_under18
  from public.students s
  join public.classes c on c.id = s.class_id
  where s.id = p_student_id
    and s.class_id = p_class_id
    and c.instructor_id = v_uid
  for update of s;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if p_submitted_on is null then
    raise exception 'invalid_consent_date' using errcode = '22023';
  end if;

  if v_under18 then
    insert into public.consents (student_id, adult_on, school_on, parent_on, withdrawn_at)
    values (p_student_id, null, p_submitted_on, p_submitted_on, null)
    on conflict (student_id) do update
      set adult_on = null,
          school_on = excluded.school_on,
          parent_on = excluded.parent_on,
          withdrawn_at = null;
  else
    insert into public.consents (student_id, adult_on, school_on, parent_on, withdrawn_at)
    values (p_student_id, p_submitted_on, null, null, null)
    on conflict (student_id) do update
      set adult_on = excluded.adult_on,
          school_on = null,
          parent_on = null,
          withdrawn_at = null;
  end if;

  return jsonb_build_object(
    'student_id', p_student_id,
    'under18', v_under18,
    'adult_on', case when v_under18 then null else p_submitted_on end,
    'school_on', case when v_under18 then p_submitted_on else null end,
    'parent_on', case when v_under18 then p_submitted_on else null end,
    'withdrawn_at', null
  );
end;
$$;

revoke all on function public.submit_consent(uuid, uuid, date) from public, anon;
grant execute on function public.submit_consent(uuid, uuid, date) to authenticated, service_role;

-- ============================================================================
-- Thu hồi quyền ghi trực tiếp bảng consents từ trình duyệt; chỉ cho phép SELECT theo RLS
-- ============================================================================
revoke insert, update, delete, truncate on public.consents from public, anon, authenticated;

drop policy if exists consents_all_own on public.consents;

create policy consents_select_own
  on public.consents
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.students s
      join public.classes c on c.id = s.class_id
      where s.id = consents.student_id
        and c.instructor_id = auth.uid()
    )
  );
