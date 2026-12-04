create schema if not exists private;

create table private.class_creation_requests (
  instructor_id uuid not null,
  request_id uuid not null,
  payload_hash bytea not null,
  class_id uuid unique references public.classes(id) on delete cascade,
  primary key (instructor_id, request_id)
);

alter table private.class_creation_requests enable row level security;
revoke all on table private.class_creation_requests from public, anon, authenticated, service_role;

-- Chữ ký ba đối số của 00600 tiếp tục dùng được cho client cũ.
create function public.create_class_atomic(
  p_class jsonb,
  p_students jsonb,
  p_sessions jsonb,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_owner uuid := auth.uid();
  v_class jsonb;
  v_students jsonb;
  v_sessions jsonb;
  v_payload_hash bytea;
  v_saved_hash bytea;
  v_class_id uuid;
  v_response jsonb;
begin
  if v_owner is null or not exists (
    select 1 from public.instructors i where i.id = v_owner
  ) then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if p_request_id is null then
    raise exception 'invalid_class_request_id' using errcode = '22023';
  end if;

  if pg_catalog.jsonb_typeof(p_class) is distinct from 'object'
    or pg_catalog.jsonb_typeof(p_students) is distinct from 'array'
    or pg_catalog.jsonb_typeof(p_sessions) is distinct from 'array' then
    raise exception 'invalid_class_data' using errcode = '22023';
  end if;

  -- Chỉ băm dữ liệu có hiệu lực. Cùng dữ liệu chuẩn hóa được chuyển vào RPC tạo lớp.
  select pg_catalog.jsonb_build_object(
    'name', pg_catalog.btrim(input.name),
    'kind', coalesce(input.kind, 'thuong'),
    'under18', coalesce(input.under18, false),
    'assigned_module', coalesce(input.assigned_module, 'cpr'),
    'assigned_level', coalesce(input.assigned_level, 1),
    'assigned_prop', input.assigned_prop,
    'station_count', coalesce(input.station_count, 1)
  ) into v_class
  from pg_catalog.jsonb_to_record(p_class) as input (
    name text, kind text, under18 boolean, assigned_module text,
    assigned_level smallint, assigned_prop text, station_count smallint
  );

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'code', nullif(pg_catalog.btrim(input.code), ''),
    'display_name', case when (v_class->>'under18')::boolean then null else input.display_name end
  ) order by input.ordinal), '[]'::jsonb) into v_students
  from rows from (
    pg_catalog.jsonb_to_recordset(p_students) as (code text, display_name text)
  ) with ordinality as input(code, display_name, ordinal);

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'kind', input.kind, 'scheduled_on', input.scheduled_on
  ) order by input.ordinal), '[]'::jsonb) into v_sessions
  from rows from (
    pg_catalog.jsonb_to_recordset(p_sessions) as (kind text, scheduled_on date)
  ) with ordinality as input(kind, scheduled_on, ordinal);

  v_payload_hash := pg_catalog.sha256(pg_catalog.convert_to(
    pg_catalog.jsonb_build_array(v_class, v_students, v_sessions)::text, 'UTF8'
  ));

  -- Khóa duy nhất phân xử hai giao dịch. Nếu tạo lớp lỗi, bản ghi giữ chỗ cũng rollback.
  insert into private.class_creation_requests (instructor_id, request_id, payload_hash)
  values (v_owner, p_request_id, v_payload_hash)
  on conflict (instructor_id, request_id) do nothing;

  if found then
    v_response := public.create_class_atomic(v_class, v_students, v_sessions);
    v_class_id := (v_response #>> '{class,id}')::uuid;

    update private.class_creation_requests r
    set class_id = v_class_id
    where r.instructor_id = v_owner and r.request_id = p_request_id;
  else
    -- Ở READ COMMITTED, câu lệnh mới đọc được bản ghi vừa commit sau khi chờ khóa.
    select r.payload_hash, r.class_id into v_saved_hash, v_class_id
    from private.class_creation_requests r
    where r.instructor_id = v_owner and r.request_id = p_request_id;

    if not found or v_saved_hash is distinct from v_payload_hash then
      raise exception 'class_creation_request_conflict' using errcode = '23505';
    end if;
  end if;

  -- Đọc các dòng hiện tại trong cùng snapshot. Không lưu thêm bản sao roster hay phản hồi.
  select pg_catalog.jsonb_build_object(
    'class', pg_catalog.to_jsonb(c),
    'students', coalesce((
      select pg_catalog.jsonb_agg(
        case when c.under18 then pg_catalog.to_jsonb(s) || '{"display_name":null}'::jsonb
             else pg_catalog.to_jsonb(s) end
        order by submitted.ordinal, s.code
      )
      from public.students s
      left join pg_catalog.jsonb_array_elements(v_students) with ordinality as submitted(item, ordinal)
        on s.code = submitted.item->>'code'
      where s.class_id = c.id
    ), '[]'::jsonb),
    'sessions', coalesce((
      select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(cs) order by cs.scheduled_on, cs.kind, cs.id)
      from public.class_sessions cs where cs.class_id = c.id
    ), '[]'::jsonb)
  ) into v_response
  from public.classes c
  where c.id = v_class_id and c.instructor_id = v_owner;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  return v_response;
end;
$$;

revoke all on function public.create_class_atomic(jsonb, jsonb, jsonb, uuid) from public, anon;
grant execute on function public.create_class_atomic(jsonb, jsonb, jsonb, uuid) to authenticated, service_role;
