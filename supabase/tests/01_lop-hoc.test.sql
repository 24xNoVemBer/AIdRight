begin;

select plan(53);

-- Tạo dữ liệu kiểm thử tự chứa trong giao dịch (sẽ tự rollback khi kết thúc)
do $$
declare
  v_org_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001';
  v_org_b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-000000000002';
  v_gv_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-000000000011';
  v_gv_b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-000000000012';
  v_cls_adult_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-000000000101';
  v_cls_u18_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-000000000102';
  v_cls_b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-000000000103';
  v_stu_adult_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-000000000201';
  v_stu_u18_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-000000000202';
  v_stu_b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-000000000203';
  v_sess_a1 uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-000000000301';
  v_sess_a2 uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-000000000302';
  v_sess_b1 uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-000000000303';
  v_station_a1 uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-000000000401';
  v_result_a1 uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-000000000501';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token,
    email_change_token_new, email_change, raw_app_meta_data,
    raw_user_meta_data, created_at, updated_at
  )
  values
    (
      '00000000-0000-0000-0000-000000000000', v_gv_a, 'authenticated', 'authenticated',
      'test-gv-a@aidright.test', extensions.crypt(encode(extensions.gen_random_bytes(16), 'hex'), extensions.gen_salt('bf')),
      now(), '', '', '', '', '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Giảng viên A"}'::jsonb, now(), now()
    ),
    (
      '00000000-0000-0000-0000-000000000000', v_gv_b, 'authenticated', 'authenticated',
      'test-gv-b@aidright.test', extensions.crypt(encode(extensions.gen_random_bytes(16), 'hex'), extensions.gen_salt('bf')),
      now(), '', '', '', '', '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Giảng viên B"}'::jsonb, now(), now()
    );

  insert into public.orgs (id, name) values
    (v_org_a, 'Đơn vị thí điểm A'),
    (v_org_b, 'Đơn vị thí điểm B');

  insert into public.instructors (id, org_id, display_name) values
    (v_gv_a, v_org_a, 'Giảng viên A'),
    (v_gv_b, v_org_b, 'Giảng viên B');

  insert into public.classes (
    id, instructor_id, name, kind, under18, status,
    assigned_module, assigned_level, assigned_prop, station_count
  ) values
    (v_cls_adult_a, v_gv_a, 'TEST-NL-A', 'thi-diem-can-thiep', false, 'open', 'cpr', 2, 'Búp bê tập CPR', 4),
    (v_cls_u18_a, v_gv_a, 'TEST-U18-A', 'thi-diem-can-thiep', true, 'open', 'cpr', 2, 'Búp bê tập CPR', 4),
    (v_cls_b, v_gv_b, 'TEST-NL-B', 'thuong', false, 'open', 'cpr', 1, 'Gối', 2);

  insert into public.students (id, class_id, code, display_name) values
    (v_stu_adult_a, v_cls_adult_a, 'HV-01', 'Nguyễn An'),
    (v_stu_u18_a, v_cls_u18_a, 'HS-01', null),
    (v_stu_b, v_cls_b, 'HV-01', 'Trần Bình');

  insert into public.class_sessions (id, class_id, kind, scheduled_on, status, started_at) values
    (v_sess_a1, v_cls_adult_a, 'tap', '2027-03-10', 'dang-dien-ra', now()),
    (v_sess_a2, v_cls_adult_a, 'kiem-tra-sau', '2027-03-17', 'chua-bat-dau', null),
    (v_sess_b1, v_cls_b, 'tap', '2027-03-12', 'chua-bat-dau', null);

  insert into public.stations (id, class_session_id, number, token_hash, last_seen_at) values
    (v_station_a1, v_sess_a1, 1, 'hash-test-station-a1', now());

  insert into public.turn_results (
    id, class_session_id, station_id, student_id,
    is_test, include_in_research, module, level, outcome, recorded_at, payload
  ) values (
    v_result_a1, v_sess_a1, v_station_a1, v_stu_adult_a,
    false, false, 'cpr', 2, 'pass', now(),
    '{"metrics":{"meanRateBpm":110,"depth":"chưa đo"}}'::jsonb
  );
end $$;

-- ============================================================================
-- 1. duoi-18-tu-choi-ten
-- ============================================================================
select throws_like(
  $$insert into public.students (class_id, code, display_name)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000102', 'HS-99', 'Nguyễn An')$$,
  '%under18_name_forbidden%',
  'duoi-18-tu-choi-ten: INSERT display_name vào lớp under18 phải báo under18_name_forbidden'
);

select throws_like(
  $$insert into public.students (class_id, code, display_name)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000102', 'HS-98', '')$$,
  '%under18_name_forbidden%',
  'duoi-18-tu-choi-ten: INSERT display_name chuỗi rỗng vào lớp under18 phải báo under18_name_forbidden'
);

select throws_like(
  $$update public.students
    set display_name = 'Lê Chi'
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000202'$$,
  '%under18_name_forbidden%',
  'duoi-18-tu-choi-ten: UPDATE display_name ở lớp under18 phải báo under18_name_forbidden'
);

select throws_like(
  $$update public.students
    set class_id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000102'
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000201'$$,
  '%under18_name_forbidden%',
  'duoi-18-tu-choi-ten: chuyển học viên có tên sang lớp under18 phải báo under18_name_forbidden'
);

select throws_like(
  $$update public.classes
    set under18 = true
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000101'$$,
  '%under18_name_forbidden%',
  'duoi-18-tu-choi-ten: đổi lớp đang có học viên mang display_name sang under18=true phải báo under18_name_forbidden'
);

select lives_ok(
  $$insert into public.students (class_id, code, display_name)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000102', 'HS-02', null)$$,
  'duoi-18-tu-choi-ten: INSERT học viên chỉ có mã số (display_name NULL) vào lớp under18 hợp lệ'
);

-- ============================================================================
-- 2. mot-buoi-dang-dien-ra (+ stations partial unique + turn_results 64KB limit)
-- ============================================================================
select throws_ok(
  $$update public.class_sessions
    set status = 'dang-dien-ra'
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000302'$$,
  '23505',
  null,
  'mot-buoi-dang-dien-ra: bật hai buổi dang-dien-ra cùng lớp phải lỗi unique'
);

select lives_ok(
  $$update public.class_sessions
    set status = 'dang-dien-ra'
    where id = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000303'$$,
  'mot-buoi-dang-dien-ra: lớp khác vẫn bật buổi dang-dien-ra bình thường'
);

select throws_ok(
  $$insert into public.stations (class_session_id, number, token_hash)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000301', 1, 'hash-test-station-dup')$$,
  '23505',
  null,
  'stations-unique: hai trạm đang mở cùng số trong một buổi phải lỗi unique'
);

select lives_ok(
  $$update public.stations set closed_at = now()
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000401';
    insert into public.stations (class_session_id, number, token_hash)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000301', 1, 'hash-test-station-reopen')$$,
  'stations-unique: mở lại cùng số trạm sau khi trạm cũ đã đóng hợp lệ'
);

select throws_ok(
  $$insert into public.turn_results (
      class_session_id, student_id, is_test, include_in_research,
      module, level, outcome, payload
    ) values (
      'aaaaaaaa-aaaa-4aaa-8aaa-000000000301',
      'aaaaaaaa-aaaa-4aaa-8aaa-000000000201',
      false, false, 'cpr', 2, 'pass',
      jsonb_build_object('blob', repeat('x', 70000))
    )$$,
  '23514',
  null,
  'turn-results-64kb: payload vượt quá 64 KB phải bị từ chối'
);

-- ============================================================================
-- 3. dong-y-duoi-18-can-hai-phieu (và kiểm tra cả lớp người lớn)
-- ============================================================================
select is(
  public.has_research_consent('aaaaaaaa-aaaa-4aaa-8aaa-000000000202'::uuid),
  false,
  'dong-y-duoi-18-can-hai-phieu: chưa có bản ghi consent -> false'
);

insert into public.consents (student_id, school_on, parent_on, withdrawn_at)
values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000202', '2027-03-08', null, null);

select is(
  public.has_research_consent('aaaaaaaa-aaaa-4aaa-8aaa-000000000202'::uuid),
  false,
  'dong-y-duoi-18-can-hai-phieu: chỉ có school_on -> false'
);

update public.consents
set parent_on = '2027-03-09'
where student_id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000202';

select is(
  public.has_research_consent('aaaaaaaa-aaaa-4aaa-8aaa-000000000202'::uuid),
  true,
  'dong-y-duoi-18-can-hai-phieu: đủ school_on và parent_on -> true'
);

update public.consents
set withdrawn_at = now()
where student_id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000202';

select is(
  public.has_research_consent('aaaaaaaa-aaaa-4aaa-8aaa-000000000202'::uuid),
  false,
  'dong-y-duoi-18-can-hai-phieu: có withdrawn_at -> false'
);

select is(
  public.has_research_consent('aaaaaaaa-aaaa-4aaa-8aaa-000000000201'::uuid),
  false,
  'dong-y-nguoi-lon: chưa có adult_on -> false'
);

insert into public.consents (student_id, adult_on, withdrawn_at)
values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000201', '2027-03-08', null);

select is(
  public.has_research_consent('aaaaaaaa-aaaa-4aaa-8aaa-000000000201'::uuid),
  true,
  'dong-y-nguoi-lon: có adult_on -> true'
);

update public.consents
set withdrawn_at = now()
where student_id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000201';

select is(
  public.has_research_consent('aaaaaaaa-aaaa-4aaa-8aaa-000000000201'::uuid),
  false,
  'dong-y-nguoi-lon: có withdrawn_at -> false'
);

-- ============================================================================
-- 4. rls-khong-doc-lop-nguoi-khac (+ kiểm tra quyền đọc/ghi của giảng viên)
-- ============================================================================
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claim.role', '', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-000000000012","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*)::int from public.classes where id in ('aaaaaaaa-aaaa-4aaa-8aaa-000000000101', 'aaaaaaaa-aaaa-4aaa-8aaa-000000000102')),
  0,
  'rls-khong-doc-lop-nguoi-khac: giảng viên B không đọc được classes của A'
);

select is(
  (select count(*)::int from public.students where class_id in ('aaaaaaaa-aaaa-4aaa-8aaa-000000000101', 'aaaaaaaa-aaaa-4aaa-8aaa-000000000102')),
  0,
  'rls-khong-doc-lop-nguoi-khac: giảng viên B không đọc được students của A'
);

select is(
  (select count(*)::int from public.class_sessions where class_id in ('aaaaaaaa-aaaa-4aaa-8aaa-000000000101', 'aaaaaaaa-aaaa-4aaa-8aaa-000000000102')),
  0,
  'rls-khong-doc-lop-nguoi-khac: giảng viên B không đọc được class_sessions của A'
);

select is(
  (select count(*)::int from public.stations where class_session_id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000301'),
  0,
  'rls-khong-doc-lop-nguoi-khac: giảng viên B không đọc được stations của A'
);

select is(
  (select count(*)::int from public.turn_results where class_session_id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000301'),
  0,
  'rls-khong-doc-lop-nguoi-khac: giảng viên B không đọc được turn_results của A'
);

select is(
  (select count(*)::int from public.consents where student_id in ('aaaaaaaa-aaaa-4aaa-8aaa-000000000201', 'aaaaaaaa-aaaa-4aaa-8aaa-000000000202')),
  0,
  'rls-khong-doc-lop-nguoi-khac: giảng viên B không đọc được consents của A'
);

select is(
  (select count(*)::int from public.instructors where id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000011'),
  0,
  'rls-khong-doc-lop-nguoi-khac: giảng viên B không đọc được hồ sơ instructors của A'
);

select is(
  (select count(*)::int from public.classes where id = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000103'),
  1,
  'rls-chinh-chu: giảng viên B đọc được lớp của chính mình'
);

select is(
  (select count(*)::int from public.orgs where id = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000002'),
  1,
  'rls-chinh-chu: giảng viên B đọc được đơn vị của mình'
);

-- Chuyển sang giảng viên A để kiểm tra chỉ đọc stations & turn_results của lớp mình
reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-000000000011","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*)::int from public.stations where class_session_id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000301'),
  2,
  'rls-chinh-chu: giảng viên A đọc được stations của lớp mình'
);

select is(
  (select count(*)::int from public.turn_results where class_session_id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000301'),
  1,
  'rls-chinh-chu: giảng viên A đọc được turn_results của lớp mình'
);

select throws_ok(
  $$insert into public.stations (class_session_id, number, token_hash)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000301', 2, 'hash-should-fail')$$,
  '42501',
  null,
  'rls-chi-doc-tram: giảng viên không được ghi vào stations'
);

select throws_ok(
  $$insert into public.turn_results (
      class_session_id, student_id, is_test, include_in_research,
      module, level, outcome, payload
    ) values (
      'aaaaaaaa-aaaa-4aaa-8aaa-000000000301',
      'aaaaaaaa-aaaa-4aaa-8aaa-000000000201',
      false, false, 'cpr', 2, 'pass', '{}'::jsonb
    )$$,
  '42501',
  null,
  'rls-chi-doc-ket-qua: giảng viên không được ghi vào turn_results'
);

-- ============================================================================
-- 5. anon-khong-doc-gi (tất cả 8 bảng -> 0 dòng)
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;

select is((select count(*)::int from public.orgs), 0, 'anon-khong-doc-gi: orgs -> 0 dòng');
select is((select count(*)::int from public.instructors), 0, 'anon-khong-doc-gi: instructors -> 0 dòng');
select is((select count(*)::int from public.classes), 0, 'anon-khong-doc-gi: classes -> 0 dòng');
select is((select count(*)::int from public.students), 0, 'anon-khong-doc-gi: students -> 0 dòng');
select is((select count(*)::int from public.class_sessions), 0, 'anon-khong-doc-gi: class_sessions -> 0 dòng');
select is((select count(*)::int from public.stations), 0, 'anon-khong-doc-gi: stations -> 0 dòng');
select is((select count(*)::int from public.turn_results), 0, 'anon-khong-doc-gi: turn_results -> 0 dòng');
select is((select count(*)::int from public.consents), 0, 'anon-khong-doc-gi: consents -> 0 dòng');

reset role;

-- ============================================================================
-- 6. gioi-han-quyen-ghi: thu hồi TRUNCATE/REFERENCES/TRIGGER & khóa cột class_sessions
-- ============================================================================
select is(
  (
    select count(*)::int
    from (
      values
        ('orgs'), ('instructors'), ('classes'), ('students'),
        ('class_sessions'), ('stations'), ('turn_results'), ('consents')
    ) as t(relname)
    cross join (values ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as p(priv)
    where has_table_privilege('anon', format('public.%I', t.relname), p.priv)
  ),
  0,
  'gioi-han-quyen-ghi: anon không có quyền TRUNCATE/REFERENCES/TRIGGER trên cả 8 bảng'
);

select is(
  (
    select count(*)::int
    from (
      values
        ('orgs'), ('instructors'), ('classes'), ('students'),
        ('class_sessions'), ('stations'), ('turn_results'), ('consents')
    ) as t(relname)
    cross join (values ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as p(priv)
    where has_table_privilege('authenticated', format('public.%I', t.relname), p.priv)
  ),
  0,
  'gioi-han-quyen-ghi: authenticated không có quyền TRUNCATE/REFERENCES/TRIGGER trên cả 8 bảng'
);

select is(
  (
    select count(*)::int
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    cross join lateral pg_catalog.aclexplode(
      coalesce(c.relacl, pg_catalog.acldefault('r', c.relowner))
    ) a
    where n.nspname = 'public'
      and c.relname in (
        'orgs', 'instructors', 'classes', 'students',
        'class_sessions', 'stations', 'turn_results', 'consents'
      )
      and a.grantee = 0::oid
      and a.privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER')
  ),
  0,
  'gioi-han-quyen-ghi: PUBLIC không còn quyền TRUNCATE/REFERENCES/TRIGGER trên cả 8 bảng'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-000000000011","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (
    with ins as (
      insert into public.class_sessions (class_id, kind, scheduled_on)
      values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000101', 'tap', '2027-03-24')
      returning status
    )
    select status from ins
  ),
  'chua-bat-dau',
  'gioi-han-quyen-ghi: giảng viên A chèn lịch 3 cột nhận mặc định status = chua-bat-dau'
);

select throws_ok(
  $$insert into public.class_sessions (class_id, kind, scheduled_on)
    values ('bbbbbbbb-bbbb-4bbb-8bbb-000000000103', 'tap', '2027-03-24')$$,
  '42501',
  null,
  'gioi-han-quyen-ghi: giảng viên A không được chèn lịch vào lớp của giảng viên B'
);

select throws_ok(
  $$insert into public.class_sessions (class_id, kind, scheduled_on, status)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000101', 'tap', '2027-03-25', 'chua-bat-dau')$$,
  '42501',
  null,
  'gioi-han-quyen-ghi: giảng viên không được truyền trực tiếp cột status khi chèn class_sessions'
);

select throws_ok(
  $$insert into public.class_sessions (class_id, kind, scheduled_on, qr_token_hash)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000101', 'tap', '2027-03-25', 'forged-hash')$$,
  '42501',
  null,
  'gioi-han-quyen-ghi: giảng viên không được truyền cột qr_token_hash khi chèn class_sessions'
);

select throws_ok(
  $$update public.class_sessions
    set scheduled_on = '2027-03-28'
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000302'$$,
  '42501',
  null,
  'gioi-han-quyen-ghi: giảng viên không được UPDATE trực tiếp bảng class_sessions'
);

select throws_ok(
  $$delete from public.class_sessions
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000302'$$,
  '42501',
  null,
  'gioi-han-quyen-ghi: giảng viên không được DELETE trực tiếp bảng class_sessions'
);

-- ============================================================================
-- 7. dong-bo-giao-dich-consent (Đ2B): thu hồi quyền ghi trực tiếp bảng consents từ authenticated
-- ============================================================================
select is(
  (
    has_table_privilege('authenticated', 'public.consents', 'INSERT')
    or has_table_privilege('authenticated', 'public.consents', 'UPDATE')
    or has_table_privilege('authenticated', 'public.consents', 'DELETE')
  ),
  false,
  'dong-bo-consent: authenticated không có quyền INSERT/UPDATE/DELETE trực tiếp trên consents'
);

select is(
  has_table_privilege('authenticated', 'public.consents', 'SELECT'),
  true,
  'dong-bo-consent: authenticated vẫn giữ quyền SELECT trên consents theo RLS'
);

select throws_ok(
  $$insert into public.consents (student_id, adult_on)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-000000000201', '2027-03-10')$$,
  '42501',
  null,
  'dong-bo-consent: giảng viên không được INSERT trực tiếp vào consents'
);

select throws_ok(
  $$update public.consents
    set withdrawn_at = null
    where student_id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000201'$$,
  '42501',
  null,
  'dong-bo-consent: giảng viên không được UPDATE trực tiếp bảng consents'
);

select throws_ok(
  $$delete from public.consents
    where student_id = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000201'$$,
  '42501',
  null,
  'dong-bo-consent: giảng viên không được DELETE trực tiếp bảng consents'
);

reset role;

select * from finish();

rollback;
