begin;

-- Chỉ lưu kết quả phân loại và fingerprint, không lưu bản sao kết quả.
alter table private.reconciliation_audit
  add column verification text,
  drop constraint reconciliation_audit_status_check,
  add constraint reconciliation_audit_status_check
    check (status in ('exact_match','pending','conflict','unverifiable',
                      'confirmed_existing','pending_review','rejected'));

create function private.assess_pending_result_batch(
  p_class_id uuid, p_items jsonb, p_reason text, p_event_time boolean
)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_reason text; v_item jsonb; v_result jsonb;
  v_session uuid; v_student uuid; v_id uuid; v_level smallint; v_time timestamptz;
  v_nested record; v_entry jsonb; v_keys text[]; v_valid boolean;
  v_status text; v_rows jsonb := '[]'::jsonb; v_index integer := 0;
  v_station uuid; v_station_text text; v_receiving_station uuid; v_session_status text;
  v_started_at timestamptz; v_ended_at timestamptz; v_student_exists boolean;
  v_verification text;
  v_item_keys text[] := array['classId','sessionId','studentId','result'];
  v_allowed text[] := array['id','module','variant','level','skillId','prop','timestamp','durationSec','outcome','interruptionReason','score','steps','metrics','dangerErrors','timeline','fps','comparisonText','unlockedLevel','recommendedSkill'];
begin
  perform c.id from public.classes c
  where c.id = p_class_id and c.instructor_id = v_uid for share;
  if not found then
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
  if p_event_time then
    v_item_keys := array_append(v_item_keys, 'stationId');
  end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item)<>'object' or exists (select 1 from jsonb_object_keys(v_item) k where k <> all(v_item_keys)) then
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
    v_verification := 'insufficient_original_data';
    v_valid := octet_length(v_result::text) <= 65536
      and not exists (select 1 from jsonb_path_query(v_result, '$.** ? (@.type() == "string")') str
                      where octet_length(str #>> '{}') > 256);

    begin
      v_session := (v_item->>'sessionId')::uuid;
      v_student := (v_item->>'studentId')::uuid;
      v_id := (v_result->>'id')::uuid;
      v_level := (v_result->>'level')::smallint;
      v_time := (v_result->>'timestamp')::timestamptz;
      v_station_text := v_item->>'stationId';
      v_station := v_station_text::uuid;

      if v_valid and jsonb_typeof(v_result->'durationSec')='number' and (v_result->>'durationSec')::numeric >= 0
        and jsonb_typeof(v_item->'classId')='string' and jsonb_typeof(v_item->'sessionId')='string'
        and jsonb_typeof(v_item->'studentId')='string' and jsonb_typeof(v_result->'id')='string'
        and jsonb_typeof(v_result->'module')='string' and jsonb_typeof(v_result->'level')='number'
        and jsonb_typeof(v_result->'outcome')='string' and jsonb_typeof(v_result->'timestamp')='string'
        and (v_station_text is null or jsonb_typeof(v_item->'stationId')='string')
        and to_jsonb(v_level) = v_result->'level'
        and v_session is not null and v_student is not null and v_id is not null
        and v_result->>'module' in ('cpr','cam-mau') and v_level between 1 and 3
        and v_result->>'outcome' in ('pass','fail','interrupted') and v_time is not null
        and v_result->>'timestamp' ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$'
      then
        select cs.status, cs.started_at, cs.ended_at
        into v_session_status, v_started_at, v_ended_at
        from public.class_sessions cs
        where cs.id = v_session and cs.class_id = p_class_id;

        select exists (select 1 from public.students s where s.id = v_student and s.class_id = p_class_id)
        into v_student_exists;

        if (v_item->>'classId')::uuid <> p_class_id or v_session_status is null or not v_student_exists then
          if p_event_time then
            v_status := 'rejected';
            v_verification := 'identity_mismatch';
          end if;
        else
          v_status := private.compare_pending_result(
            p_class_id, v_session, v_student, v_id, v_result->>'module', v_level,
            v_result->>'outcome', v_time, v_result - array['id','module','level','outcome','timestamp']
          );
          if p_event_time and v_status = 'exact_match' then
            if v_station is not null and not exists (
              select 1 from public.stations st where st.id = v_station and st.class_session_id = v_session
            ) then
              v_status := 'conflict';
            else
              select tr.station_id into v_receiving_station
              from public.turn_results tr where tr.id = v_id and tr.class_id = p_class_id;
              v_verification := case
                when v_station is null then 'server_match_without_source_station'
                when v_receiving_station is null then 'server_match_without_receiving_station'
                when v_receiving_station = v_station then 'server_record_match'
                else 'server_match_other_receiving_station'
              end;
              v_status := 'confirmed_existing';
            end if;
          end if;
          if p_event_time and v_status = 'conflict' then
            v_verification := 'uuid_content_conflict';
          end if;

          if p_event_time and v_status = 'pending' then
            if v_station is not null and not exists (
              select 1 from public.stations st where st.id = v_station and st.class_session_id = v_session
            ) then
              v_status := 'rejected';
              v_verification := 'station_mismatch';
            else
              -- Không xác nhận timestamps do thiết bị khai báo. Cửa sổ
              -- server chỉ dùng để phân loại hồ sơ cần giảng viên xem lại.
              v_status := 'pending_review';
              v_verification := case
                when v_started_at is null then 'missing_server_window'
                when v_time < v_started_at or v_time > v_ended_at then 'claimed_outside_window'
                when v_session_status = 'dang-dien-ra' then 'session_open_retry'
                when v_ended_at is null then 'missing_server_window'
                when v_station is null then 'missing_station'
                else 'unverified_completion'
              end;
            end if;
          end if;
        end if;
      end if;
    exception when invalid_text_representation or numeric_value_out_of_range or datetime_field_overflow or invalid_datetime_format then
      v_status := 'unverifiable';
      v_verification := 'insufficient_original_data';
    end;

    if p_event_time and v_status = 'unverifiable' then
      v_status := 'pending_review';
    end if;
    insert into private.reconciliation_audit(class_id,actor_id,reason,checked_at,fingerprint,status,verification)
    values (p_class_id,v_uid,v_reason,clock_timestamp(),encode(sha256(convert_to(v_item::text,'UTF8')),'hex'),
      v_status,case when p_event_time then v_verification end);
    v_rows := v_rows || jsonb_build_array(
      jsonb_build_object('index',v_index,'status',v_status) ||
      case when p_event_time then jsonb_build_object('verification',v_verification) else '{}'::jsonb end
    );
    v_index := v_index + 1;
  end loop;
  return jsonb_build_object('results',v_rows);
end $$;
revoke all on function private.assess_pending_result_batch(uuid,jsonb,text,boolean)
  from public, anon, authenticated, service_role;

create or replace function public.reconcile_pending_results(p_class_id uuid, p_items jsonb, p_reason text)
returns jsonb language sql security definer set search_path = '' as $$
  select private.assess_pending_result_batch(p_class_id,p_items,p_reason,false);
$$;

create function public.assess_offline_recovery(p_class_id uuid, p_items jsonb, p_reason text)
returns jsonb language sql security definer set search_path = '' as $$
  select private.assess_pending_result_batch(p_class_id,p_items,p_reason,true);
$$;
revoke all on function public.assess_offline_recovery(uuid,jsonb,text)
  from public, anon, authenticated, service_role;
grant execute on function public.assess_offline_recovery(uuid,jsonb,text) to authenticated;

commit;
