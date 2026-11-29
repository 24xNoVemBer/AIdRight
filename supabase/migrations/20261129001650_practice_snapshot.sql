-- One statement snapshot for metadata and all practice rows; retain legacy RPC ACL.
alter function public.export_practice_rows(uuid) stable;

create function public.export_practice_snapshot(p_class_id uuid)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare v_snapshot jsonb;
begin
  select jsonb_build_object(
    'class_id', c.id,
    'class_name', c.name,
    'under18', c.under18,
    'rows', coalesce((select jsonb_agg(to_jsonb(r) order by r.code)
                      from public.export_practice_rows(p_class_id) r), '[]'::jsonb)
  ) into v_snapshot
  from public.classes c
  where c.id = p_class_id and c.instructor_id = auth.uid();
  if v_snapshot is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  return v_snapshot;
end;
$$;
revoke all on function public.export_practice_snapshot(uuid) from public, anon, authenticated, service_role;
grant execute on function public.export_practice_snapshot(uuid) to authenticated;
