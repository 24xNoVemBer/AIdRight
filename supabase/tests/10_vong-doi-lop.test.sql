begin;

select plan(22);

insert into auth.users (id, aud, role, email) values
  ('a0a0a0a0-a0a0-40a0-80a0-000000000011', 'authenticated', 'authenticated', 'lifecycle-owner@aidright.test'),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000012', 'authenticated', 'authenticated', 'lifecycle-other@aidright.test');
insert into public.orgs (id, name)
values ('a0a0a0a0-a0a0-40a0-80a0-000000000001', 'Đơn vị kiểm thử');
insert into public.instructors (id, org_id, display_name) values
  ('a0a0a0a0-a0a0-40a0-80a0-000000000011', 'a0a0a0a0-a0a0-40a0-80a0-000000000001', 'Chủ lớp'),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000012', 'a0a0a0a0-a0a0-40a0-80a0-000000000001', 'Giảng viên khác');
insert into public.classes (id, instructor_id, name) values
  ('a0a0a0a0-a0a0-40a0-80a0-000000000021', 'a0a0a0a0-a0a0-40a0-80a0-000000000011', 'Lớp nháp'),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000022', 'a0a0a0a0-a0a0-40a0-80a0-000000000011', 'Lớp đang tập'),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000023', 'a0a0a0a0-a0a0-40a0-80a0-000000000011', 'Lớp có kết quả'),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000024', 'a0a0a0a0-a0a0-40a0-80a0-000000000011', 'Lớp có phiếu'),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000025', 'a0a0a0a0-a0a0-40a0-80a0-000000000011', 'Lớp có audit'),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000026', 'a0a0a0a0-a0a0-40a0-80a0-000000000011', 'Lớp đã mở buổi');
insert into public.class_sessions (id, class_id, kind, status, started_at) values
  ('a0a0a0a0-a0a0-40a0-80a0-000000000031', 'a0a0a0a0-a0a0-40a0-80a0-000000000021', 'tap', 'chua-bat-dau', null),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000032', 'a0a0a0a0-a0a0-40a0-80a0-000000000022', 'tap', 'dang-dien-ra', now()),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000033', 'a0a0a0a0-a0a0-40a0-80a0-000000000023', 'tap', 'da-xong', now()),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000034', 'a0a0a0a0-a0a0-40a0-80a0-000000000023', 'tap', 'chua-bat-dau', null),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000036', 'a0a0a0a0-a0a0-40a0-80a0-000000000026', 'tap', 'da-xong', now());
insert into public.students (id, class_id, code, is_temp) values
  ('a0a0a0a0-a0a0-40a0-80a0-000000000041', 'a0a0a0a0-a0a0-40a0-80a0-000000000021', 'HV-01', false),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000043', 'a0a0a0a0-a0a0-40a0-80a0-000000000023', 'HV-03', false),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000044', 'a0a0a0a0-a0a0-40a0-80a0-000000000024', 'HV-04', false),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000045', 'a0a0a0a0-a0a0-40a0-80a0-000000000025', 'HV-05', false),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000046', 'a0a0a0a0-a0a0-40a0-80a0-000000000025', 'TMP-05', true),
  ('a0a0a0a0-a0a0-40a0-80a0-000000000047', 'a0a0a0a0-a0a0-40a0-80a0-000000000023', 'TMP-03', true);
insert into public.consents (student_id, adult_on)
values ('a0a0a0a0-a0a0-40a0-80a0-000000000044', '2026-11-26');
insert into public.stations (id, class_session_id, number, token_hash, closed_at)
values ('a0a0a0a0-a0a0-40a0-80a0-000000000053', 'a0a0a0a0-a0a0-40a0-80a0-000000000033', 1, 'fixture-lifecycle', now());
insert into public.turn_results (id, class_session_id, station_id, student_id, module, level, outcome, payload) values
  ('a0a0a0a0-a0a0-40a0-80a0-000000000063', 'a0a0a0a0-a0a0-40a0-80a0-000000000033', 'a0a0a0a0-a0a0-40a0-80a0-000000000053',
    'a0a0a0a0-a0a0-40a0-80a0-000000000047', 'cpr', 1, 'pass', '{"score":80}');

set local role authenticated;
set local request.jwt.claim.sub = 'a0a0a0a0-a0a0-40a0-80a0-000000000011';
select public.resolve_temp_student('a0a0a0a0-a0a0-40a0-80a0-000000000046', 'a0a0a0a0-a0a0-40a0-80a0-000000000045', 'Xác minh học viên');
select public.resolve_temp_student('a0a0a0a0-a0a0-40a0-80a0-000000000047', 'a0a0a0a0-a0a0-40a0-80a0-000000000043', 'Xác minh học viên');

select ok(
  not has_table_privilege('authenticated', 'public.classes', 'DELETE')
  and not has_table_privilege('service_role', 'public.classes', 'DELETE')
  and not has_table_privilege('service_role', 'public.classes', 'TRUNCATE')
  and not has_table_privilege('service_role', 'public.turn_results', 'TRUNCATE')
  and has_table_privilege('service_role', 'public.turn_results', 'DELETE'),
  'chặn xóa lớp trực tiếp và truncate hồ sơ, vẫn cho bảo trì xóa kết quả tường minh'
);

select ok(
  (select not has_column_privilege('authenticated', a.attrelid, a.attnum, 'UPDATE')
       and not has_column_privilege('service_role', a.attrelid, a.attnum, 'UPDATE')
       and not has_column_privilege('authenticated', a.attrelid, a.attnum, 'INSERT')
       and not has_column_privilege('service_role', a.attrelid, a.attnum, 'INSERT')
   from pg_catalog.pg_attribute a
   where a.attrelid = 'public.classes'::regclass and a.attname = 'archived_at'),
  'chỉ RPC quản lý dấu lưu trữ của lớp'
);

select ok(
  to_regprocedure('public.manage_class_lifecycle(uuid,text)') is not null
  and has_function_privilege('authenticated', to_regprocedure('public.manage_class_lifecycle(uuid,text)'), 'EXECUTE')
  and not has_function_privilege('anon', to_regprocedure('public.manage_class_lifecycle(uuid,text)'), 'EXECUTE')
  and not has_function_privilege('service_role', to_regprocedure('public.manage_class_lifecycle(uuid,text)'), 'EXECUTE'),
  'chỉ role giảng viên được gọi RPC vòng đời lớp'
);

set local request.jwt.claim.sub = 'a0a0a0a0-a0a0-40a0-80a0-000000000012';
select throws_ok($$
  select public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000021', 'delete_draft')
$$, '42501', 'not_owner', 'từ chối xóa lớp nháp của người khác');

set local request.jwt.claim.sub = 'a0a0a0a0-a0a0-40a0-80a0-000000000011';
select throws_ok($$
  select public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000021', 'unsupported')
$$, '22023', 'invalid_class_action', 'từ chối thao tác ngoài hợp đồng');

select lives_ok($$
  select public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000021', 'delete_draft')
$$, 'chủ lớp xóa được lớp nháp chỉ có roster và lịch dự kiến');

select ok(
  not exists (select 1 from public.classes where id = 'a0a0a0a0-a0a0-40a0-80a0-000000000021')
  and not exists (select 1 from public.class_sessions where id = 'a0a0a0a0-a0a0-40a0-80a0-000000000031')
  and not exists (select 1 from public.students where id = 'a0a0a0a0-a0a0-40a0-80a0-000000000041'),
  'xóa nháp dọn lịch và học viên chưa có lịch sử'
);

select throws_ok($$
  select public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000022', 'delete_draft')
$$, '22023', 'class_not_draft', 'không xóa lớp có buổi đang diễn ra');

select throws_ok($$
  select public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000022', 'archive')
$$, '22023', 'class_session_active', 'kết thúc buổi đang chạy trước khi lưu trữ');

select throws_ok($$
  select public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000023', 'delete_draft')
$$, '22023', 'class_not_draft', 'không xóa lớp có hồ sơ kết quả');

select throws_ok($$
  select public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000024', 'delete_draft')
$$, '22023', 'class_not_draft', 'phiếu đồng ý khiến lớp không còn là nháp');

select throws_ok($$
  select public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000025', 'delete_draft')
$$, '22023', 'class_not_draft', 'audit hiệu chỉnh khiến lớp không còn là nháp');

select throws_ok($$
  select public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000026', 'delete_draft')
$$, '22023', 'class_not_draft', 'buổi đã kết thúc không được xóa như lớp nháp dù chưa có kết quả');

select lives_ok($$
  select public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000023', 'archive')
$$, 'chủ lớp lưu trữ lớp có lịch sử');

select ok(
  (select status = 'done' from public.classes where id = 'a0a0a0a0-a0a0-40a0-80a0-000000000023')
  and (select payload = '{"score":80}'::jsonb and student_id = 'a0a0a0a0-a0a0-40a0-80a0-000000000043'::uuid
   from public.turn_results where id = 'a0a0a0a0-a0a0-40a0-80a0-000000000063'),
  'lớp đã lưu trữ vẫn đọc được hồ sơ đã hiệu chỉnh với nguyên dữ liệu'
);

select lives_ok($test$
  do $check$
  declare
    v_first timestamptz;
    v_again jsonb;
  begin
    select archived_at into v_first from public.classes where id = 'a0a0a0a0-a0a0-40a0-80a0-000000000023';
    v_again := public.manage_class_lifecycle('a0a0a0a0-a0a0-40a0-80a0-000000000023', 'archive');
    if v_first is null or v_first is distinct from (v_again->>'archived_at')::timestamptz then
      raise exception 'thời điểm lưu trữ đổi khi gọi lại';
    end if;
  end;
  $check$;
$test$, 'gọi lưu trữ lại trả cùng thời điểm');

select throws_ok($$
  select * from public.start_class_session('a0a0a0a0-a0a0-40a0-80a0-000000000034')
$$, '22023', 'class_archived', 'không mở buổi mới của lớp đã lưu trữ');

set local role service_role;
select throws_ok($test$
  do $check$ begin
    update public.class_sessions set status = 'dang-dien-ra' where id = 'a0a0a0a0-a0a0-40a0-80a0-000000000034';
    raise exception 'hoàn tác fixture';
  end; $check$;
$test$, '22023', 'class_archived', 'ghi trạng thái đặc quyền cũng không mở được buổi đã lưu trữ');

select throws_ok($test$
  do $check$ begin
    delete from public.class_sessions where id = 'a0a0a0a0-a0a0-40a0-80a0-000000000033';
    raise exception 'hoàn tác fixture';
  end; $check$;
$test$, '23503', null, 'xóa buổi qua bảo trì bị chặn khi còn hồ sơ kết quả');

select throws_ok($test$
  do $check$ begin
    delete from public.students where id = 'a0a0a0a0-a0a0-40a0-80a0-000000000047';
    raise exception 'hoàn tác fixture';
  end; $check$;
$test$, '23503', null, 'xóa học viên nguồn qua bảo trì không làm mất truy vết lượt đã hiệu chỉnh');

select throws_ok($test$
  do $check$ begin
    delete from public.students where id = 'a0a0a0a0-a0a0-40a0-80a0-000000000044';
    raise exception 'hoàn tác fixture';
  end; $check$;
$test$, '23503', null, 'xóa học viên có phiếu không làm mất bằng chứng đồng ý');

reset role;

select is(
  (select source_student_id from private.student_identity_correction_results where result_id = 'a0a0a0a0-a0a0-40a0-80a0-000000000063'),
  'a0a0a0a0-a0a0-40a0-80a0-000000000047'::uuid, 'lưu trữ và các thao tác bị từ chối giữ nguyên nguồn hiệu chỉnh'
);

select * from finish();
rollback;
