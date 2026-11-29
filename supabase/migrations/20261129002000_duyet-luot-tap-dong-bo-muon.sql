begin;

create table private.late_recovery_reviews (
  result_id uuid not null,
  class_id uuid not null references public.classes(id) on delete restrict,
  session_id uuid not null,
  student_id uuid not null,
  station_id uuid not null,
  actor_id uuid not null,
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  disposition text not null check (disposition in ('accepted_late','rejected')),
  evidence_type text not null check (evidence_type in ('teacher_observed','supervisor_confirmed','insufficient_evidence')),
  reason text not null check (char_length(reason) between 1 and 200),
  claimed_at_text text not null,
  reviewed_at timestamptz not null,
  accepted_result_id uuid references public.turn_results(id) on delete restrict,
  primary key (class_id,result_id),
  check (
    (disposition = 'accepted_late' and accepted_result_id is not null
      and accepted_result_id = result_id and evidence_type <> 'insufficient_evidence')
    or (disposition = 'rejected' and accepted_result_id is null)
  )
);

create index late_recovery_reviews_accepted_idx on private.late_recovery_reviews (accepted_result_id)
  where accepted_result_id is not null;
create index reconciliation_audit_assessed_item_idx
  on private.reconciliation_audit (class_id, actor_id, fingerprint)
  where status = 'pending_review';

alter table private.late_recovery_reviews enable row level security;
revoke all on private.late_recovery_reviews from public, anon, authenticated, service_role;

-- The 01900 classifier checks allowed keys and envelope sizes. These rules check
-- the leaf types/domains needed before a new payload can enter turn_results.
create function private.recovery_fields_match(p_object jsonb, p_rules jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(pg_catalog.jsonb_typeof(p_object) = 'object', false)
    and not exists (
      select 1
      from pg_catalog.jsonb_each_text(p_rules) as rule(key, kind)
      cross join lateral (select p_object->rule.key as value) as field
      where not coalesce(
        case left(rule.kind, 1)
          when '?' then field.value is null or field.value = 'null'::jsonb
            or case substr(rule.kind, 2)
              when 'text' then jsonb_typeof(field.value) = 'string'
              when 'count' then jsonb_typeof(field.value) = 'number' and field.value >= '0'::jsonb
              when 'pct' then jsonb_typeof(field.value) = 'number' and field.value between '0'::jsonb and '100'::jsonb
              when 'level' then field.value in ('1'::jsonb, '2'::jsonb, '3'::jsonb)
              when 'object' then jsonb_typeof(field.value) = 'object'
              when 'bool' then jsonb_typeof(field.value) = 'boolean'
            end
          else case rule.kind
            when 'text' then jsonb_typeof(field.value) = 'string'
            when 'nonempty' then jsonb_typeof(field.value) = 'string' and btrim(p_object->>rule.key) <> ''
            when 'count' then jsonb_typeof(field.value) = 'number' and field.value >= '0'::jsonb
            when 'nullable_count' then field.value = 'null'::jsonb or (jsonb_typeof(field.value) = 'number' and field.value >= '0'::jsonb)
            when 'nullable_pct' then field.value = 'null'::jsonb or (jsonb_typeof(field.value) = 'number' and field.value between '0'::jsonb and '100'::jsonb)
            when 'level' then field.value in ('1'::jsonb, '2'::jsonb, '3'::jsonb)
            when 'array' then jsonb_typeof(field.value) = 'array'
          end
        end, false)
    );
$$;
revoke all on function private.recovery_fields_match(jsonb,jsonb) from public, anon, authenticated, service_role;

create function private.recovery_result_schema_matches(p_result jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  v_entry jsonb;
begin
  if not private.recovery_fields_match(p_result, '{
    "steps":"array","dangerErrors":"array","timeline":"array",
    "score":"?pct","unlockedLevel":"?level","comparisonText":"?text","variant":"?text",
    "skillId":"?text","prop":"?text","interruptionReason":"?text","recommendedSkill":"?object"
  }') then return false; end if;
  if p_result->>'variant' is not null and p_result->>'variant' not in ('nguoi-lon','tre-em','duoi-nuoc','mac-dinh') then
    return false;
  end if;
  if not private.recovery_fields_match(p_result->'metrics', '{
    "meanRateBpm":"nullable_count","inTargetPct":"nullable_pct","longestPauseSec":"nullable_count",
    "handsOffCount":"count","holdDurationSec":"?count","liftCount":"?count","offTargetSec":"?count"
  }') or p_result->'metrics'->>'depth' is distinct from 'chưa đo'
    or not private.recovery_fields_match(p_result->'fps', '{"avg":"nullable_count","min":"?count","throttled":"?bool"}')
    or p_result->'fps'->'throttled' = 'null'::jsonb then
    return false;
  end if;
  if p_result->>'recommendedSkill' is not null and (
    not private.recovery_fields_match(p_result->'recommendedSkill', '{"module":"text","level":"level","skillId":"nonempty","label":"text"}')
    or p_result->'recommendedSkill'->>'module' not in ('cpr','cam-mau')
  ) then return false; end if;
  for v_entry in select value from jsonb_array_elements(p_result->'steps') loop
    if not private.recovery_fields_match(v_entry, '{"id":"nonempty","label":"text","status":"text","detail":"?text"}')
      or v_entry->>'status' not in ('ok','fail','warn','unseen','unscored') then return false; end if;
  end loop;
  for v_entry in select value from jsonb_array_elements(p_result->'dangerErrors') loop
    if not private.recovery_fields_match(v_entry, '{"code":"nonempty","label":"text","atSec":"count","shortLabel":"?text","resolvedAfterSec":"?count"}') then
      return false;
    end if;
  end loop;
  for v_entry in select value from jsonb_array_elements(p_result->'timeline') loop
    if not private.recovery_fields_match(v_entry, '{"atSec":"count","label":"text","severity":"text","chipLabel":"?text"}')
      or v_entry->>'severity' not in ('info','warn','danger') then return false; end if;
  end loop;
  return true;
end;
$$;
revoke all on function private.recovery_result_schema_matches(jsonb) from public, anon, authenticated, service_role;

-- Qualify metadata by the owner-checked class. Keep 01900 verification on
-- legacy rows, particularly exact matches which do not need a deadline.
create function private.late_recovery_details(p_class_id uuid,p_item jsonb,p_assessment jsonb,p_now timestamptz)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_id uuid; v_session uuid; v_student uuid; v_station uuid; v_claim timestamptz;
  v_status text := p_assessment->>'status';
  v_verification text := p_assessment->>'verification';
  v_fingerprint text := encode(sha256(convert_to(p_item::text,'UTF8')),'hex');
  v_session_row public.class_sessions%rowtype;
  v_student_row public.students%rowtype;
  v_review private.late_recovery_reviews%rowtype;
  v_archived boolean;
  v_can_accept boolean := false;
  v_can_reject boolean := false;
  v_final boolean := false;
  v_verified_station boolean;
begin
  begin
    v_id := (p_item->'result'->>'id')::uuid;
    v_session := (p_item->>'sessionId')::uuid;
    v_student := (p_item->>'studentId')::uuid;
    v_station := (p_item->>'stationId')::uuid;
    v_claim := (p_item->'result'->>'timestamp')::timestamptz;
  exception when invalid_text_representation or datetime_field_overflow or invalid_datetime_format then
    return p_assessment || jsonb_build_object('can_accept',false,'can_reject',false,'final_decision',false);
  end;

  select c.archived_at is not null or c.status <> 'open' into v_archived
  from public.classes c where c.id = p_class_id;
  select cs.* into v_session_row from public.class_sessions cs
  where cs.id = v_session and cs.class_id = p_class_id;
  select s.* into v_student_row from public.students s
  where s.id = v_student and s.class_id = p_class_id;
  select r.* into v_review from private.late_recovery_reviews r where r.result_id = v_id and r.class_id = p_class_id;

  if v_review.result_id is not null and v_fingerprint = v_review.fingerprint then
    v_final := true;
    if v_review.disposition = 'rejected' then
      v_status := 'rejected';
      v_verification := 'teacher_review_rejected';
    end if;
  elsif v_review.result_id is not null and v_status <> 'confirmed_existing' then
    v_status := 'conflict';
    v_verification := 'uuid_content_conflict';
  elsif v_status = 'pending_review' and v_verification <> 'insufficient_original_data' then
    select exists (select 1 from public.stations st
      where st.id = v_station and st.class_session_id = v_session and st.closed_at is not null)
    into v_verified_station;

    if v_archived then
      v_verification := 'class_archived';
    elsif v_student_row.merged_into is not null then
      v_verification := 'source_student_merged';
    elsif v_session_row.status = 'da-xong' and v_session_row.started_at is not null
      and v_session_row.ended_at > v_session_row.started_at and v_verified_station then
      if p_now >= v_session_row.ended_at + interval '24 hours' then
        v_verification := 'review_window_expired';
      elsif p_now < v_session_row.ended_at then
        if v_verification <> 'claimed_outside_window' then
          v_verification := 'missing_server_window';
        end if;
      else
        v_can_reject := true;
        if v_claim < v_session_row.started_at or v_claim >= v_session_row.ended_at then
          v_verification := 'claimed_outside_window';
        elsif not private.recovery_result_schema_matches(p_item->'result') then
          v_verification := 'invalid_payload';
        else
          v_can_accept := true;
        end if;
      end if;
    end if;
  end if;

  return p_assessment || jsonb_build_object(
    'status',v_status,'verification',v_verification,'result_id',v_id,'fingerprint',v_fingerprint,
    'student_code',v_student_row.code,'session_kind',v_session_row.kind,
    'session_started_at',v_session_row.started_at,'session_ended_at',v_session_row.ended_at,
    'review_deadline',v_session_row.ended_at + interval '24 hours',
    'can_accept',v_can_accept,'can_reject',v_can_reject,'final_decision',v_final,
    'disposition',v_review.disposition,'reviewed_at',v_review.reviewed_at
  );
end;
$$;
revoke all on function private.late_recovery_details(uuid,jsonb,jsonb,timestamptz) from public, anon, authenticated, service_role;

create or replace function public.assess_offline_recovery(p_class_id uuid,p_items jsonb,p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_assessed jsonb;
  v_row jsonb;
  v_items jsonb := '[]'::jsonb;
  v_now timestamptz;
begin
  v_assessed := private.assess_pending_result_batch(p_class_id,p_items,p_reason,true);
  v_now := clock_timestamp();
  for v_row in select value from jsonb_array_elements(v_assessed->'results') loop
    v_items := v_items || jsonb_build_array(
      private.late_recovery_details(p_class_id,p_items->((v_row->>'index')::integer),v_row,v_now)
    );
  end loop;
  return jsonb_build_object('results',v_items);
end;
$$;

create function public.review_offline_recovery(
  p_class_id uuid,p_item jsonb,p_fingerprint text,p_decision text,p_evidence_type text,p_reason text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_id uuid; v_session uuid; v_student uuid; v_station uuid;
  v_reason text;
  v_claim timestamptz;
  v_result jsonb;
  v_details jsonb;
  v_prior private.late_recovery_reviews%rowtype;
  v_status text;
  v_now timestamptz;
  v_session_kind text;
  v_previously_assessed boolean;
begin
  perform c.id from public.classes c where c.id = p_class_id and c.instructor_id = v_actor for share;
  if not found then raise exception 'not_owner' using errcode = '42501'; end if;

  if p_item is null or jsonb_typeof(p_item) <> 'object' or octet_length(p_item::text) > 65536 + 512 then
    raise exception 'invalid_items' using errcode = '22023';
  end if;
  if p_fingerprint is distinct from encode(sha256(convert_to(p_item::text,'UTF8')),'hex') then
    raise exception 'fingerprint_mismatch' using errcode = '22023';
  end if;
  if p_decision is null or p_decision not in ('accept','reject') then
    raise exception 'invalid_review_decision' using errcode = '22023';
  end if;
  v_result := p_item->'result';
  begin
    v_id := (v_result->>'id')::uuid;
    v_session := (p_item->>'sessionId')::uuid;
    v_student := (p_item->>'studentId')::uuid;
    v_station := (p_item->>'stationId')::uuid;
    v_claim := (v_result->>'timestamp')::timestamptz;
    if (p_item->>'classId')::uuid is distinct from p_class_id
      or v_id is null or v_session is null or v_student is null then
      raise exception 'review_not_eligible' using errcode = '22023';
    end if;
  exception when invalid_text_representation or datetime_field_overflow or invalid_datetime_format then
    raise exception 'review_not_eligible' using errcode = '22023';
  end;

  -- Serialize with normal recording, session lifecycle, student correction and
  -- station changes. Lock the UUID after row locks and before reading the ledger.
  select cs.kind into v_session_kind from public.class_sessions cs
  where cs.id = v_session and cs.class_id = p_class_id for no key update;
  if not found then raise exception 'review_not_eligible' using errcode = '22023'; end if;

  perform s.id from public.students s where s.id = v_student and s.class_id = p_class_id for share;
  if not found then raise exception 'review_not_eligible' using errcode = '22023'; end if;
  if v_station is not null then
    perform st.id from public.stations st where st.id = v_station and st.class_session_id = v_session for share;
    if not found then raise exception 'review_not_eligible' using errcode = '22023'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('aidright:late-review:' || v_id::text,0));
  select r.* into v_prior from private.late_recovery_reviews r where r.result_id = v_id and r.class_id = p_class_id;
  if v_prior.result_id is not null and v_prior.fingerprint = p_fingerprint then
    return jsonb_build_object('result_id',v_id,'fingerprint',p_fingerprint,'status',v_prior.disposition,
      'verification','teacher_attested','reviewed_at',v_prior.reviewed_at);
  end if;

  if exists (select 1 from public.turn_results tr where tr.id = v_id and tr.class_id <> p_class_id) then
    raise exception 'result_id_conflict' using errcode = '23505';
  end if;

  select exists (
    select 1 from private.reconciliation_audit a
    where a.class_id = p_class_id and a.actor_id = v_actor
      and a.fingerprint = p_fingerprint and a.status = 'pending_review'
  ) into v_previously_assessed;
  -- The same classifier is used by assessment and mutation. A successful
  -- terminal retry bypasses this write to assessment audit.
  v_reason := regexp_replace(p_reason,'^[[:space:]]+|[[:space:]]+$','','g');
  if v_reason is null or v_reason = '' or char_length(v_reason) > 200 then
    raise exception 'reason_required' using errcode = '22023';
  end if;
  v_details := private.assess_pending_result_batch(p_class_id,jsonb_build_array(p_item),v_reason,true)->'results'->0;
  v_now := clock_timestamp();
  v_details := private.late_recovery_details(p_class_id,p_item,v_details,v_now);
  if v_details->>'status' = 'confirmed_existing' then
    return jsonb_build_object('result_id',v_id,'fingerprint',p_fingerprint,'status','confirmed_existing',
      'verification',v_details->>'verification','reviewed_at',v_now);
  end if;
  if v_details->>'status' = 'conflict' then
    raise exception 'result_id_conflict' using errcode = '23505';
  end if;
  if v_details->>'verification' = 'review_window_expired' then
    raise exception 'review_window_expired' using errcode = '22023';
  end if;
  if (p_decision = 'accept' and v_details->'can_accept' is distinct from 'true'::jsonb)
    or (p_decision = 'reject' and v_details->'can_reject' is distinct from 'true'::jsonb) then
    raise exception 'review_not_eligible' using errcode = '22023';
  end if;
  if not v_previously_assessed then
    raise exception 'assessment_required' using errcode = '22023';
  end if;
  if p_evidence_type is null or (
    p_evidence_type not in ('teacher_observed','supervisor_confirmed')
    and (p_decision <> 'reject' or p_evidence_type <> 'insufficient_evidence')
  ) then
    raise exception 'evidence_required' using errcode = '22023';
  end if;

  if p_decision = 'accept' then
    insert into public.turn_results (
      id,class_session_id,station_id,student_id,is_test,include_in_research,
      module,level,outcome,recorded_at,received_at,payload
    ) values (
      v_id,v_session,v_station,v_student,v_session_kind <> 'tap',false,
      v_result->>'module',(v_result->>'level')::smallint,v_result->>'outcome',v_claim,v_now,
      v_result - array['id','module','level','outcome','timestamp']
    ) on conflict (id) do nothing;
    if not found then raise exception 'result_id_conflict' using errcode = '23505'; end if;
    v_status := 'accepted_late';
  else
    v_status := 'rejected';
  end if;
  insert into private.late_recovery_reviews (
    result_id,class_id,session_id,student_id,station_id,actor_id,fingerprint,disposition,
    evidence_type,reason,claimed_at_text,reviewed_at,accepted_result_id
  ) values (
    v_id,p_class_id,v_session,v_student,v_station,v_actor,p_fingerprint,v_status,
    p_evidence_type,v_reason,v_result->>'timestamp',v_now,case when v_status = 'accepted_late' then v_id end
  );
  return jsonb_build_object('result_id',v_id,'fingerprint',p_fingerprint,'status',v_status,
    'verification','teacher_attested','reviewed_at',v_now);
end;
$$;
revoke all on function public.review_offline_recovery(uuid,jsonb,text,text,text,text) from public, anon, authenticated, service_role;
grant execute on function public.review_offline_recovery(uuid,jsonb,text,text,text,text) to authenticated;

-- An older client may still attempt to flush the UUID after a teacher rejects
-- it. The normal route holds the session row before INSERT, sharing the lock
-- sequence above even if the session is later reopened through another path.
create function private.block_rejected_recovery_result()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('aidright:late-review:' || new.id::text,0));
  if exists (select 1 from private.late_recovery_reviews r
    where r.class_id = new.class_id and r.result_id = new.id and r.disposition = 'rejected') then
    raise exception 'result_id_conflict' using errcode = '23505';
  end if;
  return new;
end;
$$;
revoke all on function private.block_rejected_recovery_result() from public, anon, authenticated, service_role;
create trigger turn_results_z_check_recovery_disposition
  before insert on public.turn_results
  for each row execute function private.block_rejected_recovery_result();

commit;
