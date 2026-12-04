begin;
select plan(18);

insert into auth.users (id, aud, role, email) values
  ('af000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'post-audit@aidright.test');
insert into public.orgs (id, name) values ('af000000-0000-4000-8000-000000000002', 'Kiểm thử');
insert into public.instructors (id, org_id, display_name) values
  ('af000000-0000-4000-8000-000000000001', 'af000000-0000-4000-8000-000000000002', 'Kiểm thử');
insert into public.classes (id, instructor_id, name, station_count) values
  ('af000000-0000-4000-8000-000000000003', 'af000000-0000-4000-8000-000000000001', 'Nháp', 2),
  ('af000000-0000-4000-8000-000000000004', 'af000000-0000-4000-8000-000000000001', 'Lớp đang tập', 2),
  ('af000000-0000-4000-8000-000000000005', 'af000000-0000-4000-8000-000000000001', 'Nháp trống', 2);
insert into public.class_sessions (id, class_id, kind, status, started_at, qr_token_hash, qr_expires_at) values
  ('af000000-0000-4000-8000-000000000010', 'af000000-0000-4000-8000-000000000003', 'tap', 'chua-bat-dau', null, null, null),
  ('af000000-0000-4000-8000-000000000011', 'af000000-0000-4000-8000-000000000004', 'tap', 'dang-dien-ra', now(), 'fixture-qr', now() + interval '1 hour');
insert into public.students (id, class_id, code, is_temp) values
  ('af000000-0000-4000-8000-000000000021', 'af000000-0000-4000-8000-000000000004', 'HV-01', false),
  ('af000000-0000-4000-8000-000000000022', 'af000000-0000-4000-8000-000000000004', 'TMP-01', true),
  ('af000000-0000-4000-8000-000000000023', 'af000000-0000-4000-8000-000000000004', 'HV-02', false);

set local request.jwt.claim.sub = 'af000000-0000-4000-8000-000000000001';
set local role authenticated;
select throws_ok($$update public.students set is_temp = true where id = 'af000000-0000-4000-8000-000000000021'$$,
  '42501', null, 'hồ sơ chính thức không thể PATCH thành tạm');
select throws_ok($$select public.resolve_temp_student('af000000-0000-4000-8000-000000000021', 'af000000-0000-4000-8000-000000000023', 'Kiểm thử')$$,
  '22023', 'invalid_merge', 'không ghép hai học viên chính thức');
select lives_ok($$select public.promote_temp_student('af000000-0000-4000-8000-000000000022')$$,
  'chủ lớp có thể xác nhận học viên tạm');
select lives_ok($$select public.promote_temp_student('af000000-0000-4000-8000-000000000022')$$,
  'retry xác nhận thành công trên cùng học viên');
select is((select is_temp from public.students where id = 'af000000-0000-4000-8000-000000000022'),
  false, 'học viên giữ nguyên UUID sau promote');
select throws_ok($$select public.refresh_session_qr('af000000-0000-4000-8000-000000000010')$$,
  '22023', 'session_not_active', 'buổi chưa bắt đầu không nhận QR');
select lives_ok($$select public.manage_class_lifecycle('af000000-0000-4000-8000-000000000003', 'delete_draft')$$,
  'yêu cầu QR thất bại không làm mất khả năng xóa nháp');
select throws_ok($$update public.classes set kind = 'thi-diem-can-thiep' where id = 'af000000-0000-4000-8000-000000000004'$$,
  '22023', 'class_kind_locked', 'không đổi loại lớp có hoạt động');
select lives_ok($$update public.classes set kind = 'thi-diem-can-thiep' where id = 'af000000-0000-4000-8000-000000000005'$$,
  'cho phép đổi loại lớp nháp trống');
reset role;

select throws_ok($$update public.students set is_temp = true where id = 'af000000-0000-4000-8000-000000000021'$$,
  '23514', 'student_cannot_become_temporary', 'trigger cũng giữ invariant qua đường đặc quyền');
select throws_ok($$select public.open_station_atomic('fixture-qr', 3, 'fixture-station-overflow')$$,
  'P0001', 'invalid_station_number', 'không mở trạm ngoài số lượng cấu hình');
select lives_ok($$select public.open_station_atomic('fixture-qr', 2, 'fixture-station-boundary')$$,
  'mở trạm đúng giới hạn');
select throws_ok($$update public.classes set station_count = 1 where id = 'af000000-0000-4000-8000-000000000004'$$,
  '22023', 'station_count_in_use', 'không giảm cấu hình khi có trạm mở vượt mức');
select ok(not has_function_privilege('anon','public.enforce_under18_class_no_names()','EXECUTE')
  and not has_function_privilege('authenticated','public.enforce_under18_student_no_name()','EXECUTE'),
  'trigger U18 không có ACL gọi từ client');
select ok(not has_schema_privilege('authenticated','public','CREATE')
  and not has_schema_privilege('anon','public','CREATE')
  and not has_schema_privilege('authenticated','private','CREATE'),
  'schema dùng bởi RPC không cho client tạo object');

set local role authenticated;
select lives_ok($$select public.refresh_session_qr('af000000-0000-4000-8000-000000000011')$$,
  'buổi đang chạy tiếp tục refresh QR');
select public.end_class_session('af000000-0000-4000-8000-000000000011');
select throws_ok($$select public.refresh_session_qr('af000000-0000-4000-8000-000000000011')$$,
  '22023', 'session_not_active', 'buổi kết thúc không nhận QR');
select ok((select qr_token_hash is null and qr_expires_at is null from public.class_sessions
  where id = 'af000000-0000-4000-8000-000000000011'), 'đóng buổi vẫn xóa QR');

reset role;
select * from finish();
rollback;
