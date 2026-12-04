begin;

revoke update (is_temp) on public.students from authenticated, service_role;

create function private.prevent_student_demotion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not old.is_temp and new.is_temp then
    raise exception 'student_cannot_become_temporary' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.prevent_student_demotion() from public, anon, authenticated, service_role;

create trigger students_prevent_demotion
  before update of is_temp on public.students
  for each row execute function private.prevent_student_demotion();

create function public.promote_temp_student(p_student_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_class_id uuid;
  v_is_temp boolean;
  v_merged_into uuid;
begin
  select c.id into v_class_id
  from public.classes c
  join public.students s on s.class_id = c.id
  where s.id = p_student_id and c.instructor_id = auth.uid()
  for share of c;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select s.is_temp, s.merged_into into v_is_temp, v_merged_into
  from public.students s
  where s.id = p_student_id and s.class_id = v_class_id
  for update;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if v_merged_into is not null then
    raise exception 'invalid_temp_student' using errcode = '22023';
  end if;

  -- Retry sau khi đã xác nhận thành công giữ nguyên toàn bộ định danh.
  if v_is_temp then
    update public.students set is_temp = false where id = p_student_id;
  end if;
end;
$$;
revoke all on function public.promote_temp_student(uuid) from public, anon, authenticated, service_role;
grant execute on function public.promote_temp_student(uuid) to authenticated;

commit;
