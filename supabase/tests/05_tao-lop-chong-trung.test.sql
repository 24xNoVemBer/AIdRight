begin;

select plan(19);

insert into auth.users (id, aud, role, email)
values
  ('a5a5a5a5-a5a5-45a5-85a5-000000000011', 'authenticated', 'authenticated', 'test-d3a-retry-a@aidright.test'),
  ('a5a5a5a5-a5a5-45a5-85a5-000000000012', 'authenticated', 'authenticated', 'test-d3a-retry-b@aidright.test');

insert into public.orgs (id, name)
values ('a5a5a5a5-a5a5-45a5-85a5-000000000001', 'Đơn vị kiểm thử tạo lớp có retry');

insert into public.instructors (id, org_id, display_name)
values
  ('a5a5a5a5-a5a5-45a5-85a5-000000000011', 'a5a5a5a5-a5a5-45a5-85a5-000000000001', 'Giảng viên retry A'),
  ('a5a5a5a5-a5a5-45a5-85a5-000000000012', 'a5a5a5a5-a5a5-45a5-85a5-000000000001', 'Giảng viên retry B');

create temp table _class_request_results (scenario text primary key, result jsonb);
grant insert, select on _class_request_results to authenticated;

select ok(
  to_regprocedure('public.create_class_atomic(jsonb,jsonb,jsonb,uuid)') is not null
    and to_regprocedure('public.create_class_atomic(jsonb,jsonb,jsonb)') is not null,
  'RPC nhận mã yêu cầu mới đồng thời giữ chữ ký ba đối số'
);

select is(
  has_function_privilege('anon', to_regprocedure('public.create_class_atomic(jsonb,jsonb,jsonb,uuid)'), 'EXECUTE'),
  false, 'anon không có quyền gọi RPC tạo lớp có mã yêu cầu'
);

select ok(
  not has_table_privilege('anon', to_regclass('private.class_creation_requests'), 'SELECT,INSERT,UPDATE,DELETE')
  and not has_table_privilege('authenticated', to_regclass('private.class_creation_requests'), 'SELECT,INSERT,UPDATE,DELETE')
  and not has_table_privilege('service_role', to_regclass('private.class_creation_requests'), 'SELECT,INSERT,UPDATE,DELETE'),
  'các role API không truy cập trực tiếp bản ghi chống trùng'
);

set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{}';
set local role service_role;

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A retry thiếu định danh"}', '[]', '[{"kind":"tap"}]',
      'a5a5a5a5-a5a5-45a5-85a5-000000000099')$$,
  '42501', 'not_owner', 'mã yêu cầu không thay thế quyền giảng viên'
);

reset role;
set local request.jwt.claims = '{"sub":"a5a5a5a5-a5a5-45a5-85a5-000000000011","role":"authenticated"}';
set local role authenticated;

select lives_ok(
  $$insert into _class_request_results values ('original', public.create_class_atomic(
    '{"name":" Đ3A lớp thử lại ", "under18":true, "status":"done"}',
    '[{"code":" HS-02 ","display_name":"Tên không lưu"},{"code":"HS-01"}]',
    '[{"kind":"kiem-tra-sau","scheduled_on":"2026-11-27"},{"kind":"tap","scheduled_on":"2026-11-26"}]',
    'a5a5a5a5-a5a5-45a5-85a5-000000000091'
  ))$$,
  'lần đầu tạo lớp thành công và ghi nhận mã yêu cầu'
);

select lives_ok(
  $$insert into _class_request_results values ('replay', public.create_class_atomic(
    '{"name":"Đ3A lớp thử lại", "under18":true, "kind":"thuong", "station_count":1,
      "assigned_module":"cpr", "assigned_level":"1", "instructor_id":"a5a5a5a5-a5a5-45a5-85a5-000000000012"}',
    '[{"code":"HS-02","display_name":"Tên khác cũng không lưu"},{"code":"HS-01","is_temp":true}]',
    '[{"kind":"kiem-tra-sau","scheduled_on":"2026-11-27"},{"kind":"tap","scheduled_on":"2026-11-26"}]',
    'a5a5a5a5-a5a5-45a5-85a5-000000000091'
  ))$$,
  'cùng mã yêu cầu và dữ liệu hiệu lực tương đương trả về lớp đã tạo'
);

select ok(
  (select original.result is not null and original.result = replay.result
   from _class_request_results original cross join _class_request_results replay
   where original.scenario = 'original' and replay.scenario = 'replay'),
  'khi lớp chưa thay đổi, retry trả lại toàn bộ kết quả đã ghi'
);

select is(
  (select count(*) from public.classes where name = 'Đ3A lớp thử lại'),
  1::bigint, 'retry không tạo lớp thứ hai'
);

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A lớp thử lại","under18":true}',
    '[{"code":"HS-02"},{"code":"HS-01"}]',
    '[{"kind":"kiem-tra-sau","scheduled_on":"2026-11-28"},{"kind":"tap","scheduled_on":"2026-11-26"}]',
    'a5a5a5a5-a5a5-45a5-85a5-000000000091')$$,
  '23505', 'class_creation_request_conflict', 'cùng mã với lịch khác báo xung đột'
);

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A lớp thử lại","under18":true}',
    '[{"code":"HS-02"},{"code":"HS-03"}]',
    '[{"kind":"kiem-tra-sau","scheduled_on":"2026-11-27"},{"kind":"tap","scheduled_on":"2026-11-26"}]',
    'a5a5a5a5-a5a5-45a5-85a5-000000000091')$$,
  '23505', 'class_creation_request_conflict', 'cùng mã với roster khác báo xung đột'
);

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A thiếu mã"}', '[]', '[{"kind":"tap"}]', null)$$,
  '22023', 'invalid_class_request_id', 'chữ ký mới yêu cầu UUID'
);

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A rollback mã yêu cầu"}', '[{"code":"HV-01"}]',
    '[{"kind":"khong-hop-le"}]', 'a5a5a5a5-a5a5-45a5-85a5-000000000092')$$,
  '23514', null, 'lịch sai làm rollback cả lớp và mã yêu cầu'
);

select lives_ok(
  $$select public.create_class_atomic('{"name":"Đ3A rollback mã yêu cầu"}', '[{"code":"HV-01"}]',
    '[{"kind":"tap"}]', 'a5a5a5a5-a5a5-45a5-85a5-000000000092')$$,
  'thử lại mã sau rollback có thể tạo lớp'
);

select is(
  (select count(*) from public.classes where name = 'Đ3A rollback mã yêu cầu'),
  1::bigint, 'lần rollback không để lại lớp cũ'
);

set local request.jwt.claims = '{"sub":"a5a5a5a5-a5a5-45a5-85a5-000000000012","role":"authenticated"}';

select lives_ok(
  $$insert into _class_request_results values ('other-owner', public.create_class_atomic(
    '{"name":"Đ3A lớp giảng viên khác"}', '[]', '[{"kind":"tap"}]',
    'a5a5a5a5-a5a5-45a5-85a5-000000000091'
  ))$$,
  'giảng viên khác có thể dùng cùng UUID cho yêu cầu riêng'
);

select is(
  (select result #>> '{class,instructor_id}' from _class_request_results where scenario = 'other-owner'),
  auth.uid()::text, 'replay của giảng viên khác trả lớp thuộc giảng viên đó'
);

select is(
  (select count(*) from public.classes where name = 'Đ3A lớp thử lại'),
  0::bigint, 'cùng UUID không mở quyền đọc lớp của giảng viên đầu tiên'
);

reset role;

delete from public.classes where id = (
  select (result #>> '{class,id}')::uuid from _class_request_results where scenario = 'original'
);

select lives_ok(
  $$do $check$
    begin
      if exists (select 1 from private.class_creation_requests where instructor_id = 'a5a5a5a5-a5a5-45a5-85a5-000000000011'
        and request_id = 'a5a5a5a5-a5a5-45a5-85a5-000000000091') then
        raise exception 'class_deleted_but_request_retained';
      end if;
    end;
  $check$;$$,
  'bản ghi chống trùng đi theo vòng đời của lớp'
);

select lives_ok(
  $$do $check$
    begin
      if not exists (select 1 from private.class_creation_requests where instructor_id = 'a5a5a5a5-a5a5-45a5-85a5-000000000012'
        and request_id = 'a5a5a5a5-a5a5-45a5-85a5-000000000091') then
        raise exception 'other_instructor_request_missing';
      end if;
    end;
  $check$;$$,
  'xóa một lớp không ảnh hưởng mã yêu cầu của giảng viên khác'
);

select * from finish();
rollback;
