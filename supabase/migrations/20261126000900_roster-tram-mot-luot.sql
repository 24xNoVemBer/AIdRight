create function public.station_roster_view(p_token_hash text)
returns jsonb
language sql
security invoker
set search_path = public, pg_temp
as $$
  with requester as (
    update public.stations st
    set last_seen_at = pg_catalog.statement_timestamp()
    from public.class_sessions cs
    join public.classes c on c.id = cs.class_id
    where st.id = (
      select candidate.id
      from public.stations candidate
      where candidate.token_hash = p_token_hash
      order by candidate.id
      limit 1
    )
      and st.class_session_id = cs.id
      and st.closed_at is null
      and cs.status = 'dang-dien-ra'
    returning st.id, st.class_session_id, cs.class_id, c.under18
  )
  select pg_catalog.jsonb_build_object(
    'students', coalesce((
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'id', s.id,
        'code', s.code,
        'displayName', case when r.under18 then null else s.display_name end,
        'done', exists (
          select 1 from public.turn_results tr
          where tr.class_session_id = r.class_session_id and tr.student_id = s.id
        ),
        'consent', co.withdrawn_at is null and (
          (r.under18 and co.school_on is not null and co.parent_on is not null)
          or (not r.under18 and co.adult_on is not null)
        ),
        'busyAtStation', busy.station_number
      ) order by s.is_temp, s.code)
      from public.students s
      left join public.consents co on co.student_id = s.id
      left join (
        select st.current_student_id, min(st.number) as station_number
        from public.stations st
        where st.class_session_id = r.class_session_id
          and st.id <> r.id
          and st.closed_at is null
          and st.current_student_id is not null
          and st.last_seen_at >= pg_catalog.statement_timestamp() - interval '30 seconds'
        group by st.current_student_id
      ) busy on busy.current_student_id = s.id
      where s.class_id = r.class_id and s.merged_into is null
    ), '[]'::jsonb)
  )
  from requester r;
$$;

revoke all on function public.station_roster_view(text) from public, anon, authenticated;
grant execute on function public.station_roster_view(text) to service_role;
