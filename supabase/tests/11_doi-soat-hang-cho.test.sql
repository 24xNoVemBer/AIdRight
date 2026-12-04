begin;
select plan(18);
insert into auth.users (id,aud,role,email) values
 ('e0500000-0000-4000-8000-000000000011','authenticated','authenticated','o05-owner@aidright.test'),
 ('e0500000-0000-4000-8000-000000000012','authenticated','authenticated','o05-other@aidright.test');
insert into public.orgs (id,name) values ('e0500000-0000-4000-8000-000000000001','Synthetic');
insert into public.instructors (id,org_id,display_name) values
 ('e0500000-0000-4000-8000-000000000011','e0500000-0000-4000-8000-000000000001','Owner'),
 ('e0500000-0000-4000-8000-000000000012','e0500000-0000-4000-8000-000000000001','Other');
insert into public.classes (id,instructor_id,name,kind) values ('e0500000-0000-4000-8000-000000000021','e0500000-0000-4000-8000-000000000011','Synthetic','thuong');
insert into public.class_sessions (id,class_id,kind,status) values ('e0500000-0000-4000-8000-000000000031','e0500000-0000-4000-8000-000000000021','tap','da-xong');
insert into public.students (id,class_id,code,is_temp) values ('e0500000-0000-4000-8000-000000000041','e0500000-0000-4000-8000-000000000021','HV-01',false);
insert into public.turn_results (id,class_session_id,student_id,module,level,outcome,recorded_at,payload) values
 ('e0500000-0000-4000-8000-000000000061','e0500000-0000-4000-8000-000000000031','e0500000-0000-4000-8000-000000000041','cpr',1,'pass','2026-11-28T10:00:00Z','{"durationSec":30,"metrics":{"meanRateBpm":110}}');
insert into public.students (id,class_id,code,is_temp) values ('e0500000-0000-4000-8000-000000000042','e0500000-0000-4000-8000-000000000021','TMP-01',true);
insert into public.turn_results (id,class_session_id,student_id,module,level,outcome,recorded_at,payload) values
 ('e0500000-0000-4000-8000-000000000063','e0500000-0000-4000-8000-000000000031','e0500000-0000-4000-8000-000000000041','cpr',1,'pass','2026-11-28T10:00:00Z','{"durationSec":30,"metrics":{"meanRateBpm":110}}');
insert into private.student_identity_corrections (source_student_id,target_student_id,class_id,actor_id,reason) values
 ('e0500000-0000-4000-8000-000000000042','e0500000-0000-4000-8000-000000000041','e0500000-0000-4000-8000-000000000021','e0500000-0000-4000-8000-000000000011','synthetic');
insert into private.student_identity_correction_results (result_id,source_student_id,class_id) values
 ('e0500000-0000-4000-8000-000000000063','e0500000-0000-4000-8000-000000000042','e0500000-0000-4000-8000-000000000021');
create temporary table o05_items (item jsonb);
insert into o05_items values ('{"classId":"e0500000-0000-4000-8000-000000000021","sessionId":"e0500000-0000-4000-8000-000000000031","studentId":"e0500000-0000-4000-8000-000000000041","result":{"id":"e0500000-0000-4000-8000-000000000061","module":"cpr","level":1,"outcome":"pass","timestamp":"2026-11-28T10:00:00.000Z","durationSec":30,"metrics":{"meanRateBpm":110}}}'::jsonb);
grant select on o05_items to authenticated;
set local role authenticated;
set local request.jwt.claim.sub = 'e0500000-0000-4000-8000-000000000011';
select is((select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',jsonb_build_array(item),'synthetic')->'results'->0->>'status' from o05_items),'exact_match','nội dung server khớp');
select is((select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',jsonb_build_array(jsonb_set(item,'{result,metrics,meanRateBpm}','111')),'synthetic')->'results'->0->>'status' from o05_items),'conflict','khác payload là conflict');
select is((select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',jsonb_build_array(jsonb_set(item,'{result,id}','"e0500000-0000-4000-8000-000000000062"')),'synthetic')->'results'->0->>'status' from o05_items),'pending','không có lượt là pending');
select is((select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',jsonb_build_array(item - 'sessionId'),'synthetic')->'results'->0->>'status' from o05_items),'unverifiable','thiếu buổi không suy đoán');
select is((select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',jsonb_build_array(jsonb_set(jsonb_set(item,'{result,id}','"e0500000-0000-4000-8000-000000000063"'),'{studentId}','"e0500000-0000-4000-8000-000000000042"')),'synthetic')->'results'->0->>'status' from o05_items),'exact_match','source lịch sử khớp provenance');
select is((select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',jsonb_build_array(jsonb_set(item,'{result,id}','"e0500000-0000-4000-8000-000000000063"')),'synthetic')->'results'->0->>'status' from o05_items),'conflict','target hiện tại không giả thành source lịch sử');
select is((select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',jsonb_build_array(jsonb_set(item,'{result,level}','"1"')),'synthetic')->'results'->0->>'status' from o05_items),'unverifiable','level dạng chuỗi không khớp kiểu JSON');
select is((select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',jsonb_build_array(jsonb_set(item,'{result,timestamp}','"2026-11-28T17:00:00+07:00"')),'synthetic')->'results'->0->>'status' from o05_items),'exact_match','offset cùng thời điểm');
select is((select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',jsonb_build_array(jsonb_set(item,'{result,prop}',to_jsonb(repeat('x',257)),true)),'synthetic')->'results'->0->>'status' from o05_items),'unverifiable','chuỗi quá dài không được báo pending hoặc exact');
select is((select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',jsonb_build_array(jsonb_set(item,'{result,durationSec}','"30"')),'synthetic')->'results'->0->>'status' from o05_items),'unverifiable','durationSec sai kiểu không được báo pending hoặc exact');
select throws_ok($$select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021','[]','  ')$$,'22023','reason_required','lý do bắt buộc');
select throws_ok($$select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021','[{"token":"x"}]','synthetic')$$,'22023','invalid_items','khóa lạ bị từ chối');
select throws_ok($$select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',(select jsonb_build_array(jsonb_set(item,'{result,metrics,token}','"secret"',true)) from o05_items),'synthetic')$$,'22023','invalid_items','không nhận token ở key lồng');
select throws_ok($$select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021',(select jsonb_agg('{}'::jsonb) from generate_series(1,101)),'synthetic')$$,'22023','invalid_items','trên 100 mục bị từ chối');
set local request.jwt.claim.sub = 'e0500000-0000-4000-8000-000000000012';
select throws_ok($$select public.reconcile_pending_results('e0500000-0000-4000-8000-000000000021','[]','synthetic')$$,'42501','not_owner','giảng viên khác bị từ chối');
reset role;
select is((select count(*)::int from public.turn_results where id='e0500000-0000-4000-8000-000000000061'),1,'không đổi lượt gốc');
select ok(not has_table_privilege('authenticated','private.reconciliation_audit','SELECT'),'audit riêng tư');
select is((select confdeltype::text from pg_constraint where conrelid='private.reconciliation_audit'::regclass and contype='f'),'r','audit giữ evidence khi xóa lớp');
select * from finish();
rollback;
