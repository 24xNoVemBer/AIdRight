begin;
select plan(20);

insert into auth.users (id, aud, role, email) values
  ('af300000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'recovery-owner@aidright.test'),
  ('af300000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'recovery-other@aidright.test');
insert into public.orgs (id, name) values ('af300000-0000-4000-8000-000000000003', 'Synthetic');
insert into public.instructors (id, org_id, display_name) values
  ('af300000-0000-4000-8000-000000000001', 'af300000-0000-4000-8000-000000000003', 'Synthetic owner'),
  ('af300000-0000-4000-8000-000000000002', 'af300000-0000-4000-8000-000000000003', 'Synthetic other');
insert into public.classes (id, instructor_id, name, station_count) values
  ('af300000-0000-4000-8000-000000000004', 'af300000-0000-4000-8000-000000000001', 'Synthetic closed', 2),
  ('af300000-0000-4000-8000-000000000005', 'af300000-0000-4000-8000-000000000002', 'Synthetic other class', 1);
insert into public.class_sessions (id, class_id, kind, status, started_at, ended_at) values
  ('af300000-0000-4000-8000-000000000011', 'af300000-0000-4000-8000-000000000004', 'tap', 'da-xong',
    '2026-11-29T08:00:00Z', '2026-11-29T10:00:00Z'),
  ('af300000-0000-4000-8000-000000000012', 'af300000-0000-4000-8000-000000000004', 'tap', 'chua-bat-dau', null, null),
  ('af300000-0000-4000-8000-000000000013', 'af300000-0000-4000-8000-000000000005', 'tap', 'chua-bat-dau', null, null);
insert into public.students (id, class_id, code, is_temp) values
  ('af300000-0000-4000-8000-000000000021', 'af300000-0000-4000-8000-000000000004', 'TMP-01', true),
  ('af300000-0000-4000-8000-000000000022', 'af300000-0000-4000-8000-000000000004', 'HV-01', false),
  ('af300000-0000-4000-8000-000000000023', 'af300000-0000-4000-8000-000000000005', 'HV-02', false);
insert into public.stations (id, class_session_id, number, token_hash, closed_at) values
  ('af300000-0000-4000-8000-000000000031', 'af300000-0000-4000-8000-000000000011', 1, 'fixture-recovery', '2026-11-29T10:00:00Z'),
  ('af300000-0000-4000-8000-000000000032', 'af300000-0000-4000-8000-000000000012', 1, 'fixture-recovery-other', '2026-11-29T10:00:00Z'),
  ('af300000-0000-4000-8000-000000000033', 'af300000-0000-4000-8000-000000000011', 2, 'fixture-receiving-other', '2026-11-29T10:00:00Z');
insert into public.turn_results (id, class_session_id, station_id, student_id, module, level, outcome, recorded_at, payload, include_in_research) values
  ('af300000-0000-4000-8000-000000000041', 'af300000-0000-4000-8000-000000000011', 'af300000-0000-4000-8000-000000000031',
    'af300000-0000-4000-8000-000000000021', 'cpr', 1, 'pass', '2026-11-29T09:45:00Z', '{"durationSec":900,"score":80}', false);

create temporary table recovery_sample(item jsonb);
insert into recovery_sample values ('{
 "classId":"af300000-0000-4000-8000-000000000004",
 "sessionId":"af300000-0000-4000-8000-000000000011",
 "studentId":"af300000-0000-4000-8000-000000000021",
 "stationId":"af300000-0000-4000-8000-000000000031",
 "result":{"id":"af300000-0000-4000-8000-000000000041","module":"cpr","level":1,"outcome":"pass","timestamp":"2026-11-29T09:45:00Z","durationSec":900,"score":80}
}'::jsonb);
grant select on recovery_sample to authenticated;
insert into public.turn_results (id, class_session_id, student_id, module, level, outcome, recorded_at, payload)
values ('af300000-0000-4000-8000-000000000043', 'af300000-0000-4000-8000-000000000011',
  'af300000-0000-4000-8000-000000000021', 'cpr', 1, 'pass', '2026-11-29T09:45:00Z', '{"durationSec":900,"score":80}');

create function pg_temp.assess(p_item jsonb) returns jsonb language sql as $$
  select public.assess_offline_recovery('af300000-0000-4000-8000-000000000004', jsonb_build_array(p_item), 'synthetic assessment')->'results'->0
$$;

select is(to_regprocedure('public.assess_offline_recovery(uuid,jsonb,text)') is not null, true, 'contract recovery tồn tại');
select ok(not has_function_privilege('anon',to_regprocedure('public.assess_offline_recovery(uuid,jsonb,text)'),'EXECUTE')
  and not has_function_privilege('service_role',to_regprocedure('public.assess_offline_recovery(uuid,jsonb,text)'),'EXECUTE'), 'RPC chỉ dành cho authenticated');

set local request.jwt.claim.sub = 'af300000-0000-4000-8000-000000000002';
set local role authenticated;
select throws_ok($$select pg_temp.assess(item) from recovery_sample$$,'42501','not_owner','không đối soát lớp của người khác');
set local request.jwt.claim.sub = 'af300000-0000-4000-8000-000000000001';
select is(pg_temp.assess(item)->>'status','confirmed_existing','mất ACK rồi đóng buổi chỉ xác nhận bản ghi cũ') from recovery_sample;
select is(pg_temp.assess(jsonb_set(item,'{result,id}','"af300000-0000-4000-8000-000000000043"'))->>'verification',
 'server_match_without_receiving_station','bản ghi không có trạm nhận vẫn khớp nội dung với nhãn legacy') from recovery_sample;
select is(pg_temp.assess(item - 'stationId')->>'status','confirmed_existing','lượt legacy có thể khớp nội dung đã lưu, thiếu trạm nguồn') from recovery_sample;
select is(pg_temp.assess(jsonb_set(item,'{result,score}','81'))->>'status','conflict','phát hiện cùng UUID nhưng khác nội dung') from recovery_sample;
select is(pg_temp.assess(jsonb_set(item,'{stationId}','"af300000-0000-4000-8000-000000000032"'))->>'status','conflict','phát hiện cùng UUID nhưng khai trạm thuộc buổi khác') from recovery_sample;
select is(pg_temp.assess(jsonb_set(item,'{stationId}','"af300000-0000-4000-8000-000000000033"'))->>'verification',
 'server_match_other_receiving_station','retry qua trạm thay thế cùng buổi vẫn đối chiếu UUID và nội dung') from recovery_sample;
select is(pg_temp.assess(jsonb_set(item,'{sessionId}','"af300000-0000-4000-8000-000000000013"'))->>'status','rejected','buổi thuộc lớp khác bị từ chối') from recovery_sample;
select is(pg_temp.assess(jsonb_set(item,'{studentId}','"af300000-0000-4000-8000-000000000023"'))->>'status','rejected','học viên thuộc lớp khác bị từ chối') from recovery_sample;
select is(pg_temp.assess(jsonb_set(item,'{result,id}','"af300000-0000-4000-8000-000000000042"'))->>'status','pending_review','giờ client trong buổi vẫn cần bằng chứng') from recovery_sample;
select is(pg_temp.assess(jsonb_set(jsonb_set(item,'{result,id}','"af300000-0000-4000-8000-000000000042"'),'{result,timestamp}','"2026-11-29T10:05:00Z"'))->>'verification',
 'claimed_outside_window','lượt bắt đầu trước và hoàn thành sau chỉ là giờ client khai báo') from recovery_sample;
select is(pg_temp.assess(jsonb_set(item - 'stationId','{result,id}','"af300000-0000-4000-8000-000000000042"'))->>'verification',
 'missing_station','lượt legacy không được suy ra trạm') from recovery_sample;
select is(pg_temp.assess(jsonb_set(jsonb_set(item,'{result,id}','"af300000-0000-4000-8000-000000000042"'),'{stationId}','"af300000-0000-4000-8000-000000000032"'))->>'status',
 'rejected','lượt mới khai trạm ngoài buổi bị từ chối') from recovery_sample;
select is(pg_temp.assess(item #- '{result,timestamp}')->>'verification','insufficient_original_data','không suy diễn timestamp thiếu') from recovery_sample;
select lives_ok($$select public.resolve_temp_student('af300000-0000-4000-8000-000000000021','af300000-0000-4000-8000-000000000022','synthetic')$$,'ghép học viên hợp lệ');
select is(pg_temp.assess(item)->>'status','confirmed_existing','xác nhận UUID theo provenance trước ghép') from recovery_sample;
reset role;
select is((select count(*) from public.turn_results where class_id='af300000-0000-4000-8000-000000000004'),2::bigint,'đối soát và retry không tạo dòng mới');
select ok((select count(distinct fingerprint) > 1 and bool_and(actor_id='af300000-0000-4000-8000-000000000001')
  and bool_and(reason='synthetic assessment') and bool_and(checked_at <= clock_timestamp())
  from private.reconciliation_audit where class_id='af300000-0000-4000-8000-000000000004'),'ghi audit fingerprint, actor, lý do và thời điểm');

select * from finish();
rollback;
