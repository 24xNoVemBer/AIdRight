begin;

lock table public.turn_results in share row exclusive mode;

do $$
begin
  if exists (
    select 1 from private.student_identity_correction_results p
    join private.student_identity_corrections c
      on c.source_student_id = p.source_student_id and c.class_id = p.class_id
    join public.turn_results r on r.id = p.result_id and r.class_id = p.class_id
    where r.student_id <> c.target_student_id
  ) then
    raise exception 'existing_corrected_result_identity_mismatch' using errcode = '23514';
  end if;
end;
$$;

create function private.guard_corrected_result_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.student_id is distinct from old.student_id
    or new.class_session_id is distinct from old.class_session_id)
    and exists (
      select 1 from private.student_identity_correction_results p
      where p.result_id = old.id and p.class_id = old.class_id
    ) then
    raise exception 'corrected_result_identity_immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke all on function private.guard_corrected_result_identity()
  from public, anon, authenticated, service_role;

create trigger turn_results_guard_corrected_identity
  before update of student_id, class_session_id on public.turn_results
  for each row execute function private.guard_corrected_result_identity();

commit;
