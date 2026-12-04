-- Ghi kết quả tại trạm nguyên tử dưới khóa buổi học (Đ2A — Batch 2)
-- Đóng cửa sổ race condition TOCTOU giữa bước xác thực mã trạm ở Edge Function
-- và bước chèn turn_results khi giảng viên gọi end_class_session đồng thời.

create or replace function public.record_station_result(
  p_result_id uuid,
  p_session_id uuid,
  p_station_id uuid,
  p_student_id uuid,
  p_module text,
  p_level smallint,
  p_outcome text,
  p_recorded_at timestamptz,
  p_include_in_research boolean,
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
  v_existing_session_id uuid;
  v_existing_student_id uuid;
  v_existing_include boolean;
begin
  -- 1. Khóa dòng buổi học bằng FOR SHARE: cho phép nhiều trạm ghi song song trong cùng buổi,
  --    nhưng xung đột trực tiếp với FOR UPDATE của end_class_session.
  select cs.class_id, cs.kind, cs.status
  into v_class_id, v_session_kind, v_session_status
  from public.class_sessions cs
  where cs.id = p_session_id
  for share;

  if not found or v_session_status <> 'dang-dien-ra' then
    raise exception 'station_closed' using errcode = 'P0001';
  end if;

  -- 2. Khóa dòng học viên bằng FOR SHARE (xung đột với FOR UPDATE của withdraw_consent / resolve_temp_student)
  --    và xác minh học viên thuộc đúng lớp của buổi đang mở.
  perform 1
  from public.students s
  where s.id = p_student_id
    and s.class_id = v_class_id
  for share;

  if not found then
    raise exception 'student_not_found' using errcode = 'P0001';
  end if;

  -- 3. Khóa dòng trạm bằng FOR NO KEY UPDATE (tránh lỗi nâng cấp khóa 40P01 khi cùng trạm gửi song song
  --    vì bước dưới sẽ UPDATE stations ngay trong giao dịch này) và xác minh trạm còn mở thuộc buổi.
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

  -- 4. Chèn kết quả; dùng khóa chính UUID để phân xử các lần gửi trùng đồng thời.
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
    coalesce(p_include_in_research, false),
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
      'include_in_research', coalesce(p_include_in_research, false)
    );
  end if;

  -- 5. Câu lệnh SELECT tách riêng sau ON CONFLICT DO NOTHING để lấy snapshot mới ở READ COMMITTED
  --    (nhìn thấy dòng vừa được giao dịch thắng cuộc commit nếu chạy song song từ hai trạm).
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
  uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, boolean, jsonb
) from public, anon, authenticated;

grant execute on function public.record_station_result(
  uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, boolean, jsonb
) to service_role;
