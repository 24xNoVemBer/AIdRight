begin;

select plan(10);

insert into auth.users (id, aud, role, email)
values ('a7a7a7a7-a7a7-47a7-87a7-000000000011', 'authenticated', 'authenticated', 'test-d3b-acl@aidright.test');
insert into public.orgs (id, name)
values ('a7a7a7a7-a7a7-47a7-87a7-000000000001', 'Đơn vị kiểm thử quyền Đ3B');
insert into public.instructors (id, org_id, display_name)
values ('a7a7a7a7-a7a7-47a7-87a7-000000000011', 'a7a7a7a7-a7a7-47a7-87a7-000000000001', 'Giảng viên thử quyền Đ3B');
insert into public.classes (id, instructor_id, name)
values
  ('a7a7a7a7-a7a7-47a7-87a7-000000000021', 'a7a7a7a7-a7a7-47a7-87a7-000000000011', 'Lớp A thử quyền Đ3B'),
  ('a7a7a7a7-a7a7-47a7-87a7-000000000022', 'a7a7a7a7-a7a7-47a7-87a7-000000000011', 'Lớp B thử quyền Đ3B');
insert into public.students (id, class_id, code, is_temp)
values
  ('a7a7a7a7-a7a7-47a7-87a7-000000000041', 'a7a7a7a7-a7a7-47a7-87a7-000000000021', 'HV-01', true),
  ('a7a7a7a7-a7a7-47a7-87a7-000000000042', 'a7a7a7a7-a7a7-47a7-87a7-000000000021', 'HV-02', false);

select is(
  (select array_agg(a.attname::text order by a.attname) from pg_catalog.pg_attribute a
   where a.attrelid = 'public.students'::regclass and a.attnum > 0 and not a.attisdropped
     and has_column_privilege('authenticated', a.attrelid, a.attnum, 'UPDATE')),
  array['code','display_name','is_temp'], 'giảng viên chỉ sửa mã, tên và trạng thái tạm'
);

select is(
  (select array_agg(a.attname::text order by a.attname) from pg_catalog.pg_attribute a
   where a.attrelid = 'public.students'::regclass and a.attnum > 0 and not a.attisdropped
     and has_column_privilege('authenticated', a.attrelid, a.attnum, 'INSERT')),
  array['class_id','code','display_name','id','is_temp'], 'giảng viên tạo học viên với các trường được dùng từ trước'
);

select ok(
  (select array_agg(a.attname::text order by a.attname) from pg_catalog.pg_attribute a
   where a.attrelid = 'public.students'::regclass and a.attnum > 0 and not a.attisdropped
     and has_column_privilege('service_role', a.attrelid, a.attnum, 'INSERT'))
    = array['class_id','code','display_name','id','is_temp']
  and (select array_agg(a.attname::text order by a.attname) from pg_catalog.pg_attribute a
       where a.attrelid = 'public.students'::regclass and a.attnum > 0 and not a.attisdropped
         and has_column_privilege('service_role', a.attrelid, a.attnum, 'UPDATE'))
    = array['class_id','code','display_name','id','is_temp']
  and has_table_privilege('service_role', 'public.students', 'DELETE')
  and has_table_privilege('authenticated', 'public.students', 'DELETE'),
  'service_role giữ quyền ghi roster theo cột, liên kết ghép chỉ ghi qua RPC'
);

set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{"sub":"a7a7a7a7-a7a7-47a7-87a7-000000000011","role":"authenticated"}';
set local role authenticated;

select lives_ok(
  $$update public.students set is_temp = false where id = 'a7a7a7a7-a7a7-47a7-87a7-000000000041'$$,
  'giảng viên vẫn xác nhận học viên tạm thành học viên chính thức'
);

select is(
  (select is_temp from public.students where id = 'a7a7a7a7-a7a7-47a7-87a7-000000000041'),
  false, 'thao tác xác nhận ghi đúng trạng thái'
);

select lives_ok(
  $$insert into public.students (id, class_id, code, display_name, is_temp)
    values ('a7a7a7a7-a7a7-47a7-87a7-000000000043', 'a7a7a7a7-a7a7-47a7-87a7-000000000021', 'HV-03', 'Tên kiểm thử', false)$$,
  'giảng viên vẫn thêm học viên vào lớp của mình'
);

select lives_ok(
  $$update public.students set code = 'HV-03B', display_name = 'Tên kiểm thử đã sửa'
    where id = 'a7a7a7a7-a7a7-47a7-87a7-000000000043'$$,
  'giảng viên vẫn sửa được mã và tên học viên'
);

select throws_ok(
  $$update public.students set class_id = 'a7a7a7a7-a7a7-47a7-87a7-000000000022'
    where id = 'a7a7a7a7-a7a7-47a7-87a7-000000000041'$$,
  '42501', null, 'không chuyển trực tiếp định danh học viên sang lớp khác'
);

select throws_ok(
  $$update public.students set merged_into = 'a7a7a7a7-a7a7-47a7-87a7-000000000042'
    where id = 'a7a7a7a7-a7a7-47a7-87a7-000000000041'$$,
  '42501', null, 'không ghi trực tiếp liên kết ghép học viên'
);

select throws_ok(
  $$insert into public.students (class_id, code, merged_into)
    values ('a7a7a7a7-a7a7-47a7-87a7-000000000021', 'HV-04', 'a7a7a7a7-a7a7-47a7-87a7-000000000042')$$,
  '42501', null, 'không đặt sẵn liên kết ghép khi thêm học viên'
);

reset role;
select * from finish();
rollback;
