begin;

create or replace function public.refresh_session_qr(p_session_id uuid)
returns table (
  qr_token text,
  qr_expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_class_id uuid;
  v_archived_at timestamptz;
  v_status text;
  v_qr_token text;
  v_qr_token_hash text;
  v_qr_expires_at timestamptz;
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  -- Cùng thứ tự lớp → buổi với start_class_session và open_station_atomic.
  select c.id, c.archived_at into v_class_id, v_archived_at
  from public.classes c
  join public.class_sessions cs on cs.class_id = c.id
  where cs.id = p_session_id and c.instructor_id = v_uid
  for share of c;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if v_archived_at is not null then
    raise exception 'class_archived' using errcode = '22023';
  end if;

  select cs.status into v_status
  from public.class_sessions cs
  where cs.id = p_session_id and cs.class_id = v_class_id
  for update;

  if not found or v_status <> 'dang-dien-ra' then
    raise exception 'session_not_active' using errcode = '22023';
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
  v_qr_expires_at := pg_catalog.clock_timestamp() + interval '10 minutes';

  update public.class_sessions cs
  set qr_token_hash = v_qr_token_hash,
      qr_expires_at = v_qr_expires_at
  where cs.id = p_session_id;

  return query select v_qr_token, v_qr_expires_at;
end;
$$;

create or replace function public.end_class_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ended_at timestamptz;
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

  v_ended_at := pg_catalog.clock_timestamp();

  update public.class_sessions cs
  set status = 'da-xong',
      ended_at = coalesce(cs.ended_at, v_ended_at),
      qr_token_hash = null,
      qr_expires_at = null
  where cs.id = p_session_id;

  update public.stations st
  set closed_at = coalesce(st.closed_at, v_ended_at),
      current_student_id = null
  where st.class_session_id = p_session_id
    and (st.closed_at is null or st.current_student_id is not null);
end;
$$;

-- Các references đều chỉ rõ schema (hoặc là toán tử và built-in pg_catalog).
alter function public.live_session_view(uuid) set search_path = '';
alter function public.enforce_under18_class_no_names() set search_path = '';
alter function public.enforce_under18_student_no_name() set search_path = '';
alter function public.reconcile_pending_results(uuid,jsonb,text) set search_path = '';
alter function private.compare_pending_result(uuid,uuid,uuid,uuid,text,smallint,text,timestamptz,jsonb)
  set search_path = '';

revoke execute on function public.enforce_under18_class_no_names(),
  public.enforce_under18_student_no_name() from public, anon, authenticated, service_role;

commit;
