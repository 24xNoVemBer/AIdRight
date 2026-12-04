begin;

select plan(13);

insert into auth.users (id, aud, role, email)
values ('a6a6a6a6-a6a6-46a6-86a6-000000000011', 'authenticated', 'authenticated', 'test-d3b@aidright.test');
insert into public.orgs (id, name)
values ('a6a6a6a6-a6a6-46a6-86a6-000000000001', 'Đơn vị kiểm thử Đ3B');
insert into public.instructors (id, org_id, display_name)
values ('a6a6a6a6-a6a6-46a6-86a6-000000000011', 'a6a6a6a6-a6a6-46a6-86a6-000000000001', 'Giảng viên kiểm thử Đ3B');
insert into public.classes (id, instructor_id, name, under18, station_count)
values ('a6a6a6a6-a6a6-46a6-86a6-000000000021', 'a6a6a6a6-a6a6-46a6-86a6-000000000011', 'Lớp kiểm thử Đ3B', true, 2);

insert into public.class_sessions (id, class_id, kind, status, qr_token_hash, qr_expires_at)
values
  ('a6a6a6a6-a6a6-46a6-86a6-000000000031', 'a6a6a6a6-a6a6-46a6-86a6-000000000021', 'tap', 'dang-dien-ra', 'fixture-qr-d3b-live', now() + interval '5 minutes'),
  ('a6a6a6a6-a6a6-46a6-86a6-000000000032', 'a6a6a6a6-a6a6-46a6-86a6-000000000021', 'tap', 'da-xong', 'fixture-qr-d3b-ended', now() + interval '5 minutes');

insert into public.students (id, class_id, code)
values ('a6a6a6a6-a6a6-46a6-86a6-000000000041', 'a6a6a6a6-a6a6-46a6-86a6-000000000021', 'HS-01');
insert into public.students (id, class_id, code, is_temp, merged_into)
values ('a6a6a6a6-a6a6-46a6-86a6-000000000042', 'a6a6a6a6-a6a6-46a6-86a6-000000000021', 'HS-02', true, 'a6a6a6a6-a6a6-46a6-86a6-000000000041');

insert into public.stations (id, class_session_id, number, token_hash)
values ('a6a6a6a6-a6a6-46a6-86a6-000000000051', 'a6a6a6a6-a6a6-46a6-86a6-000000000031', 1, 'fixture-station-d3b');

create temp table _open_station_result (result jsonb);
grant select, insert on _open_station_result to service_role;

select ok(
  (select not p.prosecdef and p.proconfig @> array['search_path=""']
   from pg_catalog.pg_proc p where p.oid = to_regprocedure('public.open_station_atomic(text,integer,text)')),
  'mở trạm dùng chữ ký đã thống nhất, SECURITY INVOKER và search_path cố định'
);

select ok(
  not has_function_privilege('anon', to_regprocedure('public.open_station_atomic(text,integer,text)'), 'EXECUTE')
  and not has_function_privilege('authenticated', to_regprocedure('public.open_station_atomic(text,integer,text)'), 'EXECUTE')
  and has_function_privilege('service_role', to_regprocedure('public.open_station_atomic(text,integer,text)'), 'EXECUTE'),
  'chỉ service_role được gọi mở trạm'
);

set local role service_role;

select lives_ok(
  $$insert into _open_station_result select public.open_station_atomic('fixture-qr-d3b-live', 2, 'fixture-station-d3b-two')$$,
  'trạm 2 hợp lệ với lớp cấu hình hai trạm'
);

select ok(
  (select result->'class' = '{"id":"a6a6a6a6-a6a6-46a6-86a6-000000000021","name":"Lớp kiểm thử Đ3B","kind":"thuong","under18":true}'::jsonb
   and result->'session' = '{"id":"a6a6a6a6-a6a6-46a6-86a6-000000000031","kind":"tap"}'::jsonb
   and result->'assignment' = '{"module":"cpr","level":1,"prop":null}'::jsonb
   from _open_station_result),
  'mở trạm trả metadata lớp, buổi và bài tập đúng hợp đồng'
);

select ok(
  (select s.number = 2 and s.closed_at is null and s.last_seen_at is not null
   from _open_station_result r join public.stations s on s.id = (r.result->>'station_id')::uuid),
  'station_id trỏ đến trạm hoạt động vừa được mở'
);

select throws_ok(
  $$select public.open_station_atomic('fixture-qr-d3b-live', 2, 'fixture-station-duplicate')$$,
  '23505', 'station_taken', 'số trạm đang mở đã dùng bị từ chối'
);

select throws_ok(
  $$select public.open_station_atomic('fixture-qr-d3b-live', 6, 'fixture-station-exceeds-count')$$,
  'P0001', 'invalid_station_number', 'số hợp lệ trong 1–6 vẫn phải nằm trong cấu hình lớp'
);

select throws_ok(
  $$select public.open_station_atomic('fixture-qr-d3b-live', 7, 'fixture-station-out-of-range')$$,
  'P0001', 'invalid_station_number', 'số trạm ngoài 1–6 bị từ chối'
);

select throws_ok(
  $$select public.open_station_atomic('fixture-qr-d3b-unknown', 2, 'fixture-station-unknown')$$,
  'P0001', 'qr_invalid', 'QR không khớp bị từ chối'
);

select throws_ok(
  $$select public.open_station_atomic('fixture-qr-d3b-ended', 2, 'fixture-station-ended')$$,
  'P0001', 'qr_expired', 'QR còn hash ở buổi đã đóng giữ mã lỗi hết hiệu lực'
);

update public.class_sessions set qr_expires_at = now() - interval '1 second'
where id = 'a6a6a6a6-a6a6-46a6-86a6-000000000031';

select throws_ok(
  $$select public.open_station_atomic('fixture-qr-d3b-live', 2, 'fixture-station-expired')$$,
  'P0001', 'qr_expired', 'QR hết hạn của buổi đang diễn ra bị từ chối'
);

select throws_ok(
  $$select public.record_station_result(
    'a6a6a6a6-a6a6-46a6-86a6-000000000061', 'a6a6a6a6-a6a6-46a6-86a6-000000000031',
    'a6a6a6a6-a6a6-46a6-86a6-000000000051', 'a6a6a6a6-a6a6-46a6-86a6-000000000042',
    'cpr', 1::smallint, 'pass', now(), '{}'
  )$$,
  'P0001', 'student_not_found', 'không ghi lượt mới vào học viên đã ghép'
);

select is(
  (select count(*) from public.turn_results where id = 'a6a6a6a6-a6a6-46a6-86a6-000000000061'),
  0::bigint, 'lượt bị từ chối không tạo bản ghi'
);

reset role;
select * from finish();
rollback;
