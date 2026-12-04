begin;

-- A closed session is the source of truth for the 24-hour recovery window.
-- Preserve end_class_session retry when it sends the same terminal values.
create function private.guard_closed_session_window()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status
    or new.started_at is distinct from old.started_at
    or new.ended_at is distinct from old.ended_at then
    raise exception 'session_already_ended' using errcode = '22023';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_closed_session_window() from public, anon, authenticated, service_role;

create trigger class_sessions_guard_closed_window
  before update of status, started_at, ended_at on public.class_sessions
  for each row when (old.status = 'da-xong')
  execute function private.guard_closed_session_window();

commit;
