begin;

select plan(23);

insert into auth.users (id, aud, role, email)
values
  ('dddddddd-dddd-4ddd-8ddd-000000000011', 'authenticated', 'authenticated', 'test-d3a-a@aidright.test'),
  ('dddddddd-dddd-4ddd-8ddd-000000000012', 'authenticated', 'authenticated', 'test-d3a-b@aidright.test'),
  ('dddddddd-dddd-4ddd-8ddd-000000000013', 'authenticated', 'authenticated', 'test-d3a-khong-phai-giang-vien@aidright.test');

insert into public.orgs (id, name)
values ('dddddddd-dddd-4ddd-8ddd-000000000001', 'Đơn vị kiểm thử Đ3A');

insert into public.instructors (id, org_id, display_name)
values
  ('dddddddd-dddd-4ddd-8ddd-000000000011', 'dddddddd-dddd-4ddd-8ddd-000000000001', 'Giảng viên Đ3A A'),
  ('dddddddd-dddd-4ddd-8ddd-000000000012', 'dddddddd-dddd-4ddd-8ddd-000000000001', 'Giảng viên Đ3A B');

create temp table _d3a_rpc_result (scenario text primary key, result jsonb);
grant insert, select on table _d3a_rpc_result to authenticated;

select ok(
  to_regprocedure('public.create_class_atomic(jsonb,jsonb,jsonb)') is not null,
  'Đ3A có đúng chữ ký RPC tạo lớp'
);

select ok(
  (select p.prosecdef and p.proconfig @> array['search_path=public, pg_temp']
   from pg_catalog.pg_proc p
   where p.oid = to_regprocedure('public.create_class_atomic(jsonb,jsonb,jsonb)')),
  'RPC dùng SECURITY DEFINER với search_path cố định'
);

select ok(
  not exists (
    select 1
    from pg_catalog.pg_proc p
    cross join lateral pg_catalog.aclexplode(coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))) a
    where p.oid = to_regprocedure('public.create_class_atomic(jsonb,jsonb,jsonb)')
      and a.grantee = 0 and a.privilege_type = 'EXECUTE'
  ),
  'PUBLIC không có quyền EXECUTE'
);

select is(
  has_function_privilege('anon', to_regprocedure('public.create_class_atomic(jsonb,jsonb,jsonb)'), 'EXECUTE'),
  false,
  'anon không có quyền EXECUTE'
);

select is(
  has_function_privilege('authenticated', to_regprocedure('public.create_class_atomic(jsonb,jsonb,jsonb)'), 'EXECUTE'),
  true,
  'authenticated có quyền EXECUTE'
);

select is(
  has_function_privilege('service_role', to_regprocedure('public.create_class_atomic(jsonb,jsonb,jsonb)'), 'EXECUTE'),
  true,
  'service_role có quyền EXECUTE'
);

set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{}';
set local role service_role;

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A thiếu định danh"}', '[]', '[{"kind":"tap"}]')$$,
  '42501', 'not_owner', 'service_role thiếu auth.uid không chọn được chủ lớp'
);

reset role;
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-000000000013","role":"authenticated"}';
set local role authenticated;

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A ngoài quyền"}', '[]', '[{"kind":"tap"}]')$$,
  '42501', 'not_owner', 'tài khoản không có hồ sơ giảng viên bị từ chối'
);

set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-000000000011","role":"authenticated"}';

select lives_ok(
  $$insert into _d3a_rpc_result values ('minors', public.create_class_atomic(
    '{"name":" Đ3A dưới 18 ","instructor_id":"dddddddd-dddd-4ddd-8ddd-000000000012","under18":true,"status":"done"}',
    '[{"code":"HS-01","display_name":"Tên kiểm thử","class_id":"dddddddd-dddd-4ddd-8ddd-000000000021","is_temp":true},{"code":"HS-02"}]',
    '[{"kind":"tap","scheduled_on":"2026-11-26","status":"da-xong","class_id":"dddddddd-dddd-4ddd-8ddd-000000000021","started_at":"2026-11-26T08:00:00Z","ended_at":"2026-11-26T08:10:00Z","qr_expires_at":"2026-11-26T08:10:00Z"},{"kind":"kiem-tra-sau"}]'
  ))$$,
  'ghi lớp, hai học viên và hai buổi trong một lời gọi'
);

select is(
  (select result #>> '{class,instructor_id}' from _d3a_rpc_result where scenario = 'minors'),
  auth.uid()::text,
  'chủ lớp lấy từ auth.uid và bỏ qua instructor_id từ client'
);

select is(
  (select r.result -> 'class' from _d3a_rpc_result r where r.scenario = 'minors'),
  (select to_jsonb(c) from public.classes c where c.name = 'Đ3A dưới 18' and c.status = 'open'
    and c.under18 and c.kind = 'thuong' and c.assigned_module = 'cpr' and c.assigned_level = 1
    and c.station_count = 1),
  'phản hồi class có dòng đã lưu sau khi áp dụng mặc định DB'
);

select is(
  (select count(*)
   from _d3a_rpc_result r
   cross join lateral jsonb_array_elements(r.result -> 'students') entry
   join public.students s on s.id = (entry ->> 'id')::uuid
   where r.scenario = 'minors' and entry = to_jsonb(s)
     and s.class_id = (r.result #>> '{class,id}')::uuid and s.code in ('HS-01', 'HS-02')
     and s.display_name is null and not s.is_temp and s.merged_into is null),
  2::bigint,
  'học viên dưới 18 chỉ lưu mã số, dùng lớp mới và mặc định trạng thái'
);

select is(
  (select count(*)
   from _d3a_rpc_result r
   cross join lateral jsonb_array_elements(r.result -> 'sessions') entry
   join public.class_sessions cs on cs.id = (entry ->> 'id')::uuid
   where r.scenario = 'minors' and entry = to_jsonb(cs)
     and cs.class_id = (r.result #>> '{class,id}')::uuid
     and ((cs.kind = 'tap' and cs.scheduled_on = date '2026-11-26')
          or (cs.kind = 'kiem-tra-sau' and cs.scheduled_on is null))
     and cs.status = 'chua-bat-dau' and cs.started_at is null and cs.ended_at is null
     and cs.qr_token_hash is null and cs.qr_expires_at is null),
  2::bigint,
  'buổi thuộc lớp mới, có lịch và dùng mặc định trạng thái, thời gian, mã QR'
);

select lives_ok(
  $$insert into _d3a_rpc_result values ('empty', public.create_class_atomic(
    '{"name":"Đ3A danh sách rỗng"}', '[]', '[{"kind":"tap","scheduled_on":"2026-11-26"}]'
  ))$$,
  'chấp nhận tạo lớp với danh sách học viên rỗng'
);

select is(
  (select result -> 'students' from _d3a_rpc_result where scenario = 'empty'),
  '[]'::jsonb,
  'trả về mảng học viên rỗng'
);

select lives_ok(
  $$select public.create_class_atomic('{"name":"Đ3A người lớn"}',
    '[{"code":"HV-01","display_name":"Học viên kiểm thử"}]', '[{"kind":"tap"}]')$$,
  'tạo lớp người lớn có học viên'
);

select is(
  (select s.display_name from public.students s join public.classes c on c.id = s.class_id
   where c.name = 'Đ3A người lớn' and s.code = 'HV-01'),
  'Học viên kiểm thử',
  'giữ tên học viên lớp người lớn'
);

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A lỗi học viên"}',
    '[{"code":"D3A-DUP"},{"code":"D3A-DUP"}]', '[{"kind":"tap"}]')$$,
  '23505', null, 'mã học viên trùng làm giao dịch thất bại'
);

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A lỗi lịch"}',
    '[{"code":"D3A-ROLLBACK"}]', '[{"kind":"tap"},{"kind":"khong-hop-le"}]')$$,
  '23514', null, 'loại buổi sai làm giao dịch thất bại sau bước ghi học viên'
);

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A thiếu lịch"}', '[]', '[]')$$,
  '22023', null, 'từ chối lịch rỗng'
);

reset role;

select is(
  (select count(*) from public.classes where name in ('Đ3A lỗi học viên', 'Đ3A lỗi lịch', 'Đ3A thiếu lịch')),
  0::bigint,
  'rollback toàn bộ lớp khi học viên hoặc lịch thất bại'
);

select is(
  (select count(*) from public.students where code in ('D3A-DUP', 'D3A-ROLLBACK')),
  0::bigint,
  'rollback cả học viên khi phát hiện dữ liệu lịch sai'
);

set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-000000000012","role":"authenticated"}';
set local role authenticated;

select is(
  (select count(*) from public.classes where name = 'Đ3A dưới 18'),
  0::bigint,
  'giảng viên B không đọc được lớp mới của giảng viên A'
);

reset role;
select * from finish();
rollback;
