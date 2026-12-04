-- Đ3A: tạo lớp, danh sách học viên và lịch trong cùng giao dịch.
create function public.create_class_atomic(
  p_class jsonb,
  p_students jsonb,
  p_sessions jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_owner uuid := auth.uid();
  v_class public.classes%rowtype;
  v_students jsonb;
  v_sessions jsonb;
begin
  if v_owner is null or not exists (
    select 1 from public.instructors i where i.id = v_owner
  ) then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if pg_catalog.jsonb_typeof(p_class) is distinct from 'object'
    or pg_catalog.jsonb_typeof(p_students) is distinct from 'array'
    or pg_catalog.jsonb_typeof(p_sessions) is distinct from 'array'
    or nullif(pg_catalog.btrim(p_class->>'name'), '') is null then
    raise exception 'invalid_class_data' using errcode = '22023';
  end if;

  if pg_catalog.jsonb_array_length(p_sessions) = 0 then
    raise exception 'missing_class_schedule' using errcode = '22023';
  end if;

  insert into public.classes (
    instructor_id, name, kind, under18, assigned_module,
    assigned_level, assigned_prop, station_count
  )
  select v_owner, pg_catalog.btrim(input.name), coalesce(input.kind, 'thuong'),
    coalesce(input.under18, false), coalesce(input.assigned_module, 'cpr'),
    coalesce(input.assigned_level, 1), input.assigned_prop, coalesce(input.station_count, 1)
  from pg_catalog.jsonb_to_record(p_class) as input (
    name text, kind text, under18 boolean, assigned_module text,
    assigned_level smallint, assigned_prop text, station_count smallint
  )
  returning * into v_class;

  with roster as (
    select nullif(pg_catalog.btrim(input.code), '') as code,
      input.display_name, input.position
    from rows from (
      pg_catalog.jsonb_to_recordset(p_students) as (code text, display_name text)
    ) with ordinality as input(code, display_name, position)
  ), added as (
    insert into public.students (class_id, code, display_name)
    select v_class.id, roster.code, case when v_class.under18 then null else roster.display_name end
    from roster
    returning *
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(added) order by roster.position), '[]'::jsonb)
  into v_students
  from added join roster on roster.code = added.code;

  with added as (
    insert into public.class_sessions (class_id, kind, scheduled_on)
    select v_class.id, input.kind, input.scheduled_on
    from pg_catalog.jsonb_to_recordset(p_sessions) as input(kind text, scheduled_on date)
    returning *
  )
  select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(added)) into v_sessions from added;

  return pg_catalog.jsonb_build_object(
    'class', pg_catalog.to_jsonb(v_class), 'students', v_students, 'sessions', v_sessions
  );
end;
$$;

revoke all on function public.create_class_atomic(jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.create_class_atomic(jsonb, jsonb, jsonb) to authenticated, service_role;
