begin;

select plan(32);

insert into auth.users (id, aud, role, email) values
  ('a9a9a9a9-a9a9-49a9-89a9-000000000011', 'authenticated', 'authenticated', 'identity-owner@aidright.test'),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000012', 'authenticated', 'authenticated', 'identity-other@aidright.test');
insert into public.orgs (id, name)
values ('a9a9a9a9-a9a9-49a9-89a9-000000000001', 'Đơn vị kiểm thử');
insert into public.instructors (id, org_id, display_name) values
  ('a9a9a9a9-a9a9-49a9-89a9-000000000011', 'a9a9a9a9-a9a9-49a9-89a9-000000000001', 'Chủ lớp'),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000012', 'a9a9a9a9-a9a9-49a9-89a9-000000000001', 'Giảng viên khác');
insert into public.classes (id, instructor_id, name, kind) values
  ('a9a9a9a9-a9a9-49a9-89a9-000000000021', 'a9a9a9a9-a9a9-49a9-89a9-000000000011', 'Lớp A', 'thi-diem-can-thiep'),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000022', 'a9a9a9a9-a9a9-49a9-89a9-000000000011', 'Lớp B', 'thuong');
insert into public.class_sessions (id, class_id, kind)
values ('a9a9a9a9-a9a9-49a9-89a9-000000000031', 'a9a9a9a9-a9a9-49a9-89a9-000000000021', 'tap');
insert into public.students (id, class_id, code, is_temp) values
  ('a9a9a9a9-a9a9-49a9-89a9-000000000041', 'a9a9a9a9-a9a9-49a9-89a9-000000000021', 'HV-01', false),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000021', 'TMP-01', true),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000043', 'a9a9a9a9-a9a9-49a9-89a9-000000000021', 'TMP-02', true),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000044', 'a9a9a9a9-a9a9-49a9-89a9-000000000021', 'HV-02', false),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000045', 'a9a9a9a9-a9a9-49a9-89a9-000000000022', 'HV-03', false),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000046', 'a9a9a9a9-a9a9-49a9-89a9-000000000021', 'TMP-03', true);
insert into public.consents (student_id, adult_on, withdrawn_at) values
  ('a9a9a9a9-a9a9-49a9-89a9-000000000041', '2026-11-26', null),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000042', '2026-11-26', null),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000043', '2026-11-26', null),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000046', '2026-11-26', '2026-11-27T09:00Z');
insert into public.stations (id, class_session_id, number, token_hash, current_student_id)
values ('a9a9a9a9-a9a9-49a9-89a9-000000000051', 'a9a9a9a9-a9a9-49a9-89a9-000000000031', 1,
        'fixture-station-identity', 'a9a9a9a9-a9a9-49a9-89a9-000000000042');
insert into public.turn_results (
  id, class_session_id, station_id, student_id, include_in_research, module, level, outcome, recorded_at, received_at, payload
) values
  ('a9a9a9a9-a9a9-49a9-89a9-000000000061', 'a9a9a9a9-a9a9-49a9-89a9-000000000031', 'a9a9a9a9-a9a9-49a9-89a9-000000000051',
    'a9a9a9a9-a9a9-49a9-89a9-000000000042', false, 'cpr', 2, 'fail', '2026-11-27T08:00Z', '2026-11-27T08:01Z', '{"fixture":2}'),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000062', 'a9a9a9a9-a9a9-49a9-89a9-000000000031', 'a9a9a9a9-a9a9-49a9-89a9-000000000051',
    'a9a9a9a9-a9a9-49a9-89a9-000000000042', true, 'cpr', 1, 'pass', '2026-11-27T08:00Z', '2026-11-27T08:01Z', '{}'),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000063', 'a9a9a9a9-a9a9-49a9-89a9-000000000031', 'a9a9a9a9-a9a9-49a9-89a9-000000000051',
    'a9a9a9a9-a9a9-49a9-89a9-000000000043', true, 'cpr', 1, 'pass', '2026-11-27T08:00Z', '2026-11-27T08:01Z', '{}'),
  ('a9a9a9a9-a9a9-49a9-89a9-000000000064', 'a9a9a9a9-a9a9-49a9-89a9-000000000031', 'a9a9a9a9-a9a9-49a9-89a9-000000000051',
    'a9a9a9a9-a9a9-49a9-89a9-000000000046', true, 'cpr', 1, 'pass', '2026-11-27T08:00Z', '2026-11-27T08:01Z', '{}');

set local role authenticated;
set local request.jwt.claim.sub = 'a9a9a9a9-a9a9-49a9-89a9-000000000011';

select throws_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000041')
$$, '22023', 'merge_reason_required', 'lời gọi cũ không thực hiện ghép thiếu lý do');

select throws_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000041', E' \t\n ')
$$, '22023', 'merge_reason_required', 'lý do chỉ có khoảng trắng bị từ chối');

select throws_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000041', repeat('ơ', 201))
$$, '22023', 'merge_reason_too_long', 'lý do dài quá 200 ký tự bị từ chối');

select throws_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000041', 'a9a9a9a9-a9a9-49a9-89a9-000000000044', 'Kiểm thử')
$$, '22023', 'invalid_merge', 'hồ sơ chính thức không thể là nguồn ghép');

select throws_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000043', 'Kiểm thử')
$$, '22023', 'invalid_merge', 'hồ sơ tạm không thể là đích ghép');

select throws_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000042', 'Kiểm thử')
$$, '22023', 'invalid_merge', 'từ chối tự ghép');

select throws_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000045', 'Kiểm thử')
$$, '42501', 'not_owner', 'từ chối ghép khác lớp dù cùng chủ');

set local request.jwt.claim.sub = 'a9a9a9a9-a9a9-49a9-89a9-000000000012';
select throws_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000041', 'Kiểm thử')
$$, '42501', 'not_owner', 'giảng viên khác không được hiệu chỉnh');

set local request.jwt.claim.sub = 'a9a9a9a9-a9a9-49a9-89a9-000000000011';
select lives_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000041', '  Đối chiếu danh sách lớp  ')
$$, 'chủ lớp ghép nguồn tạm sang đích chính thức');

select ok(
  (select student_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000041'::uuid
     and station_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000051'::uuid
     and module = 'cpr' and level = 2 and outcome = 'fail'
     and payload = '{"fixture":2}'::jsonb
     and recorded_at = '2026-11-27T08:00Z'::timestamptz and received_at = '2026-11-27T08:01Z'::timestamptz
   from public.turn_results where id = 'a9a9a9a9-a9a9-49a9-89a9-000000000061'),
  'hiệu chỉnh giữ UUID, nội dung, trạm và thời điểm của lượt'
);

select is(
  (select array_agg(include_in_research order by id) from public.turn_results
   where id in ('a9a9a9a9-a9a9-49a9-89a9-000000000061', 'a9a9a9a9-a9a9-49a9-89a9-000000000062')),
  array[false, true], 'opt-in của đích giữ lượt đã hợp lệ và không bật cờ ngược cho lượt lịch sử'
);

select is(
  (select current_student_id from public.stations where id = 'a9a9a9a9-a9a9-49a9-89a9-000000000051'),
  'a9a9a9a9-a9a9-49a9-89a9-000000000041'::uuid, 'trạm đang gán nguồn được chuyển sang đích'
);

select lives_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000041', 'Lần gọi lại')
$$, 'gửi lại cùng cặp học viên thành công');

select throws_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000042', 'a9a9a9a9-a9a9-49a9-89a9-000000000044', 'Kiểm thử')
$$, '22023', 'invalid_merge', 'nguồn đã ghép không được đổi đích');

select throws_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000043', 'a9a9a9a9-a9a9-49a9-89a9-000000000042', 'Kiểm thử')
$$, '22023', 'invalid_merge', 'từ chối ghép dây chuyền qua nguồn đã ghép');

select lives_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000043', 'a9a9a9a9-a9a9-49a9-89a9-000000000044', repeat('ơ', 200))
$$, 'ghép luyện tập với lý do đúng 200 ký tự hợp lệ khi đích chưa đồng ý nghiên cứu');

select ok(
  (select student_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000044'::uuid and not include_in_research
   from public.turn_results where id = 'a9a9a9a9-a9a9-49a9-89a9-000000000063'),
  'đích chưa đồng ý khiến lượt đã chuyển chỉ còn dùng cho luyện tập'
);

select lives_ok($$
  select public.resolve_temp_student('a9a9a9a9-a9a9-49a9-89a9-000000000046', 'a9a9a9a9-a9a9-49a9-89a9-000000000041', 'Đối chiếu danh sách lớp')
$$, 'ghép luyện tập vẫn hợp lệ khi nguồn đã rút đồng ý nghiên cứu');

select ok(
  (select student_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000041'::uuid and not include_in_research
   from public.turn_results where id = 'a9a9a9a9-a9a9-49a9-89a9-000000000064'),
  'nguồn đã rút đồng ý khiến lượt nhập trước đó không chuyển sang nghiên cứu'
);

select lives_ok($$
  select public.withdraw_consent('a9a9a9a9-a9a9-49a9-89a9-000000000042')
$$, 'chủ lớp rút đồng ý hồ sơ nguồn sau ghép');

select ok(
  (select not include_in_research and student_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000041'::uuid
   from public.turn_results where id = 'a9a9a9a9-a9a9-49a9-89a9-000000000062'),
  'rút từ hồ sơ nguồn gỡ quyền nghiên cứu qua truy vết và giữ lượt đã ghép'
);

select public.submit_consent('a9a9a9a9-a9a9-49a9-89a9-000000000021',
  'a9a9a9a9-a9a9-49a9-89a9-000000000042', '2026-11-28');
select is(
  (select include_in_research from public.turn_results where id = 'a9a9a9a9-a9a9-49a9-89a9-000000000062'),
  false, 'cấp lại không khôi phục quyền nghiên cứu của lượt đã ghép'
);

reset role;

select lives_ok($test$
  do $check$
  begin
    if (select count(*) from private.student_identity_corrections
        where source_student_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000042'
          and target_student_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000041'
          and class_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000021'
          and actor_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000011'
          and reason = 'Đối chiếu danh sách lớp'
          and corrected_at between transaction_timestamp() and clock_timestamp()) <> 1
       or (select count(*) from private.student_identity_correction_results
           where source_student_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000042'
             and result_id in ('a9a9a9a9-a9a9-49a9-89a9-000000000061', 'a9a9a9a9-a9a9-49a9-89a9-000000000062')) <> 2 then
      raise exception 'thiếu audit lần đầu hoặc liên kết truy vết của lượt';
    end if;
  end;
  $check$;
$test$, 'audit lưu người thực hiện, thời điểm, lý do gốc và đúng các kết quả đã chuyển');

select ok(
  to_regclass('private.student_identity_corrections') is not null
  and not has_table_privilege('authenticated', to_regclass('private.student_identity_corrections'), 'SELECT')
  and not has_table_privilege('service_role', to_regclass('private.student_identity_correction_results'), 'SELECT'),
  'role API không được đọc trực tiếp audit và truy vết hiệu chỉnh'
);

update public.class_sessions set status = 'dang-dien-ra'
where id = 'a9a9a9a9-a9a9-49a9-89a9-000000000031';
insert into public.class_sessions (id, class_id, kind)
values ('a9a9a9a9-a9a9-49a9-89a9-000000000032', 'a9a9a9a9-a9a9-49a9-89a9-000000000021', 'tap');

select ok(
  not has_function_privilege('authenticated',
    'public.record_station_result(uuid,uuid,uuid,uuid,text,smallint,text,timestamptz,jsonb,boolean)', 'EXECUTE')
  and not has_table_privilege('service_role', 'private.student_identity_correction_results', 'SELECT'),
  'quyền ghi lượt và audit gốc vẫn tách biệt'
);

set local role service_role;
select throws_ok($$
  update public.turn_results
  set student_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000044'
  where id = 'a9a9a9a9-a9a9-49a9-89a9-000000000061'
$$, '23514', 'corrected_result_identity_immutable',
  'sửa trực tiếp không được phá đích hiệu chỉnh của lượt đã có provenance');
select throws_ok($$
  update public.turn_results
  set class_session_id = 'a9a9a9a9-a9a9-49a9-89a9-000000000032', station_id = null
  where id = 'a9a9a9a9-a9a9-49a9-89a9-000000000061'
$$, '23514', 'corrected_result_identity_immutable',
  'sửa trực tiếp không được đổi buổi cùng lớp của lượt đã có provenance');

select ok(
  not has_function_privilege('authenticated',
    'public.station_heartbeat_atomic(uuid,uuid,uuid,integer)', 'EXECUTE')
  and has_function_privilege('service_role',
    'public.station_heartbeat_atomic(uuid,uuid,uuid,integer)', 'EXECUTE'),
  'heartbeat trực tiếp chỉ cấp cho service_role'
);

select is((public.record_station_result(
  'a9a9a9a9-a9a9-49a9-89a9-000000000061', 'a9a9a9a9-a9a9-49a9-89a9-000000000031',
  'a9a9a9a9-a9a9-49a9-89a9-000000000051', 'a9a9a9a9-a9a9-49a9-89a9-000000000042',
  'cpr', 2::smallint, 'fail', '2026-11-27T08:00Z', '{"fixture":2}'::jsonb, false
)->>'duplicate')::boolean, true, 'retry đúng nội dung nhận ACK theo nguồn đã ghép');

select throws_ok($$
  select public.record_station_result(
    'a9a9a9a9-a9a9-49a9-89a9-000000000061', 'a9a9a9a9-a9a9-49a9-89a9-000000000031',
    'a9a9a9a9-a9a9-49a9-89a9-000000000051', 'a9a9a9a9-a9a9-49a9-89a9-000000000041',
    'cpr', 2::smallint, 'fail', '2026-11-27T08:00Z', '{"fixture":2}'::jsonb, false)
$$, '23505', 'result_id_conflict', 'đích ghép không thay được học viên gốc của yêu cầu');

select throws_ok($$
  select public.record_station_result(
    'a9a9a9a9-a9a9-49a9-89a9-000000000061', 'a9a9a9a9-a9a9-49a9-89a9-000000000031',
    'a9a9a9a9-a9a9-49a9-89a9-000000000051', 'a9a9a9a9-a9a9-49a9-89a9-000000000042',
    'cpr', 2::smallint, 'fail', '2026-11-27T08:01Z', '{"fixture":2}'::jsonb, false)
$$, '23505', 'result_id_conflict', 'thời điểm khác không nhận ACK khi retry');

select throws_ok($$
  select public.record_station_result(
    'a9a9a9a9-a9a9-49a9-89a9-000000000099', 'a9a9a9a9-a9a9-49a9-89a9-000000000031',
    'a9a9a9a9-a9a9-49a9-89a9-000000000051', 'a9a9a9a9-a9a9-49a9-89a9-000000000042',
    'cpr', 2::smallint, 'fail', '2026-11-27T08:00Z', '{"fixture":2}'::jsonb, false)
$$, 'P0001', 'student_not_found', 'không nhận lượt mới cho nguồn đã ghép');

reset role;

select * from finish();
rollback;
