begin;
select plan(45);

insert into auth.users(id,aud,role,email) values
  ('af700000-0000-4000-8000-000000000001','authenticated','authenticated','teacher-late-owner@aidright.test'),
  ('af700000-0000-4000-8000-000000000002','authenticated','authenticated','teacher-late-other@aidright.test');
insert into public.orgs(id,name) values ('af700000-0000-4000-8000-000000000003','Synthetic');
insert into public.instructors(id,org_id,display_name) values
  ('af700000-0000-4000-8000-000000000001','af700000-0000-4000-8000-000000000003','Synthetic owner'),
  ('af700000-0000-4000-8000-000000000002','af700000-0000-4000-8000-000000000003','Synthetic other');
insert into public.classes(id,instructor_id,name) values
  ('af700000-0000-4000-8000-000000000004','af700000-0000-4000-8000-000000000001','Synthetic'),
  ('af700000-0000-4000-8000-000000000005','af700000-0000-4000-8000-000000000002','Synthetic other'),
  ('af700000-0000-4000-8000-000000000006','af700000-0000-4000-8000-000000000001','Synthetic archived');
insert into public.class_sessions(id,class_id,kind,status,started_at,ended_at)
select ('af700000-0000-4000-8000-0000000000'||i)::uuid,
       ('af700000-0000-4000-8000-00000000000'||class)::uuid, 'tap','da-xong',
       date_trunc('milliseconds',now())-age-interval '2 hours',date_trunc('milliseconds',now())-age
from (values (11,4,interval '1 hour'),(12,4,interval '25 hours'),(13,4,interval '23 hours 59 minutes'),
             (14,5,interval '1 hour'),(15,6,interval '1 hour')) as e(i,class,age);
insert into public.students(id,class_id,code,is_temp) values
  ('af700000-0000-4000-8000-000000000021','af700000-0000-4000-8000-000000000004','SYN-01',false),
  ('af700000-0000-4000-8000-000000000022','af700000-0000-4000-8000-000000000004','SYN-TMP',true),
  ('af700000-0000-4000-8000-000000000023','af700000-0000-4000-8000-000000000005','SYN-OTHER',false),
  ('af700000-0000-4000-8000-000000000024','af700000-0000-4000-8000-000000000006','SYN-ARCHIVE',false);
insert into public.stations(id,class_session_id,number,token_hash,closed_at)
select ('af700000-0000-4000-8000-0000000000'||(i+20))::uuid,
       ('af700000-0000-4000-8000-0000000000'||i)::uuid,1,'synthetic-review-'||i,now()
from generate_series(11,15) i;
update public.classes set status='done',archived_at=now()
where id='af700000-0000-4000-8000-000000000006';

create temporary table late_examples(tag text primary key,item jsonb);
insert into late_examples
select e.tag,jsonb_build_object(
  'classId',s.class_id,'sessionId',s.id,'stationId',st.id,
  'studentId',('af700000-0000-4000-8000-0000000000'||e.student)::uuid,
  'result',jsonb_build_object(
    'id',('af700000-0000-4000-8000-0000000000'||e.result)::uuid,
    'module','cpr','level',1,'outcome','pass','timestamp',
    to_char((s.ended_at + e.offset_time) at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'durationSec',120,
    'steps','[]'::jsonb,'dangerErrors','[]'::jsonb,'timeline','[]'::jsonb,
    'metrics','{"meanRateBpm":null,"inTargetPct":null,"longestPauseSec":null,"handsOffCount":0,"depth":"chưa đo"}'::jsonb,
    'fps','{"avg":null}'::jsonb))
from (values ('accept',51,11,21,interval '-45 minutes'),
             ('exact_close',52,11,21,interval '0'),
             ('after_close',53,11,21,interval '1 minute'),
             ('expired',54,12,21,interval '-1 hour'),
             ('near',55,13,21,interval '-1 hour'),
             ('rollback',56,11,21,interval '-1 hour'),
             ('rejected',57,11,21,interval '-1 hour'),
             ('merged',58,11,22,interval '-1 hour'),
             ('archive',59,15,24,interval '-1 hour'),
             ('start',60,11,21,interval '-2 hours'),
             ('unassessed',61,11,21,interval '-1 hour')) as e(tag,result,session,student,offset_time)
join public.class_sessions s on s.id=('af700000-0000-4000-8000-0000000000'||e.session)::uuid
join public.stations st on st.class_session_id=s.id;
grant select on late_examples to authenticated, anon, service_role;

create function pg_temp.assess(item jsonb) returns jsonb language sql as $$
  select public.assess_offline_recovery((item->>'classId')::uuid,jsonb_build_array(item),'Synthetic assessment')->'results'->0;
$$;
create function pg_temp.review(item jsonb, decision text default 'accept',
  basis text default 'teacher_observed', reason text default 'Synthetic observation')
returns jsonb language sql as $$
  select public.review_offline_recovery((item->>'classId')::uuid,item,
    encode(sha256(convert_to(item::text,'UTF8')),'hex'),decision,basis,reason);
$$;

select has_function('public','review_offline_recovery', array['uuid','jsonb','text','text','text','text'],'có RPC duyệt riêng');
select ok(not has_function_privilege('anon','public.review_offline_recovery(uuid,jsonb,text,text,text,text)','EXECUTE')
  and not has_function_privilege('service_role','public.review_offline_recovery(uuid,jsonb,text,text,text,text)','EXECUTE')
  and has_function_privilege('authenticated','public.review_offline_recovery(uuid,jsonb,text,text,text,text)','EXECUTE'),
  'quyền thực dụng chỉ authenticated');
select ok(not has_table_privilege('authenticated','private.late_recovery_reviews','INSERT')
  and not has_table_privilege('service_role','private.late_recovery_reviews','UPDATE'),
  'audit chỉ ghi qua contract');

set local role anon;
select throws_ok($$select pg_temp.review(item) from late_examples where tag='accept'$$,'42501',null,'anon và station auth không gọi được');
reset role;
set local role service_role;
select throws_ok($$select pg_temp.review(item) from late_examples where tag='accept'$$,'42501',null,'service role không được shortcut RPC');
reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'af700000-0000-4000-8000-000000000099';
select throws_ok($$select pg_temp.review(item) from late_examples where tag='accept'$$,'42501','not_owner','JWT không sở hữu lớp bị chặn');
set local request.jwt.claim.sub = 'af700000-0000-4000-8000-000000000002';
select throws_ok($$select pg_temp.review(item) from late_examples where tag='accept'$$,'42501','not_owner','giảng viên lớp khác bị chặn');
set local request.jwt.claim.sub = 'af700000-0000-4000-8000-000000000001';
select throws_ok($$insert into public.turn_results(class_session_id,student_id,module,level,outcome)
  values ('af700000-0000-4000-8000-000000000011','af700000-0000-4000-8000-000000000021','cpr',1,'pass')$$,
  '42501',null,'browser không INSERT trực tiếp');
select throws_ok($$select pg_temp.review(item) from late_examples where tag='unassessed'$$,
  '22023','assessment_required','phải có assessment của actor trên đúng fingerprint');

select throws_ok($$select pg_temp.review(jsonb_set(item,'{sessionId}','"af700000-0000-4000-8000-000000000014"'))
  from late_examples where tag='accept'$$,'22023','review_not_eligible','review từ chối buổi lớp khác');
select throws_ok($$select pg_temp.review(jsonb_set(item,'{studentId}','"af700000-0000-4000-8000-000000000023"'))
  from late_examples where tag='accept'$$,'22023','review_not_eligible','review từ chối học viên lớp khác');
select throws_ok($$select pg_temp.review(jsonb_set(item,'{stationId}','"af700000-0000-4000-8000-000000000034"'))
  from late_examples where tag='accept'$$,'22023','review_not_eligible','review từ chối trạm ngoài buổi');
select is(pg_temp.assess(item)->>'can_accept','true','lượt đủ điều kiện có nút duyệt') from late_examples where tag='accept';
select throws_ok($$select pg_temp.review(item,'accept',null) from late_examples where tag='accept'$$,
  '22023','evidence_required','accept thiếu bằng chứng bị chặn');
select throws_ok($$select pg_temp.review(item,'accept','teacher_observed',' ') from late_examples where tag='accept'$$,
  '22023','reason_required','accept thiếu lý do bị chặn');
select throws_ok($$select public.review_offline_recovery((item->>'classId')::uuid,
  jsonb_set(item,'{result,timestamp}','"2026-01-01T10:00:00Z"'),pg_temp.assess(item)->>'fingerprint','accept','teacher_observed','Synthetic')
  from late_examples where tag='accept'$$,'22023','fingerprint_mismatch','giờ bị sửa sau assessment thay fingerprint');
select throws_ok($$select pg_temp.review(item || '{"actorId":"af700000-0000-4000-8000-000000000002"}') from late_examples where tag='accept'$$,
  '22023','invalid_items','không nhận actor từ client');
select is(pg_temp.review(item)->>'status','accepted_late','duyệt trong cửa sổ và 24 giờ') from late_examples where tag='accept';
select is(pg_temp.review(item)->>'status','accepted_late','retry mất ACK trả cùng quyết định') from late_examples where tag='accept';
select is(pg_temp.review(item,'reject','insufficient_evidence')->>'status','accepted_late','quyết định sau nhận kết quả đã kết thúc') from late_examples where tag='accept';
select is(pg_temp.assess(item)->>'status','confirmed_existing','assessment giữ xác nhận ACK') from late_examples where tag='accept';
select throws_ok($$select pg_temp.review(jsonb_set(item,'{result,durationSec}','500')) from late_examples where tag='accept'$$,
  '23505','result_id_conflict','UUID cùng nhưng khác nội dung bị chặn');

select is(pg_temp.assess(item)->>'can_accept','false','hoàn thành đúng lúc đóng không hợp lệ') from late_examples where tag='exact_close';
select throws_ok($$select pg_temp.review(item) from late_examples where tag='after_close'$$,
  '22023','review_not_eligible','bắt đầu trước nhưng hoàn thành sau bị chặn');
select throws_ok($$select pg_temp.review(item #- '{result,timestamp}') from late_examples where tag='after_close'$$,
  '22023','review_not_eligible','thiếu timestamp phải giữ chờ');
select is(pg_temp.assess(item)->>'verification','review_window_expired','server xác định đã quá hạn') from late_examples where tag='expired';
select throws_ok($$select pg_temp.review(item) from late_examples where tag='expired'$$,
  '22023','review_window_expired','không duyệt khi hết 24 giờ');
select is(pg_temp.assess(item)->>'can_accept','true','còn trong phút cuối vẫn đủ điều kiện') from late_examples where tag='near';
select is(pg_temp.review(item,'accept','supervisor_confirmed')->>'status','accepted_late','căn cứ giám sát trong phút cuối') from late_examples where tag='near';
select is(pg_temp.assess(item)->>'can_accept','true','hoàn thành đúng lúc bắt đầu hợp lệ') from late_examples where tag='start';
select is(pg_temp.assess(jsonb_set(item,'{result,score}','"100"'))->>'verification','invalid_payload','chặn biến kiểu schema Edge khi ghi mới') from late_examples where tag='start';
select is(pg_temp.assess(item)->>'can_reject','true','có thể từ chối lượt cùng định danh') from late_examples where tag='rejected';
select is(pg_temp.review(item,'reject','insufficient_evidence')->>'status','rejected','từ chối ghi audit, không tạo lượt') from late_examples where tag='rejected';
select is(pg_temp.review(item)->>'status','rejected','accept sau reject không ghi đè') from late_examples where tag='rejected';
select is(pg_temp.assess(item)->>'verification','class_archived','lớp archive không đủ điều kiện') from late_examples where tag='archive';
select public.resolve_temp_student('af700000-0000-4000-8000-000000000022','af700000-0000-4000-8000-000000000021','Synthetic');
select is(pg_temp.assess(item)->>'verification','source_student_merged','nguồn đã ghép không dùng cho lượt mới') from late_examples where tag='merged';

reset role;
insert into public.turn_results(id,class_session_id,station_id,student_id,module,level,outcome,recorded_at,payload,include_in_research)
select (item->'result'->>'id')::uuid,(item->>'sessionId')::uuid,(item->>'stationId')::uuid,(item->>'studentId')::uuid,
  'cpr',1,'pass',(item->'result'->>'timestamp')::timestamptz,
  (item->'result')-array['id','module','level','outcome','timestamp'],true
from late_examples where tag='expired';
set local role authenticated;
select is(pg_temp.review(item)->>'status','confirmed_existing','ACK chính xác vẫn được xác nhận sau deadline') from late_examples where tag='expired';
reset role;
select ok(
  (select count(*) from private.late_recovery_reviews) = 3
  and (select count(*) from public.turn_results where id in ('af700000-0000-4000-8000-000000000051','af700000-0000-4000-8000-000000000055')
       and not include_in_research) = 2
  and (select include_in_research from public.turn_results where id='af700000-0000-4000-8000-000000000054'),
  'mỗi quyết định đúng một audit, cờ cũ giữ nguyên, lượt mới chỉ training'
);

select is((select count(*) from public.turn_results tr join late_examples e
  on tr.id=(e.item->'result'->>'id')::uuid
  and tr.recorded_at=(e.item->'result'->>'timestamp')::timestamptz
  and tr.payload=(e.item->'result')-array['id','module','level','outcome','timestamp']
  and tr.station_id=(e.item->>'stationId')::uuid
  and tr.student_id=(e.item->>'studentId')::uuid
  where e.tag in ('accept','near')),2::bigint,'giữ timestamp, UUID, payload, trạm và học viên');
select throws_ok($$insert into public.turn_results(id,class_session_id,station_id,student_id,module,level,outcome)
  values ('af700000-0000-4000-8000-000000000057','af700000-0000-4000-8000-000000000011',
    'af700000-0000-4000-8000-000000000031','af700000-0000-4000-8000-000000000021','cpr',1,'pass')$$,
  '23505','result_id_conflict','ngay cả đường ghi đặc quyền không ghi lại UUID bị từ chối cùng lớp');

create function pg_temp.fail_review_audit() returns trigger language plpgsql as $$
begin
  raise exception 'synthetic_audit_failure' using errcode='P0001';
end;
$$;
create trigger test_fail_review_audit before insert on private.late_recovery_reviews
  for each row execute function pg_temp.fail_review_audit();
set local role authenticated;
select pg_temp.assess(item) is not null from late_examples where tag='rollback';
select throws_ok($$select pg_temp.review(item) from late_examples where tag='rollback'$$,
  'P0001','synthetic_audit_failure','lỗi audit rollback toàn bộ lượt');
reset role;
select ok(not exists (select 1 from public.turn_results where id='af700000-0000-4000-8000-000000000056')
  and not exists (select 1 from private.late_recovery_reviews where result_id='af700000-0000-4000-8000-000000000056'),
  'không có lượt hoặc audit orphan sau rollback');

set local role authenticated;
select throws_ok($$select public.start_class_session('af700000-0000-4000-8000-000000000012')$$,
  '22023','session_already_ended','buổi terminal không mở lại để gia hạn recovery');
select lives_ok($$select public.end_class_session('af700000-0000-4000-8000-000000000011')$$,
  'retry đóng buổi giữ nguyên thời điểm đóng');
reset role;
select throws_ok($$update public.class_sessions set ended_at=now()
  where id='af700000-0000-4000-8000-000000000011'$$,
  '22023','session_already_ended','đường đặc quyền giữ nguyên cửa sổ buổi đã đóng');

select * from finish();
rollback;
