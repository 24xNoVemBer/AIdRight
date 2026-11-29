begin;

alter table public.classes
  add column archived_at timestamptz,
  add constraint classes_archived_status_check check (archived_at is null or status = 'done');

-- Ghi thuộc tính lớp vẫn được phép. Chỉ RPC quyết định vòng đời của lớp đã có.
revoke insert, update, delete, truncate on public.classes from public, anon, authenticated, service_role;
grant insert (id, instructor_id, name, kind, under18, status, assigned_module,
              assigned_level, assigned_prop, station_count, created_at),
      update (id, instructor_id, name, kind, under18, assigned_module,
              assigned_level, assigned_prop, station_count, created_at)
on public.classes to authenticated, service_role;

revoke truncate on public.class_sessions, public.students, public.stations, public.turn_results, public.consents
  from public, anon, authenticated, service_role;

-- Việc xóa phụ huynh dữ liệu không được kéo theo hồ sơ hoặc truy vết hiệu chỉnh.
-- Bảo trì có thẩm quyền xử lý từng hồ sơ trước khi xóa học viên, buổi hoặc lớp.
alter table public.turn_results
  drop constraint turn_results_session_class_fkey,
  drop constraint turn_results_student_class_fkey,
  add constraint turn_results_session_class_fkey
    foreign key (class_session_id, class_id) references public.class_sessions (id, class_id) on delete restrict,
  add constraint turn_results_student_class_fkey
    foreign key (student_id, class_id) references public.students (id, class_id) on delete restrict;

alter table public.consents
  drop constraint consents_student_id_fkey,
  add constraint consents_student_id_fkey
    foreign key (student_id) references public.students (id) on delete restrict;

alter table private.student_identity_corrections
  drop constraint student_identity_corrections_class_id_fkey,
  drop constraint student_identity_corrections_source_student_id_class_id_fkey,
  drop constraint student_identity_corrections_target_student_id_class_id_fkey,
  add constraint student_identity_corrections_class_id_fkey
    foreign key (class_id) references public.classes (id) on delete restrict,
  add constraint student_identity_corrections_source_student_id_class_id_fkey
    foreign key (source_student_id, class_id) references public.students (id, class_id) on delete restrict,
  add constraint student_identity_corrections_target_student_id_class_id_fkey
    foreign key (target_student_id, class_id) references public.students (id, class_id) on delete restrict;

create function public.manage_class_lifecycle(p_class_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_archived_at timestamptz;
begin
  select c.status, c.archived_at into v_status, v_archived_at
  from public.classes c
  where c.id = p_class_id and c.instructor_id = auth.uid()
  for update;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if p_action is null or p_action not in ('archive', 'delete_draft') then
    raise exception 'invalid_class_action' using errcode = '22023';
  end if;

  -- Cùng thứ tự khóa với mở buổi. Khóa buổi còn tuần tự việc ghi trạm/kết quả
  -- qua SQL trực tiếp. Đọc điều kiện bằng snapshot mới sau khi giữ khóa.
  perform cs.id from public.class_sessions cs
  where cs.class_id = p_class_id order by cs.id for update;

  if p_action = 'archive' then
    if exists (
      select 1 from public.class_sessions cs
      where cs.class_id = p_class_id and cs.status = 'dang-dien-ra'
    ) then
      raise exception 'class_session_active' using errcode = '22023';
    end if;

    if v_archived_at is null then
      update public.classes c
      set status = 'done', archived_at = pg_catalog.clock_timestamp()
      where c.id = p_class_id
      returning c.status, c.archived_at into v_status, v_archived_at;
    end if;
  else
    if v_status <> 'open' or v_archived_at is not null
      or exists (
        select 1 from public.class_sessions cs
        where cs.class_id = p_class_id
          and (cs.status <> 'chua-bat-dau' or cs.started_at is not null or cs.ended_at is not null
               or cs.qr_token_hash is not null or cs.qr_expires_at is not null)
      ) or exists (
        select 1 from public.class_sessions cs
        join public.stations st on st.class_session_id = cs.id
        where cs.class_id = p_class_id
      ) or exists (
        select 1 from public.class_sessions cs
        join public.turn_results tr on tr.class_session_id = cs.id
        where cs.class_id = p_class_id
      ) or exists (
        select 1 from public.students s
        left join public.consents co on co.student_id = s.id
        where s.class_id = p_class_id and (s.merged_into is not null or co.student_id is not null)
      ) or exists (
        select 1 from private.student_identity_corrections correction
        where correction.class_id = p_class_id
      ) then
      raise exception 'class_not_draft' using errcode = '22023';
    end if;

    begin
      delete from public.classes c where c.id = p_class_id;
    exception when foreign_key_violation then
      -- Một phiếu có thể đã commit sau snapshot kiểm tra và trước khi xóa roster.
      -- FK RESTRICT giữ dữ liệu, RPC trả cùng lỗi với lớp đã có phiếu.
      raise exception 'class_not_draft' using errcode = '22023';
    end;
    v_status := null;
  end if;

  return pg_catalog.jsonb_build_object(
    'class_id', p_class_id, 'action', p_action, 'status', v_status, 'archived_at', v_archived_at
  );
end;
$$;

revoke all on function public.manage_class_lifecycle(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.manage_class_lifecycle(uuid, text) to authenticated;

-- Cả đường ghi đặc quyền đều phải giữ điều kiện trước khi chuyển buổi sang hoạt động.
-- Với UPDATE trực tiếp đã giữ khóa buổi, NOWAIT tránh chờ vòng với khóa cha.
create function private.guard_archived_class_session()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_archived_at timestamptz;
begin
  if new.status = 'dang-dien-ra' or new.qr_token_hash is not null then
    select c.archived_at into v_archived_at
    from public.classes c where c.id = new.class_id
    for key share nowait;

    if v_archived_at is not null then
      raise exception 'class_archived' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.guard_archived_class_session() from public, anon, authenticated, service_role;

create trigger class_sessions_guard_archived_class
  before insert or update of class_id, status, qr_token_hash on public.class_sessions
  for each row execute function private.guard_archived_class_session();

create or replace function public.start_class_session(p_session_id uuid)
returns table (qr_token text, qr_expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_class_id uuid;
  v_archived_at timestamptz;
  v_qr_token text;
  v_qr_token_hash text;
  v_qr_expires_at timestamptz;
begin
  select c.id, c.archived_at into v_class_id, v_archived_at
  from public.class_sessions cs
  join public.classes c on c.id = cs.class_id
  where cs.id = p_session_id and c.instructor_id = auth.uid()
  for update of c;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if v_archived_at is not null then
    raise exception 'class_archived' using errcode = '22023';
  end if;

  perform cs.id from public.class_sessions cs
  where cs.id = p_session_id and cs.class_id = v_class_id for update;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.class_sessions cs
    where cs.class_id = v_class_id and cs.id <> p_session_id and cs.status = 'dang-dien-ra'
  ) then
    raise exception 'session_already_live' using errcode = '23505';
  end if;

  v_qr_token := translate(
    rtrim(replace(encode(extensions.gen_random_bytes(24), 'base64'), E'\n', ''), '='),
    '+/', '-_'
  );
  v_qr_token_hash := encode(pg_catalog.sha256(convert_to(v_qr_token, 'UTF8')), 'hex');
  v_qr_expires_at := now() + interval '10 minutes';

  begin
    update public.class_sessions cs
    set status = 'dang-dien-ra',
        started_at = coalesce(cs.started_at, now()),
        ended_at = null,
        qr_token_hash = v_qr_token_hash,
        qr_expires_at = v_qr_expires_at
    where cs.id = p_session_id;
  exception when unique_violation then
    raise exception 'session_already_live' using errcode = '23505';
  end;

  return query select v_qr_token, v_qr_expires_at;
end;
$$;

commit;
