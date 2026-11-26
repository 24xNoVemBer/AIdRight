-- Các hàm RPC cho web giảng viên (Việc 3 — Đợt 2)
-- Hợp đồng dữ liệu: docs/plans/2026-11-26-backend-d1.md
-- Mọi hàm đều security definer, set search_path = public, kiểm tra chủ lớp ngay dòng đầu (not_owner).

-- ============================================================================
-- 1. start_class_session(p_session_id uuid)
--    Mở buổi học, kiểm tra lớp chưa có buổi khác đang diễn ra, sinh QR 24 byte
--    base64url (chỉ lưu SHA-256 hex) với hạn 10 phút (theo Figma D4 83:573).
-- ============================================================================
create or replace function public.start_class_session(p_session_id uuid)
returns table (
  qr_token text,
  qr_expires_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_class_id uuid;
  v_qr_token text;
  v_qr_token_hash text;
  v_qr_expires_at timestamptz;
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select cs.class_id
  into v_class_id
  from public.class_sessions cs
  join public.classes c on c.id = cs.class_id
  where cs.id = p_session_id
    and c.instructor_id = v_uid
  for update of c, cs;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.class_sessions cs2
    where cs2.class_id = v_class_id
      and cs2.id <> p_session_id
      and cs2.status = 'dang-dien-ra'
  ) then
    raise exception 'session_already_live' using errcode = '23505';
  end if;

  v_qr_token := translate(
    rtrim(
      replace(encode(extensions.gen_random_bytes(24), 'base64'), E'\n', ''),
      '='
    ),
    '+/',
    '-_'
  );
  v_qr_token_hash := encode(pg_catalog.sha256(convert_to(v_qr_token, 'UTF8')), 'hex');
  v_qr_expires_at := now() + interval '10 minutes';

  begin
    update public.class_sessions cs
    set status = 'dang-dien-ra',
        started_at = coalesce(cs.started_at, now()),
        ended_at = null,
        qr_token_hash = v_qr_token_hash,
        qr_expires_at = v_qr_expires_at
    where cs.id = p_session_id;
  exception
    when unique_violation then
      raise exception 'session_already_live' using errcode = '23505';
  end;

  return query select v_qr_token, v_qr_expires_at;
end;
$$;

-- ============================================================================
-- 2. refresh_session_qr(p_session_id uuid)
--    Sinh mã QR mới 24 byte base64url, hạn 10 phút; mã cũ hết hiệu lực ngay.
-- ============================================================================
create or replace function public.refresh_session_qr(p_session_id uuid)
returns table (
  qr_token text,
  qr_expires_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_qr_token text;
  v_qr_token_hash text;
  v_qr_expires_at timestamptz;
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  perform 1
  from public.class_sessions cs
  join public.classes c on c.id = cs.class_id
  where cs.id = p_session_id
    and c.instructor_id = v_uid
  for update of cs;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  v_qr_token := translate(
    rtrim(
      replace(encode(extensions.gen_random_bytes(24), 'base64'), E'\n', ''),
      '='
    ),
    '+/',
    '-_'
  );
  v_qr_token_hash := encode(pg_catalog.sha256(convert_to(v_qr_token, 'UTF8')), 'hex');
  v_qr_expires_at := now() + interval '10 minutes';

  update public.class_sessions cs
  set qr_token_hash = v_qr_token_hash,
      qr_expires_at = v_qr_expires_at
  where cs.id = p_session_id;

  return query select v_qr_token, v_qr_expires_at;
end;
$$;

-- ============================================================================
-- 3. end_class_session(p_session_id uuid)
--    Kết thúc buổi học (da-xong), xoá mã QR, đóng mọi trạm của buổi.
-- ============================================================================
create or replace function public.end_class_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  perform 1
  from public.class_sessions cs
  join public.classes c on c.id = cs.class_id
  where cs.id = p_session_id
    and c.instructor_id = v_uid
  for update of cs;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  update public.class_sessions cs
  set status = 'da-xong',
      ended_at = coalesce(cs.ended_at, now()),
      qr_token_hash = null,
      qr_expires_at = null
  where cs.id = p_session_id;

  update public.stations st
  set closed_at = coalesce(st.closed_at, now()),
      current_student_id = null
  where st.class_session_id = p_session_id
    and (st.closed_at is null or st.current_student_id is not null);
end;
$$;

-- ============================================================================
-- 4. live_session_view(p_class_id uuid)
--    Trả snapshot jsonb cho màn D4: buổi đang chạy (không lộ hash QR),
--    các trạm đang mở (online trong 30 giây), danh sách học viên (lớp under18
--    luôn displayName = null).
-- ============================================================================
create or replace function public.live_session_view(p_class_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_under18 boolean;
  v_session record;
  v_live_session_id uuid;
  v_session_json jsonb;
  v_stations_json jsonb;
  v_students_json jsonb;
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select c.under18
  into v_under18
  from public.classes c
  where c.id = p_class_id
    and c.instructor_id = v_uid;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select cs.id, cs.kind, cs.status, cs.scheduled_on, cs.started_at, cs.qr_expires_at
  into v_session
  from public.class_sessions cs
  where cs.class_id = p_class_id
    and cs.status = 'dang-dien-ra'
  limit 1;

  if found then
    v_live_session_id := v_session.id;
    v_session_json := jsonb_build_object(
      'id', v_session.id,
      'kind', v_session.kind,
      'status', v_session.status,
      'scheduled_on', v_session.scheduled_on,
      'started_at', v_session.started_at,
      'qr_expires_at', v_session.qr_expires_at
    );

    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'number', st.number,
          'online', (st.last_seen_at is not null and st.last_seen_at >= now() - interval '30 seconds'),
          'currentStudentCode', stu.code,
          'pendingCount', st.pending_count
        )
        order by st.number asc
      ),
      '[]'::jsonb
    )
    into v_stations_json
    from public.stations st
    left join public.students stu on stu.id = st.current_student_id
    where st.class_session_id = v_live_session_id
      and st.closed_at is null;
  else
    v_live_session_id := null;
    v_session_json := null;
    v_stations_json := '[]'::jsonb;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'code', s.code,
        'displayName', case when v_under18 then null else s.display_name end,
        'isTemp', s.is_temp,
        'status', case
          when v_live_session_id is not null and exists (
            select 1
            from public.stations st
            where st.class_session_id = v_live_session_id
              and st.closed_at is null
              and st.last_seen_at is not null
              and st.last_seen_at >= now() - interval '30 seconds'
              and st.current_student_id = s.id
          ) then 'dang-tap'
          when (
            v_live_session_id is not null and exists (
              select 1
              from public.turn_results tr
              where tr.class_session_id = v_live_session_id
                and tr.student_id = s.id
                and tr.outcome = 'pass'
            )
          ) or (
            v_live_session_id is null and exists (
              select 1
              from public.turn_results tr
              join public.class_sessions cs on cs.id = tr.class_session_id
              where cs.class_id = p_class_id
                and tr.student_id = s.id
                and tr.outcome = 'pass'
            )
          ) then 'dat'
          when (
            v_live_session_id is not null and exists (
              select 1
              from public.turn_results tr
              where tr.class_session_id = v_live_session_id
                and tr.student_id = s.id
            )
          ) or (
            v_live_session_id is null and exists (
              select 1
              from public.turn_results tr
              join public.class_sessions cs on cs.id = tr.class_session_id
              where cs.class_id = p_class_id
                and tr.student_id = s.id
            )
          ) then 'chua-dat'
          else 'chua-tap'
        end
      )
      order by s.is_temp asc, s.code asc
    ),
    '[]'::jsonb
  )
  into v_students_json
  from public.students s
  where s.class_id = p_class_id
    and s.merged_into is null;

  return jsonb_build_object(
    'session', v_session_json,
    'stations', v_stations_json,
    'students', v_students_json
  );
end;
$$;

-- ============================================================================
-- 5. resolve_temp_student(p_temp_id uuid, p_target_id uuid)
--    Ghép học viên tên tạm vào học viên đích trong cùng lớp của giảng viên:
--    chuyển turn_results (cập nhật lại include_in_research theo đồng ý của đích),
--    chuyển stations.current_student_id nếu có, và đặt merged_into.
-- ============================================================================
create or replace function public.resolve_temp_student(
  p_temp_id uuid,
  p_target_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_temp_class_id uuid;
  v_class_kind text;
  v_target_class_id uuid;
  v_include_in_research boolean;
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select s.class_id, c.kind
  into v_temp_class_id, v_class_kind
  from public.students s
  join public.classes c on c.id = s.class_id
  where s.id = p_temp_id
    and c.instructor_id = v_uid
  for update of s;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select s.class_id
  into v_target_class_id
  from public.students s
  join public.classes c on c.id = s.class_id
  where s.id = p_target_id
    and c.instructor_id = v_uid
  for update of s;

  if not found or v_target_class_id <> v_temp_class_id then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if p_temp_id = p_target_id then
    raise exception 'invalid_merge' using errcode = '22023';
  end if;

  v_include_in_research := (v_class_kind <> 'thuong')
    and public.has_research_consent(p_target_id);

  update public.turn_results tr
  set student_id = p_target_id,
      include_in_research = v_include_in_research
  where tr.student_id = p_temp_id;

  update public.stations st
  set current_student_id = p_target_id
  where st.current_student_id = p_temp_id;

  update public.students s
  set merged_into = p_target_id
  where s.id = p_temp_id;
end;
$$;

-- ============================================================================
-- 6. withdraw_consent(p_student_id uuid)
--    Ghi consents.withdrawn_at = now() (upsert) và xoá mọi turn_results có
--    include_in_research = true của học viên đó (giữ lại bản ghi luyện tập).
-- ============================================================================
create or replace function public.withdraw_consent(p_student_id uuid)
returns void
language plpgsql
security definer
set search_path = public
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

  delete from public.turn_results tr
  where tr.student_id = p_student_id
    and tr.include_in_research = true;
end;
$$;

-- ============================================================================
-- 7. export_practice_rows(p_class_id uuid)
--    Xuất bản ghi luyện tập theo danh sách học viên chính thức của lớp
--    (merged_into is null and not is_temp) LEFT JOIN lượt đại diện mới nhất /
--    đạt cao nhất còn lại; lớp under18 luôn trả display_name = null.
-- ============================================================================
create or replace function public.export_practice_rows(p_class_id uuid)
returns table (
  code text,
  display_name text,
  session_kind text,
  recorded_on date,
  module text,
  level smallint,
  outcome text,
  main_errors text
)
language plpgsql
security definer
set search_path = public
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
  from public.classes c
  where c.id = p_class_id
    and c.instructor_id = v_uid;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  return query
  select
    s.code,
    case when v_under18 then null::text else s.display_name end,
    lt.session_kind,
    lt.recorded_on,
    lt.module,
    lt.level,
    lt.outcome,
    case
      when lt.payload is null then null::text
      else coalesce(
        (
          select nullif(
            string_agg(
              nullif(btrim(coalesce(d.elem->>'shortLabel', d.elem->>'label', d.elem->>'code')), ''),
              '; ' order by d.ord
            ),
            ''
          )
          from jsonb_array_elements(
            case
              when jsonb_typeof(lt.payload->'dangerErrors') = 'array' then lt.payload->'dangerErrors'
              else '[]'::jsonb
            end
          ) with ordinality as d(elem, ord)
        ),
        (
          select nullif(btrim(coalesce(t.elem->>'label', t.elem->>'chipLabel')), '')
          from jsonb_array_elements(
            case
              when jsonb_typeof(lt.payload->'timeline') = 'array' then lt.payload->'timeline'
              else '[]'::jsonb
            end
          ) with ordinality as t(elem, ord)
          where t.elem->>'severity' in ('danger', 'warn')
            and nullif(btrim(coalesce(t.elem->>'label', t.elem->>'chipLabel')), '') is not null
          order by t.ord
          limit 1
        ),
        case
          when jsonb_typeof(lt.payload->'metrics'->'handsOffCount') = 'number'
            and (lt.payload->'metrics'->>'handsOffCount')::numeric > 0
            then 'Tay rời ngực ' || (lt.payload->'metrics'->>'handsOffCount') || ' lần'
          else null::text
        end
      )
    end
  from public.students s
  left join lateral (
    select
      cs.kind as session_kind,
      (tr.recorded_at at time zone 'UTC')::date as recorded_on,
      tr.module,
      tr.level,
      tr.outcome,
      tr.payload
    from public.turn_results tr
    join public.class_sessions cs on cs.id = tr.class_session_id
    where tr.student_id = s.id
      and cs.class_id = p_class_id
    order by
      (tr.outcome = 'pass') desc,
      tr.level desc,
      tr.recorded_at desc
    limit 1
  ) lt on true
  where s.class_id = p_class_id
    and s.merged_into is null
    and not s.is_temp
  order by s.code asc;
end;
$$;

-- ============================================================================
-- 8. export_research_rows(p_class_id uuid)
--    Xuất dữ liệu nghiên cứu ẩn danh cho lớp thí điểm (can-thiep / doi-chung).
--    Chỉ lấy dòng include_in_research = true của học viên còn đồng ý hợp lệ.
-- ============================================================================
create or replace function public.export_research_rows(p_class_id uuid)
returns table (
  participant_ref text,
  study_group text,
  session_kind text,
  recorded_on date,
  outcome text,
  score numeric,
  metrics jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_class_kind text;
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select c.kind
  into v_class_kind
  from public.classes c
  where c.id = p_class_id
    and c.instructor_id = v_uid;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if v_class_kind not in ('thi-diem-can-thiep', 'thi-diem-doi-chung') then
    return;
  end if;

  return query
  select
    left(encode(pg_catalog.sha256(convert_to(s.id::text || p_class_id::text, 'UTF8')), 'hex'), 10),
    case v_class_kind
      when 'thi-diem-can-thiep' then 'can-thiep'::text
      else 'doi-chung'::text
    end,
    cs.kind,
    (tr.recorded_at at time zone 'UTC')::date,
    tr.outcome,
    case
      when jsonb_typeof(tr.payload->'score') = 'number'
        then (tr.payload->>'score')::numeric
      else null::numeric
    end,
    case
      when jsonb_typeof(tr.payload->'dangerErrors') = 'array' then
        (
          case
            when jsonb_typeof(tr.payload->'metrics') = 'object' then tr.payload->'metrics'
            else '{}'::jsonb
          end
        ) || jsonb_build_object('dangerErrorCount', jsonb_array_length(tr.payload->'dangerErrors'))
      when jsonb_typeof(tr.payload->'metrics') = 'object' then
        tr.payload->'metrics'
      else '{}'::jsonb
    end
  from public.turn_results tr
  join public.class_sessions cs on cs.id = tr.class_session_id
  join public.students s on s.id = tr.student_id
  where cs.class_id = p_class_id
    and s.class_id = p_class_id
    and s.merged_into is null
    and tr.include_in_research = true
    and public.has_research_consent(s.id) = true
  order by 1 asc, tr.recorded_at asc;
end;
$$;

-- ============================================================================
-- Phân quyền thực thi cho cả 8 hàm RPC
-- ============================================================================
revoke all on function public.start_class_session(uuid) from public, anon;
grant execute on function public.start_class_session(uuid) to authenticated, service_role;

revoke all on function public.refresh_session_qr(uuid) from public, anon;
grant execute on function public.refresh_session_qr(uuid) to authenticated, service_role;

revoke all on function public.end_class_session(uuid) from public, anon;
grant execute on function public.end_class_session(uuid) to authenticated, service_role;

revoke all on function public.live_session_view(uuid) from public, anon;
grant execute on function public.live_session_view(uuid) to authenticated, service_role;

revoke all on function public.resolve_temp_student(uuid, uuid) from public, anon;
grant execute on function public.resolve_temp_student(uuid, uuid) to authenticated, service_role;

revoke all on function public.withdraw_consent(uuid) from public, anon;
grant execute on function public.withdraw_consent(uuid) to authenticated, service_role;

revoke all on function public.export_practice_rows(uuid) from public, anon;
grant execute on function public.export_practice_rows(uuid) to authenticated, service_role;

revoke all on function public.export_research_rows(uuid) from public, anon;
grant execute on function public.export_research_rows(uuid) to authenticated, service_role;
