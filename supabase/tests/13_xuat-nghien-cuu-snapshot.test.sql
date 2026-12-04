begin;
select plan(28);

select has_function('public', 'export_research_snapshot', array['uuid'], 'RPC snapshot có tham số lớp tùy chọn');
select has_table('private', 'research_export_settings', 'công tắc xuất nằm trong schema private');

insert into auth.users (id, aud, role, email) values
  ('e0700000-0000-4000-8000-000000000011', 'authenticated', 'authenticated', 'o07-owner@aidright.test'),
  ('e0700000-0000-4000-8000-000000000012', 'authenticated', 'authenticated', 'o07-other@aidright.test'),
  ('e0700000-0000-4000-8000-000000000013', 'authenticated', 'authenticated', 'o07-not-instructor@aidright.test');
insert into public.orgs (id, name) values ('e0700000-0000-4000-8000-000000000001', 'Synthetic');
insert into public.instructors (id, org_id, display_name) values
  ('e0700000-0000-4000-8000-000000000011', 'e0700000-0000-4000-8000-000000000001', 'Owner'),
  ('e0700000-0000-4000-8000-000000000012', 'e0700000-0000-4000-8000-000000000001', 'Other');
insert into public.classes (id, instructor_id, name, kind, under18) values
  ('e0700000-0000-4000-8000-000000000021', 'e0700000-0000-4000-8000-000000000011', 'Synthetic Intervention', 'thi-diem-can-thiep', false),
  ('e0700000-0000-4000-8000-000000000022', 'e0700000-0000-4000-8000-000000000011', 'Synthetic Control', 'thi-diem-doi-chung', true),
  ('e0700000-0000-4000-8000-000000000023', 'e0700000-0000-4000-8000-000000000011', 'Synthetic Practice', 'thuong', false),
  ('e0700000-0000-4000-8000-000000000024', 'e0700000-0000-4000-8000-000000000012', 'Synthetic Other', 'thi-diem-can-thiep', false);
insert into public.class_sessions (id, class_id, kind) values
  ('e0700000-0000-4000-8000-000000000031', 'e0700000-0000-4000-8000-000000000021', 'tap'),
  ('e0700000-0000-4000-8000-000000000032', 'e0700000-0000-4000-8000-000000000022', 'kiem-tra-truoc'),
  ('e0700000-0000-4000-8000-000000000033', 'e0700000-0000-4000-8000-000000000023', 'tap'),
  ('e0700000-0000-4000-8000-000000000034', 'e0700000-0000-4000-8000-000000000024', 'tap');
insert into public.students (id, class_id, code, display_name) values
  ('e0700000-0000-4000-8000-000000000041', 'e0700000-0000-4000-8000-000000000021', 'PRIVATE-CODE', 'Private Synthetic Student'),
  ('e0700000-0000-4000-8000-000000000042', 'e0700000-0000-4000-8000-000000000022', 'CONSENTED', null),
  ('e0700000-0000-4000-8000-000000000043', 'e0700000-0000-4000-8000-000000000022', 'INCOMPLETE', null),
  ('e0700000-0000-4000-8000-000000000044', 'e0700000-0000-4000-8000-000000000023', 'PRACTICE', null),
  ('e0700000-0000-4000-8000-000000000045', 'e0700000-0000-4000-8000-000000000024', 'OTHER', null),
  ('e0700000-0000-4000-8000-000000000046', 'e0700000-0000-4000-8000-000000000021', 'NO-CONSENT', null);
insert into public.consents (student_id, adult_on, school_on, parent_on) values
  ('e0700000-0000-4000-8000-000000000041', '2026-11-28', null, null),
  ('e0700000-0000-4000-8000-000000000042', null, '2026-11-28', '2026-11-28'),
  ('e0700000-0000-4000-8000-000000000043', null, '2026-11-28', null),
  ('e0700000-0000-4000-8000-000000000044', '2026-11-28', null, null),
  ('e0700000-0000-4000-8000-000000000045', '2026-11-28', null, null);

insert into public.turn_results
  (id, class_session_id, student_id, include_in_research, module, level, outcome, recorded_at, payload)
select
  ('e0700000-0000-4000-8001-' || lpad(n::text, 12, '0'))::uuid,
  'e0700000-0000-4000-8000-000000000031', 'e0700000-0000-4000-8000-000000000041',
  true, 'cpr', 1, 'pass', '2026-11-29T00:30:00+07:00',
  jsonb_build_object(
    'score', n,
    'metrics', jsonb_build_object('meanRateBpm', 110, 'inTargetPct', null, 'depth', 'chưa đo',
      'holdDurationSec', 'Private Synthetic Value', 'privateNote', 'Private Synthetic Note'),
    'dangerErrors', jsonb_build_array(jsonb_build_object('label', 'Private Synthetic Label ' || n))
  )
from generate_series(1003, 1, -1) as series(n);
insert into public.turn_results
  (id, class_session_id, student_id, include_in_research, module, level, outcome, recorded_at, payload)
values
  ('e0700000-0000-4000-8000-000000000061', 'e0700000-0000-4000-8000-000000000032', 'e0700000-0000-4000-8000-000000000042', true, 'cpr', 1, 'pass', '2026-11-28T10:00:00Z', '{"score": 95}'),
  ('e0700000-0000-4000-8000-000000000062', 'e0700000-0000-4000-8000-000000000032', 'e0700000-0000-4000-8000-000000000043', true, 'cpr', 1, 'pass', '2026-11-28T10:00:00Z', '{"score": 96}'),
  ('e0700000-0000-4000-8000-000000000063', 'e0700000-0000-4000-8000-000000000033', 'e0700000-0000-4000-8000-000000000044', true, 'cpr', 1, 'pass', '2026-11-28T10:00:00Z', '{"score": 97}'),
  ('e0700000-0000-4000-8000-000000000064', 'e0700000-0000-4000-8000-000000000034', 'e0700000-0000-4000-8000-000000000045', true, 'cpr', 1, 'pass', '2026-11-28T10:00:00Z', '{"score": 98}'),
  ('e0700000-0000-4000-8000-000000000065', 'e0700000-0000-4000-8000-000000000031', 'e0700000-0000-4000-8000-000000000046', true, 'cpr', 1, 'pass', '2026-11-28T10:00:00Z', '{"score": 99}'),
  ('e0700000-0000-4000-8000-000000000066', 'e0700000-0000-4000-8000-000000000031', 'e0700000-0000-4000-8000-000000000041', false, 'cpr', 1, 'interrupted', '2026-11-28T10:00:00Z', '{"score": 100}');

select is((select array_agg(enabled) from private.research_export_settings), array[false], 'migration tạo đúng một công tắc mặc định tắt');
select ok(not exists (
  select 1 from unnest(array['anon', 'authenticated', 'service_role']) as roles(role_name)
  where has_table_privilege(role_name, 'private.research_export_settings', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
), 'các vai trò API không có quyền trên công tắc');
select ok(not has_function_privilege('anon', 'public.export_research_snapshot(uuid)', 'EXECUTE'), 'anon không thể gọi snapshot');
select ok(not has_function_privilege('anon', 'public.export_research_rows(uuid)', 'EXECUTE'), 'anon không thể gọi RPC cũ');

set local role authenticated;
set local request.jwt.claim.sub = 'e0700000-0000-4000-8000-000000000011';
select throws_ok($$select public.export_research_snapshot()$$,
  '42501', 'research_export_disabled', 'snapshot bị khóa mặc định');
select throws_ok($$select * from public.export_research_rows('e0700000-0000-4000-8000-000000000021')$$,
  '42501', 'research_export_disabled', 'RPC cũ dùng cùng công tắc');
select is((select main_errors from public.export_practice_rows('e0700000-0000-4000-8000-000000000021') where code = 'PRIVATE-CODE'),
  'Private Synthetic Label 1', 'xuất luyện tập vẫn chạy và phân xử lượt đồng hạng theo UUID');

reset role;
update private.research_export_settings set enabled = true;
create temporary table o07_snapshots (label text primary key, snapshot jsonb not null);
grant select, insert on o07_snapshots to authenticated;
set local role authenticated;
insert into o07_snapshots values
  ('all', public.export_research_snapshot()),
  ('class', public.export_research_snapshot('e0700000-0000-4000-8000-000000000021')),
  ('ordinary', public.export_research_snapshot('e0700000-0000-4000-8000-000000000023'));

select is((select snapshot->>'scope' from o07_snapshots where label = 'all'), 'all_owned_pilot_classes', 'scope mặc định gồm các lớp thí điểm của giảng viên');
select is((select snapshot->>'scope' from o07_snapshots where label = 'class'), 'class', 'scope chỉ gồm lớp được chọn');
select ok((select (snapshot->>'exported_at')::timestamptz between transaction_timestamp() and statement_timestamp()
  from o07_snapshots where label = 'class'), 'snapshot ghi thời điểm xuất hợp lệ');
select is((select jsonb_array_length(snapshot->'rows') from o07_snapshots where label = 'all'), 1004, 'đủ trên 1.000 lượt của cả hai lớp thí điểm thuộc chủ lớp');
select is((select jsonb_array_length(snapshot->'rows') from o07_snapshots where label = 'class'), 1003, 'scope một lớp đủ lượt và loại lượt thiếu consent hoặc cờ nghiên cứu');
select is((select snapshot->'rows' from o07_snapshots where label = 'ordinary'), '[]'::jsonb, 'lớp thường trả mảng rỗng');
select is((select snapshot->'rows'->0 from o07_snapshots where label = 'class'),
  jsonb_build_object(
    'participant_ref', left(encode(sha256(convert_to('e0700000-0000-4000-8000-000000000041e0700000-0000-4000-8000-000000000021', 'UTF8')), 'hex'), 10),
    'class_ref', encode(sha256(convert_to('e0700000-0000-4000-8000-000000000021', 'UTF8')), 'hex'),
    'class_name', 'Synthetic Intervention',
    'study_group', 'can-thiep', 'session_kind', 'tap', 'recorded_on', '2026-11-28', 'outcome', 'pass', 'score', 1,
    'metrics', '{"meanRateBpm": 110, "inTargetPct": null, "depth": "chưa đo", "dangerErrorCount": 1}'::jsonb
  ), 'chỉ xuất trường đã duyệt, mã giả danh, ngày UTC và metric hợp lệ');
select is((select array_agg((row->>'score')::int order by position)
  from o07_snapshots, jsonb_array_elements(snapshot->'rows') with ordinality as rows(row, position)
  where label = 'class'), array(select generate_series(1, 1003)), 'UUID phân xử đủ 1.003 lượt đồng mốc theo thứ tự cố định');
select is((select snapshot->'rows' from o07_snapshots where label = 'class'),
  public.export_research_snapshot('e0700000-0000-4000-8000-000000000021')->'rows', 'tập dữ liệu không đổi cho cùng thứ tự xuất');
select is((select count(*)::int
  from o07_snapshots, jsonb_array_elements(snapshot->'rows') as rows(row)
  where label = 'all' and row->>'study_group' = 'doi-chung' and row->>'session_kind' = 'kiem-tra-truoc'),
  1, 'lớp dưới 18 chỉ xuất lượt của học viên có cả hai phiếu');
select ok((select snapshot::text not like '%Private Synthetic%' and snapshot::text not like '%PRIVATE-CODE%'
  and snapshot::text not like '%e0700000-%' from o07_snapshots where label = 'all'),
  'snapshot không trả tên, mã học viên, UUID hoặc nhãn tự do trong payload');
select is((select jsonb_agg(to_jsonb(row) - 'position' order by position)
  from public.export_research_rows('e0700000-0000-4000-8000-000000000021') with ordinality
    as row(participant_ref, study_group, session_kind, recorded_on, outcome, score, metrics, position)),
  (select jsonb_agg(row - 'class_ref' - 'class_name' order by position)
  from o07_snapshots, jsonb_array_elements(snapshot->'rows') with ordinality as rows(row, position) where label = 'class'),
  'RPC cũ giữ đúng các trường và thứ tự của scope một lớp');

select throws_ok($$select public.export_research_snapshot('e0700000-0000-4000-8000-000000000024')$$,
  '42501', 'not_owner', 'không xuất được lớp của giảng viên khác');
select throws_ok($$select public.export_research_snapshot('e0700000-0000-4000-8000-000000000099')$$,
  '42501', 'not_owner', 'không tiết lộ lớp không tồn tại');
select throws_ok($$select * from public.export_research_rows(null)$$,
  '42501', 'not_owner', 'RPC cũ vẫn yêu cầu lớp cụ thể');
set local request.jwt.claim.sub = 'e0700000-0000-4000-8000-000000000013';
select throws_ok($$select public.export_research_snapshot()$$,
  '42501', 'not_owner', 'tài khoản không phải giảng viên không thể xuất scope mặc định');
set local request.jwt.claim.sub = '';
select throws_ok($$select public.export_research_snapshot()$$,
  '42501', 'not_owner', 'yêu cầu phải có danh tính giảng viên');

set local request.jwt.claim.sub = 'e0700000-0000-4000-8000-000000000011';
do $$ begin perform public.withdraw_consent('e0700000-0000-4000-8000-000000000041'); end $$;
select is(jsonb_array_length(public.export_research_snapshot()->'rows'), 1, 'lần xuất mới tôn trọng cập nhật rút đồng ý');

reset role;
delete from private.research_export_settings;
set local role authenticated;
select throws_ok($$select public.export_research_snapshot()$$,
  '42501', 'research_export_disabled', 'thiếu hàng công tắc thì mặc định khóa');

select * from finish();
rollback;
