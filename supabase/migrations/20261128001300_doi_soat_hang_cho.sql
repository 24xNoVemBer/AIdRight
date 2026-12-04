-- O05: đối soát hàng chờ chỉ đọc; không lưu bản sao payload hoặc tạo lượt.
create table private.reconciliation_audit (
  id bigint generated always as identity primary key,
  class_id uuid not null references public.classes(id) on delete restrict,
  actor_id uuid not null,
  reason text not null check (char_length(reason) between 1 and 200),
  checked_at timestamptz not null default now(),
  fingerprint text not null,
  status text not null check (status in ('exact_match','pending','conflict','unverifiable'))
);
alter table private.reconciliation_audit enable row level security;
revoke all on private.reconciliation_audit from public, anon, authenticated, service_role;

-- So sánh typed projection đã chuẩn hóa như Edge /results. Không cấp trực tiếp
-- cho browser; O06 có thể tái sử dụng sau khi ràng buộc quyền phù hợp.
create function private.compare_pending_result(
  p_class_id uuid, p_session_id uuid, p_student_id uuid, p_result_id uuid,
  p_module text, p_level smallint, p_outcome text, p_recorded_at timestamptz, p_payload jsonb
) returns text language plpgsql security invoker set search_path = pg_catalog, public, private as $$
declare v_row record;
begin
  select tr.*, case when cr.result_id is not null then
    cr.source_student_id = p_student_id and c.target_student_id = tr.student_id
    else tr.student_id = p_student_id end as student_matches
  into v_row
  from public.turn_results tr
  left join private.student_identity_correction_results cr on cr.result_id=tr.id and cr.class_id=tr.class_id
  left join private.student_identity_corrections c on c.source_student_id=cr.source_student_id and c.class_id=cr.class_id
  where tr.id=p_result_id and tr.class_id=p_class_id;
  if not found then return 'pending'; end if;
  if v_row.class_session_id = p_session_id and v_row.student_matches
    and v_row.module = p_module and v_row.level = p_level and v_row.outcome = p_outcome
    and v_row.recorded_at = p_recorded_at and v_row.payload = p_payload then
    return 'exact_match';
  end if;
  return 'conflict';
end $$;
revoke all on function private.compare_pending_result(uuid,uuid,uuid,uuid,text,smallint,text,timestamptz,jsonb) from public, anon, authenticated, service_role;

create function public.reconcile_pending_results(p_class_id uuid, p_items jsonb, p_reason text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public, private as $$
declare
  v_uid uuid := auth.uid(); v_reason text; v_item jsonb; v_result jsonb;
  v_session uuid; v_student uuid; v_id uuid; v_level smallint; v_time timestamptz;
  v_nested record; v_entry jsonb; v_keys text[]; v_valid boolean;
  v_status text; v_rows jsonb := '[]'::jsonb; v_index integer := 0;
  v_allowed text[] := array['id','module','variant','level','skillId','prop','timestamp','durationSec','outcome','interruptionReason','score','steps','metrics','dangerErrors','timeline','fps','comparisonText','unlockedLevel','recommendedSkill'];
begin
  if v_uid is null or not exists (select 1 from public.classes c where c.id=p_class_id and c.instructor_id=v_uid) then
    raise exception 'not_owner' using errcode='42501';
  end if;
  v_reason := regexp_replace(p_reason, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  if v_reason is null or v_reason='' or char_length(v_reason)>200 then
    raise exception 'reason_required' using errcode='22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or octet_length(p_items::text)>1048576 then
    raise exception 'invalid_items' using errcode='22023';
  end if;
  if jsonb_array_length(p_items)>100 then raise exception 'invalid_items' using errcode='22023'; end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item)<>'object' or exists (select 1 from jsonb_object_keys(v_item) k where k <> all(array['classId','sessionId','studentId','result'])) then
      raise exception 'invalid_items' using errcode='22023';
    end if;
    v_result := v_item->'result';
    if v_result is not null and (jsonb_typeof(v_result)<>'object' or exists (select 1 from jsonb_object_keys(v_result) k where k <> all(v_allowed))) then
      raise exception 'invalid_items' using errcode='22023';
    end if;
    -- Edge chỉ nhận các khóa lồng đã biết; không nhận metadata/token tùy ý.
    for v_nested in select key,value from jsonb_each(coalesce(v_result,'{}'::jsonb)) where key in ('steps','metrics','dangerErrors','timeline','fps','recommendedSkill') loop
      if v_nested.value = 'null'::jsonb then continue; end if;
      v_keys := case v_nested.key
        when 'steps' then array['id','label','status','detail']
        when 'metrics' then array['meanRateBpm','inTargetPct','longestPauseSec','handsOffCount','depth','holdDurationSec','liftCount','offTargetSec']
        when 'dangerErrors' then array['code','label','shortLabel','atSec','resolvedAfterSec']
        when 'timeline' then array['atSec','label','severity','chipLabel']
        when 'fps' then array['avg','min','throttled']
        when 'recommendedSkill' then array['module','level','skillId','label'] end;
      if v_nested.key in ('steps','dangerErrors','timeline') then
        if jsonb_typeof(v_nested.value)<>'array' then raise exception 'invalid_items' using errcode='22023'; end if;
        for v_entry in select value from jsonb_array_elements(v_nested.value) loop
          if jsonb_typeof(v_entry)<>'object' then raise exception 'invalid_items' using errcode='22023'; end if;
          if exists (select 1 from jsonb_each(v_entry) e where e.key <> all(v_keys) or jsonb_typeof(e.value) in ('object','array')) then
            raise exception 'invalid_items' using errcode='22023';
          end if;
        end loop;
      else
        if jsonb_typeof(v_nested.value)<>'object' then raise exception 'invalid_items' using errcode='22023'; end if;
        if exists (select 1 from jsonb_each(v_nested.value) e where e.key <> all(v_keys) or jsonb_typeof(e.value) in ('object','array')) then
          raise exception 'invalid_items' using errcode='22023';
        end if;
      end if;
    end loop;
    if exists (select 1 from jsonb_each(coalesce(v_result,'{}'::jsonb)) e where e.key not in ('steps','metrics','dangerErrors','timeline','fps','recommendedSkill') and jsonb_typeof(e.value) in ('object','array')) then
      raise exception 'invalid_items' using errcode='22023';
    end if;
    v_status := 'unverifiable';
    v_valid := octet_length(v_result::text) <= 65536
      and not exists (select 1 from jsonb_path_query(v_result, '$.** ? (@.type() == "string")') str
                      where octet_length(str #>> '{}') > 256);
    begin
      v_session := (v_item->>'sessionId')::uuid;
      v_student := (v_item->>'studentId')::uuid;
      v_id := (v_result->>'id')::uuid;
      v_level := (v_result->>'level')::smallint;
      v_time := (v_result->>'timestamp')::timestamptz;
      if v_valid and jsonb_typeof(v_result->'durationSec')='number' and (v_result->>'durationSec')::numeric >= 0
        and jsonb_typeof(v_item->'classId')='string' and jsonb_typeof(v_item->'sessionId')='string'
        and jsonb_typeof(v_item->'studentId')='string' and jsonb_typeof(v_result->'id')='string'
        and jsonb_typeof(v_result->'module')='string' and jsonb_typeof(v_result->'level')='number'
        and jsonb_typeof(v_result->'outcome')='string' and jsonb_typeof(v_result->'timestamp')='string'
        and to_jsonb(v_level) = v_result->'level'
        and (v_item->>'classId')::uuid = p_class_id and v_session is not null and v_student is not null and v_id is not null
        and v_result->>'module' in ('cpr','cam-mau') and v_level between 1 and 3
        and v_result->>'outcome' in ('pass','fail','interrupted') and v_time is not null
        and v_result->>'timestamp' ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$'
        and exists (select 1 from public.class_sessions cs where cs.id=v_session and cs.class_id=p_class_id)
        and exists (select 1 from public.students st where st.id=v_student and st.class_id=p_class_id)
      then
        v_status := private.compare_pending_result(p_class_id,v_session,v_student,v_id,v_result->>'module',v_level,v_result->>'outcome',v_time,
          v_result - array['id','module','level','outcome','timestamp']);
      end if;
    exception when invalid_text_representation or numeric_value_out_of_range or datetime_field_overflow or invalid_datetime_format then
      v_status := 'unverifiable';
    end;
    insert into private.reconciliation_audit(class_id,actor_id,reason,fingerprint,status)
    values (p_class_id,v_uid,v_reason,encode(sha256(convert_to(v_item::text,'UTF8')),'hex'),v_status);
    v_rows := v_rows || jsonb_build_array(jsonb_build_object('index',v_index,'status',v_status));
    v_index := v_index + 1;
  end loop;
  return jsonb_build_object('results',v_rows);
end $$;
revoke all on function public.reconcile_pending_results(uuid,jsonb,text) from public, anon, authenticated, service_role;
grant execute on function public.reconcile_pending_results(uuid,jsonb,text) to authenticated;
