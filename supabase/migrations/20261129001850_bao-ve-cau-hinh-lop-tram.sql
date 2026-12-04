begin;

create function private.guard_class_configuration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind is distinct from old.kind then
    -- Đồng bộ trước khi đánh giá các FK tham chiếu lớp (roster/lịch).
    perform c.id from public.classes c where c.id = old.id for update;
    if old.status <> 'open' or old.archived_at is not null
       or exists (select 1 from public.class_sessions cs where cs.class_id = old.id)
       or exists (select 1 from public.students s where s.class_id = old.id)
       or exists (select 1 from private.reconciliation_audit a where a.class_id = old.id) then
      raise exception 'class_kind_locked' using errcode = '22023';
    end if;
  end if;

  if new.station_count < old.station_count and exists (
    select 1
    from public.stations st
    join public.class_sessions cs on cs.id = st.class_session_id
    where cs.class_id = old.id and st.closed_at is null and st.number > new.station_count
  ) then
    raise exception 'station_count_in_use' using errcode = '22023';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_class_configuration() from public, anon, authenticated, service_role;

create trigger classes_guard_configuration
  before update of kind, station_count on public.classes
  for each row execute function private.guard_class_configuration();

create function private.enforce_station_configuration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_station_count smallint;
begin
  if tg_op = 'UPDATE' then
    if new.closed_at is not null or (
      old.closed_at is null and old.number = new.number and old.class_session_id = new.class_session_id
    ) then
      return new;
    end if;
  end if;

  -- DML trực tiếp có thể đã giữ khóa dòng trạm. Trả lỗi retry khi lớp
  -- đang bị khóa để tránh đảo thứ tự khóa của các RPC.
  select c.station_count into v_station_count
  from public.classes c join public.class_sessions cs on cs.class_id = c.id
  where cs.id = new.class_session_id
  for share of c nowait;

  if found and new.number not between 1 and v_station_count then
    raise exception 'invalid_station_number' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_station_configuration() from public, anon, authenticated, service_role;

create trigger stations_enforce_configuration
  before insert or update of number, class_session_id, closed_at on public.stations
  for each row execute function private.enforce_station_configuration();

create or replace function public.open_station_atomic(
  p_qr_token_hash text,
  p_station_number integer,
  p_token_hash text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_session public.class_sessions%rowtype;
  v_session_id uuid;
  v_class public.classes%rowtype;
  v_opened_at timestamptz;
  v_station_id uuid;
begin
  select cs.id, cs.class_id into v_session_id, v_session.class_id
  from public.class_sessions cs
  where cs.qr_token_hash = p_qr_token_hash
  order by cs.id
  limit 1;

  if not found then
    raise exception 'qr_invalid' using errcode = 'P0001';
  end if;

  -- Khóa lớp trước buổi để đọc đúng cấu hình và để refresh/đóng buổi
  -- không thể đổi hợp đồng giữa lúc kiểm tra và ghi trạm.
  select c.* into v_class
  from public.classes c
  where c.id = v_session.class_id
  for share;

  if not found or v_class.archived_at is not null or v_class.status <> 'open' then
    raise exception 'qr_expired' using errcode = 'P0001';
  end if;

  select cs.* into v_session
  from public.class_sessions cs
  where cs.id = v_session_id and cs.class_id = v_class.id and cs.qr_token_hash = p_qr_token_hash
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

  if p_station_number is null or p_station_number not between 1 and v_class.station_count then
    raise exception 'invalid_station_number' using errcode = 'P0001';
  end if;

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

commit;
