begin;

select plan(16);

insert into auth.users (id, aud, role, email)
values ('a8a8a8a8-a8a8-48a8-88a8-000000000011', 'authenticated', 'authenticated', 'write-integrity@aidright.test');
insert into public.orgs (id, name)
values ('a8a8a8a8-a8a8-48a8-88a8-000000000001', 'Đơn vị kiểm thử');
insert into public.instructors (id, org_id, display_name)
values ('a8a8a8a8-a8a8-48a8-88a8-000000000011', 'a8a8a8a8-a8a8-48a8-88a8-000000000001', 'Giảng viên kiểm thử');
insert into public.classes (id, instructor_id, name, station_count) values
  ('a8a8a8a8-a8a8-48a8-88a8-000000000021', 'a8a8a8a8-a8a8-48a8-88a8-000000000011', 'Lớp A', 2),
  ('a8a8a8a8-a8a8-48a8-88a8-000000000022', 'a8a8a8a8-a8a8-48a8-88a8-000000000011', 'Lớp B', 1);
insert into public.class_sessions (id, class_id, kind) values
  ('a8a8a8a8-a8a8-48a8-88a8-000000000031', 'a8a8a8a8-a8a8-48a8-88a8-000000000021', 'tap'),
  ('a8a8a8a8-a8a8-48a8-88a8-000000000032', 'a8a8a8a8-a8a8-48a8-88a8-000000000021', 'tap'),
  ('a8a8a8a8-a8a8-48a8-88a8-000000000033', 'a8a8a8a8-a8a8-48a8-88a8-000000000022', 'tap');
insert into public.students (id, class_id, code, is_temp) values
  ('a8a8a8a8-a8a8-48a8-88a8-000000000041', 'a8a8a8a8-a8a8-48a8-88a8-000000000021', 'HV-01', false),
  ('a8a8a8a8-a8a8-48a8-88a8-000000000042', 'a8a8a8a8-a8a8-48a8-88a8-000000000022', 'HV-02', false),
  ('a8a8a8a8-a8a8-48a8-88a8-000000000043', 'a8a8a8a8-a8a8-48a8-88a8-000000000021', 'HV-03', true);

set local role service_role;

select lives_ok($$
  insert into public.stations (id, class_session_id, number, token_hash, current_student_id)
  values ('a8a8a8a8-a8a8-48a8-88a8-000000000051', 'a8a8a8a8-a8a8-48a8-88a8-000000000031',
    1, 'fixture-station-integrity', 'a8a8a8a8-a8a8-48a8-88a8-000000000041')
$$, 'ghi trạm của học viên cùng lớp qua đường service');

select throws_ok($$
  update public.stations set current_student_id = 'a8a8a8a8-a8a8-48a8-88a8-000000000042'
  where id = 'a8a8a8a8-a8a8-48a8-88a8-000000000051'
$$, '23503', null, 'từ chối gán học viên lớp khác vào trạm');

select throws_ok($$
  insert into public.stations (class_session_id, number, token_hash, current_student_id)
  values ('a8a8a8a8-a8a8-48a8-88a8-000000000031', 2, 'fixture-station-other-class',
    'a8a8a8a8-a8a8-48a8-88a8-000000000042')
$$, '23503', null, 'từ chối nhập trạm đã gán học viên lớp khác');

select lives_ok($$
  insert into public.turn_results (id, class_session_id, station_id, student_id, module, level, outcome) values
    ('a8a8a8a8-a8a8-48a8-88a8-000000000061', 'a8a8a8a8-a8a8-48a8-88a8-000000000031',
      'a8a8a8a8-a8a8-48a8-88a8-000000000051', 'a8a8a8a8-a8a8-48a8-88a8-000000000041', 'cpr', 1, 'pass'),
    ('a8a8a8a8-a8a8-48a8-88a8-000000000062', 'a8a8a8a8-a8a8-48a8-88a8-000000000033',
      null, 'a8a8a8a8-a8a8-48a8-88a8-000000000042', 'cpr', 1, 'pass')
$$, 'nhập hợp lệ kết quả có và không có trạm');

select throws_ok($$
  insert into public.turn_results (class_session_id, student_id, module, level, outcome)
  values ('a8a8a8a8-a8a8-48a8-88a8-000000000031', 'a8a8a8a8-a8a8-48a8-88a8-000000000042', 'cpr', 1, 'pass')
$$, '23503', null, 'kết quả không có trạm vẫn phải thuộc lớp của buổi');

select throws_ok($$
  insert into public.turn_results (class_session_id, station_id, student_id, module, level, outcome)
  values ('a8a8a8a8-a8a8-48a8-88a8-000000000032', 'a8a8a8a8-a8a8-48a8-88a8-000000000051',
    'a8a8a8a8-a8a8-48a8-88a8-000000000041', 'cpr', 1, 'pass')
$$, '23503', null, 'trạm của kết quả phải thuộc đúng buổi ngay cả khi cùng lớp');

select throws_ok($$
  update public.turn_results set student_id = 'a8a8a8a8-a8a8-48a8-88a8-000000000042'
  where id = 'a8a8a8a8-a8a8-48a8-88a8-000000000061'
$$, '23503', null, 'từ chối sửa kết quả sang học viên lớp khác');

select throws_ok($$
  update public.stations set class_session_id = 'a8a8a8a8-a8a8-48a8-88a8-000000000032'
  where id = 'a8a8a8a8-a8a8-48a8-88a8-000000000051'
$$, '23503', null, 'sửa buổi của trạm không được làm sai kết quả đã tham chiếu');

select throws_ok($$
  update public.students set class_id = 'a8a8a8a8-a8a8-48a8-88a8-000000000022'
  where id = 'a8a8a8a8-a8a8-48a8-88a8-000000000041'
$$, '23503', null, 'sửa lớp của học viên không được làm sai lịch sử của họ');

select throws_ok($$
  update public.class_sessions set class_id = 'a8a8a8a8-a8a8-48a8-88a8-000000000022'
  where id = 'a8a8a8a8-a8a8-48a8-88a8-000000000031'
$$, '23503', null, 'sửa lớp của buổi không được làm sai trạm hoặc kết quả');

reset role;

select throws_ok($$
  update public.students set merged_into = 'a8a8a8a8-a8a8-48a8-88a8-000000000042'
  where id = 'a8a8a8a8-a8a8-48a8-88a8-000000000043'
$$, '23503', null, 'ràng buộc liên kết học viên cùng lớp áp dụng cả đường bảo trì');

select ok(
  (select student_id = 'a8a8a8a8-a8a8-48a8-88a8-000000000041'::uuid
     and station_id = 'a8a8a8a8-a8a8-48a8-88a8-000000000051'::uuid
   from public.turn_results where id = 'a8a8a8a8-a8a8-48a8-88a8-000000000061'),
  'các lần ghi bị từ chối giữ nguyên kết quả hợp lệ'
);

set local request.jwt.claim.sub = 'a8a8a8a8-a8a8-48a8-88a8-000000000011';
set local role authenticated;
select lives_ok($$
  select public.resolve_temp_student(
    'a8a8a8a8-a8a8-48a8-88a8-000000000043',
    'a8a8a8a8-a8a8-48a8-88a8-000000000041',
    'Đối chiếu mẫu')
$$, 'ghép nguồn cùng lớp qua RPC hiện có');
reset role;
set local role service_role;
select throws_ok($$
  update public.stations set current_student_id = 'a8a8a8a8-a8a8-48a8-88a8-000000000043'
  where id = 'a8a8a8a8-a8a8-48a8-88a8-000000000051'
$$, '23503', null, 'đường ghi đặc quyền không gán nguồn đã ghép vào trạm');
select throws_ok($$
  insert into public.turn_results (class_session_id, student_id, module, level, outcome)
  values ('a8a8a8a8-a8a8-48a8-88a8-000000000031', 'a8a8a8a8-a8a8-48a8-88a8-000000000043', 'cpr', 1, 'pass')
$$, '23503', null, 'import không tạo lượt mới vào nguồn đã ghép');
select throws_ok($$
  update public.turn_results set student_id = 'a8a8a8a8-a8a8-48a8-88a8-000000000043'
  where id = 'a8a8a8a8-a8a8-48a8-88a8-000000000061'
$$, '23503', null, 'không tái gán kết quả vào nguồn đã ghép');
reset role;

select * from finish();
rollback;
