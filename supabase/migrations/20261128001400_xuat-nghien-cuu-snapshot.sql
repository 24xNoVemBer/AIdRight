begin;

create table private.research_export_settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false
);

alter table private.research_export_settings enable row level security;
revoke all on table private.research_export_settings from public, anon, authenticated, service_role;
insert into private.research_export_settings default values;

-- STABLE giữ kiểm tra quyền, công tắc, consent và lượt tập trong snapshot
-- của câu lệnh gọi. Chỉ các RPC công khai bên dưới được dùng hàm nội bộ.
create function private.research_export_rows(p_class_id uuid, p_all_classes boolean)
returns table (
  class_ref text,
  class_name text,
  participant_ref text,
  study_group text,
  session_kind text,
  recorded_on date,
  outcome text,
  score numeric,
  metrics jsonb,
  recorded_at timestamptz,
  result_id uuid
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null
    or (p_class_id is null and (not p_all_classes or not exists (
      select 1 from public.instructors i where i.id = v_uid
    )))
    or (p_class_id is not null and not exists (
      select 1 from public.classes c where c.id = p_class_id and c.instructor_id = v_uid
    ))
  then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if not exists (select 1 from private.research_export_settings config where config.enabled) then
    raise exception 'research_export_disabled' using errcode = '42501';
  end if;

  return query
  select
    encode(sha256(convert_to(c.id::text, 'UTF8')), 'hex'),
    c.name,
    left(encode(sha256(convert_to(s.id::text || c.id::text, 'UTF8')), 'hex'), 10),
    case c.kind when 'thi-diem-can-thiep' then 'can-thiep' else 'doi-chung' end,
    cs.kind,
    (tr.recorded_at at time zone 'UTC')::date,
    tr.outcome,
    case when jsonb_typeof(tr.payload->'score') = 'number' then (tr.payload->>'score')::numeric end,
    coalesce((
      -- Dữ liệu lịch sử có thể chứa trường tự do. Chỉ lấy các metric và kiểu đã định nghĩa.
      select jsonb_object_agg(metric.key, metric.value)
      from jsonb_each(case
        when jsonb_typeof(tr.payload->'metrics') = 'object' then tr.payload->'metrics'
        else '{}'::jsonb
      end) metric
      where (metric.key in (
          'meanRateBpm', 'inTargetPct', 'longestPauseSec', 'handsOffCount',
          'holdDurationSec', 'liftCount', 'offTargetSec', 'dangerErrorCount'
        ) and jsonb_typeof(metric.value) in ('number', 'null'))
        or (metric.key = 'depth' and metric.value = to_jsonb('chưa đo'::text))
    ), '{}'::jsonb) || case
      when jsonb_typeof(tr.payload->'dangerErrors') = 'array'
        then jsonb_build_object('dangerErrorCount', jsonb_array_length(tr.payload->'dangerErrors'))
      else '{}'::jsonb
    end,
    tr.recorded_at,
    tr.id
  from public.classes c
  join public.class_sessions cs on cs.class_id = c.id
  join public.turn_results tr on tr.class_session_id = cs.id and tr.class_id = c.id
  join public.students s on s.id = tr.student_id and s.class_id = c.id
  where c.instructor_id = v_uid
    and (p_class_id is null or c.id = p_class_id)
    and c.kind in ('thi-diem-can-thiep', 'thi-diem-doi-chung')
    and s.merged_into is null
    and tr.include_in_research
    and public.has_research_consent(s.id);
end;
$$;

revoke all on function private.research_export_rows(uuid, boolean) from public, anon, authenticated, service_role;

-- Một giá trị JSONB chứa toàn bộ mảng để giới hạn số dòng PostgREST không cắt dữ liệu.
create function public.export_research_snapshot(p_class_id uuid default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
set timezone = 'UTC'
as $$
  select jsonb_build_object(
    'exported_at', statement_timestamp(),
    'scope', case when p_class_id is null then 'all_owned_pilot_classes' else 'class' end,
    'rows', coalesce(jsonb_agg(jsonb_build_object(
      'class_ref', r.class_ref,
      'class_name', r.class_name,
      'participant_ref', r.participant_ref,
      'study_group', r.study_group,
      'session_kind', r.session_kind,
      'recorded_on', r.recorded_on,
      'outcome', r.outcome,
      'score', r.score,
      'metrics', r.metrics
    ) order by r.class_ref, r.participant_ref, r.recorded_at, r.result_id), '[]'::jsonb)
  )
  from private.research_export_rows(p_class_id, true) r;
$$;

revoke all on function public.export_research_snapshot(uuid) from public, anon, authenticated, service_role;
grant execute on function public.export_research_snapshot(uuid) to authenticated;

-- Giữ tham số lớp bắt buộc và bảy trường đã có của RPC cũ.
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
language sql
stable
security definer
set search_path = ''
as $$
  select r.participant_ref, r.study_group, r.session_kind, r.recorded_on, r.outcome, r.score, r.metrics
  from private.research_export_rows(p_class_id, false) r
  order by r.participant_ref, r.recorded_at, r.result_id;
$$;

revoke all on function public.export_research_rows(uuid) from public, anon;
grant execute on function public.export_research_rows(uuid) to authenticated, service_role;

-- Giữ cách phân trang luyện tập và phân xử lượt đại diện khi đồng hạng.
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
set search_path = ''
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
      tr.recorded_at desc,
      tr.id asc
    limit 1
  ) lt on true
  where s.class_id = p_class_id
    and s.merged_into is null
    and not s.is_temp
  order by s.code asc;
end;
$$;

commit;
