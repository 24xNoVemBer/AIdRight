begin;

select plan(87);

-- Chỉ mở nghiên cứu trong giao dịch kiểm thử tổng hợp này.
update private.research_export_settings set enabled = true;

-- Tạo dữ liệu kiểm thử tự chứa trong giao dịch (rollback hoàn toàn khi kết thúc)
do $$
declare
  v_org_a       uuid := 'cccccccc-cccc-4ccc-8ccc-000000000001';
  v_org_b       uuid := 'dddddddd-dddd-4ddd-8ddd-000000000002';
  v_gv_a        uuid := 'cccccccc-cccc-4ccc-8ccc-000000000011';
  v_gv_b        uuid := 'dddddddd-dddd-4ddd-8ddd-000000000012';

  v_cls_a       uuid := 'cccccccc-cccc-4ccc-8ccc-000000000101'; -- thi-diem-can-thiep, người lớn
  v_cls_u18_a   uuid := 'cccccccc-cccc-4ccc-8ccc-000000000102'; -- thi-diem-can-thiep, dưới 18
  v_cls_ctrl_a  uuid := 'cccccccc-cccc-4ccc-8ccc-000000000103'; -- thi-diem-doi-chung, người lớn
  v_cls_norm_a  uuid := 'cccccccc-cccc-4ccc-8ccc-000000000104'; -- thuong, người lớn
  v_cls_b       uuid := 'dddddddd-dddd-4ddd-8ddd-000000000105'; -- lớp của giảng viên B

  -- Học viên lớp v_cls_a
  v_stu_a1      uuid := 'cccccccc-cccc-4ccc-8ccc-000000000201';
  v_stu_a2      uuid := 'cccccccc-cccc-4ccc-8ccc-000000000202';
  v_stu_a3      uuid := 'cccccccc-cccc-4ccc-8ccc-000000000203';
  v_stu_a4      uuid := 'cccccccc-cccc-4ccc-8ccc-000000000204';
  v_stu_a_temp  uuid := 'cccccccc-cccc-4ccc-8ccc-000000000205';

  -- Học viên lớp v_cls_u18_a
  v_stu_u18_1   uuid := 'cccccccc-cccc-4ccc-8ccc-000000000211';
  v_stu_u18_2   uuid := 'cccccccc-cccc-4ccc-8ccc-000000000212';
  v_stu_u18_3   uuid := 'cccccccc-cccc-4ccc-8ccc-000000000213';

  -- Học viên lớp đối chứng & lớp thường
  v_stu_ctrl_1  uuid := 'cccccccc-cccc-4ccc-8ccc-000000000221';
  v_stu_norm_1  uuid := 'cccccccc-cccc-4ccc-8ccc-000000000231';

  -- Học viên lớp B
  v_stu_b1      uuid := 'dddddddd-dddd-4ddd-8ddd-000000000241';

  -- Buổi học
  v_sess_a_pre  uuid := 'cccccccc-cccc-4ccc-8ccc-000000000301'; -- kiem-tra-truoc (da-xong)
  v_sess_a_tap  uuid := 'cccccccc-cccc-4ccc-8ccc-000000000302'; -- tap (chua-bat-dau)
  v_sess_a_post uuid := 'cccccccc-cccc-4ccc-8ccc-000000000303'; -- kiem-tra-sau (chua-bat-dau)
  v_sess_u18_1  uuid := 'cccccccc-cccc-4ccc-8ccc-000000000311';
  v_sess_ctrl_1 uuid := 'cccccccc-cccc-4ccc-8ccc-000000000321';
  v_sess_norm_1 uuid := 'cccccccc-cccc-4ccc-8ccc-000000000331';
  v_sess_b1     uuid := 'dddddddd-dddd-4ddd-8ddd-000000000341';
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
      'rpc-test-gv-a@aidright.test', extensions.crypt(encode(extensions.gen_random_bytes(16), 'hex'), extensions.gen_salt('bf')),
      now(), '', '', '', '', '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"GV Test RPC A"}'::jsonb, now(), now()
    ),
    (
      '00000000-0000-0000-0000-000000000000', v_gv_b, 'authenticated', 'authenticated',
      'rpc-test-gv-b@aidright.test', extensions.crypt(encode(extensions.gen_random_bytes(16), 'hex'), extensions.gen_salt('bf')),
      now(), '', '', '', '', '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"GV Test RPC B"}'::jsonb, now(), now()
    );

  insert into public.orgs (id, name) values
    (v_org_a, 'Đơn vị RPC A'),
    (v_org_b, 'Đơn vị RPC B');

  insert into public.instructors (id, org_id, display_name) values
    (v_gv_a, v_org_a, 'GV Test RPC A'),
    (v_gv_b, v_org_b, 'GV Test RPC B');

  insert into public.classes (
    id, instructor_id, name, kind, under18, status,
    assigned_module, assigned_level, assigned_prop, station_count
  ) values
    (v_cls_a,      v_gv_a, 'RPC-CTĐ-01',  'thi-diem-can-thiep', false, 'open', 'cpr', 2, 'bup-be', 4),
    (v_cls_u18_a,  v_gv_a, 'RPC-THPT-01', 'thi-diem-can-thiep', true,  'open', 'cpr', 2, 'bup-be', 4),
    (v_cls_ctrl_a, v_gv_a, 'RPC-DC-01',   'thi-diem-doi-chung', false, 'open', 'cpr', 2, 'bup-be', 2),
    (v_cls_norm_a, v_gv_a, 'RPC-TH-01',   'thuong',             false, 'open', 'cpr', 1, 'goi',    2),
    (v_cls_b,      v_gv_b, 'RPC-B-01',    'thuong',             false, 'open', 'cpr', 1, 'goi',    2);

  insert into public.students (id, class_id, code, display_name, is_temp) values
    (v_stu_a1,     v_cls_a,      'HV-01',  'Nguyễn An',  false),
    (v_stu_a2,     v_cls_a,      'HV-02',  'Trần Bình',  false),
    (v_stu_a3,     v_cls_a,      'HV-03',  'Lê Chi',     false),
    (v_stu_a4,     v_cls_a,      'HV-04',  'Phạm Dung',  false),
    (v_stu_a_temp, v_cls_a,      'TMP-01', 'Ngô Minh',   true),
    (v_stu_u18_1,  v_cls_u18_a,  'HS-01',  null,         false),
    (v_stu_u18_2,  v_cls_u18_a,  'HS-02',  null,         false),
    (v_stu_u18_3,  v_cls_u18_a,  'HS-03',  null,         false),
    (v_stu_ctrl_1, v_cls_ctrl_a, 'DC-01',  'Vũ Hải',     false),
    (v_stu_norm_1, v_cls_norm_a, 'TH-01',  'Bùi Lan',    false),
    (v_stu_b1,     v_cls_b,      'HV-01',  'Đỗ Khánh',   false);

  insert into public.consents (student_id, adult_on, school_on, parent_on, withdrawn_at) values
    (v_stu_a1,     '2027-03-08', null,         null,         null),
    (v_stu_a4,     '2027-03-08', null,         null,         null),
    (v_stu_u18_1,  null,         '2027-03-08', '2027-03-09', null),
    (v_stu_u18_2,  null,         '2027-03-08', null,         null),
    (v_stu_ctrl_1, '2027-03-08', null,         null,         null),
    (v_stu_norm_1, '2027-03-08', null,         null,         null);

  insert into public.class_sessions (id, class_id, kind, scheduled_on, status, started_at, ended_at) values
    (v_sess_a_pre,  v_cls_a,      'kiem-tra-truoc', '2027-03-10', 'da-xong',      '2027-03-10T02:00:00Z', '2027-03-10T02:45:00Z'),
    (v_sess_a_tap,  v_cls_a,      'tap',            '2027-03-10', 'chua-bat-dau', null, null),
    (v_sess_a_post, v_cls_a,      'kiem-tra-sau',   '2027-03-17', 'chua-bat-dau', null, null),
    (v_sess_u18_1,  v_cls_u18_a,  'kiem-tra-truoc', '2027-03-12', 'da-xong',      '2027-03-12T01:30:00Z', '2027-03-12T02:15:00Z'),
    (v_sess_ctrl_1, v_cls_ctrl_a, 'kiem-tra-truoc', '2027-03-10', 'da-xong',      '2027-03-10T03:00:00Z', '2027-03-10T03:45:00Z'),
    (v_sess_norm_1, v_cls_norm_a, 'tap',            '2027-03-15', 'da-xong',      '2027-03-15T02:00:00Z', '2027-03-15T02:45:00Z'),
    (v_sess_b1,     v_cls_b,      'tap',            '2027-03-12', 'chua-bat-dau', null, null);

  -- Kết quả ban đầu cho kiểm tra xuất & đồng ý
  insert into public.turn_results (
    id, class_session_id, station_id, student_id,
    is_test, include_in_research, module, level, outcome, recorded_at, payload
  ) values
    -- HV-01: 1 lượt nghiên cứu (include_in_research = true) + 1 lượt tập hồ sơ (include_in_research = false)
    (
      'cccccccc-cccc-4ccc-8ccc-000000000501', v_sess_a_pre, null, v_stu_a1,
      true, true, 'cpr', 2, 'fail', '2027-03-10T02:10:00Z',
      jsonb_build_object(
        'score', null,
        'metrics', jsonb_build_object('meanRateBpm', 96, 'handsOffCount', 2, 'depth', 'chưa đo'),
        'dangerErrors', jsonb_build_array(
          jsonb_build_object('code', 'long_pause', 'label', 'Dừng ép 14 giây', 'atSec', 70)
        )
      )
    ),
    (
      'cccccccc-cccc-4ccc-8ccc-000000000502', v_sess_a_pre, null, v_stu_a1,
      false, false, 'cpr', 2, 'pass', '2027-03-10T02:30:00Z',
      jsonb_build_object(
        'score', null,
        'metrics', jsonb_build_object('meanRateBpm', 110, 'handsOffCount', 0, 'depth', 'chưa đo'),
        'dangerErrors', jsonb_build_array()
      )
    ),
    -- Tên tạm TMP-01 có 1 lượt chỉ dùng luyện tập, kể cả sau khi ghép.
    (
      'cccccccc-cccc-4ccc-8ccc-000000000503', v_sess_a_pre, null, v_stu_a_temp,
      true, false, 'cpr', 3, 'pass', '2027-03-10T02:35:00Z',
      jsonb_build_object(
        'score', 88,
        'metrics', jsonb_build_object('meanRateBpm', 112, 'handsOffCount', 0, 'depth', 'chưa đo'),
        'dangerErrors', jsonb_build_array()
      )
    ),
    -- HV-04 có lượt nghiên cứu riêng, ghi từ hồ sơ đã có đồng ý.
    (
      'cccccccc-cccc-4ccc-8ccc-00000000050f', v_sess_a_pre, null, v_stu_a4,
      true, true, 'cpr', 2, 'pass', '2027-03-10T02:20:00Z', '{"score":77}'::jsonb
    ),
    -- Lớp dưới 18: HS-01 (đủ 2 phiếu, có lỗi nguy hiểm), HS-02 (chưa đủ phiếu, có handsOffCount)
    (
      'cccccccc-cccc-4ccc-8ccc-000000000511', v_sess_u18_1, null, v_stu_u18_1,
      true, true, 'cpr', 2, 'fail', '2027-03-12T01:40:00Z',
      jsonb_build_object(
        'score', null,
        'metrics', jsonb_build_object('meanRateBpm', 102, 'handsOffCount', 1, 'depth', 'chưa đo'),
        'dangerErrors', jsonb_build_array(
          jsonb_build_object('code', 'doll_lifted', 'label', 'Dốc ngược nạn nhân', 'atSec', 20)
        )
      )
    ),
    (
      'cccccccc-cccc-4ccc-8ccc-000000000512', v_sess_u18_1, null, v_stu_u18_2,
      true, false, 'cpr', 2, 'fail', '2027-03-12T01:45:00Z',
      jsonb_build_object(
        'score', null,
        'metrics', jsonb_build_object('meanRateBpm', 105, 'handsOffCount', 3, 'depth', 'chưa đo'),
        'dangerErrors', jsonb_build_array()
      )
    ),
    -- Lớp đối chứng
    (
      'cccccccc-cccc-4ccc-8ccc-000000000521', v_sess_ctrl_1, null, v_stu_ctrl_1,
      true, true, 'cpr', 2, 'pass', '2027-03-10T03:15:00Z',
      jsonb_build_object(
        'score', 91,
        'metrics', jsonb_build_object('meanRateBpm', 114, 'handsOffCount', 0, 'depth', 'chưa đo'),
        'dangerErrors', jsonb_build_array()
      )
    ),
    -- Lớp thường (ngay cả nếu có dòng include_in_research=true thì export_research_rows vẫn không xuất)
    (
      'cccccccc-cccc-4ccc-8ccc-000000000531', v_sess_norm_1, null, v_stu_norm_1,
      false, true, 'cpr', 1, 'pass', '2027-03-15T02:10:00Z',
      jsonb_build_object(
        'score', null,
        'metrics', jsonb_build_object('meanRateBpm', 110, 'handsOffCount', 0, 'depth', 'chưa đo'),
        'dangerErrors', jsonb_build_array()
      )
    );
end $$;

-- Bảng tạm giữ kết quả trung gian giữa các kiểm tra trong phiên test
create temp table _rpc_test_state (
  k text primary key,
  v text,
  ts timestamptz
);
grant all on table _rpc_test_state to public;

-- Đăng nhập giả làm giảng viên A
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claim.role', '', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-000000000011","role":"authenticated"}',
  true
);
set local role authenticated;

-- ============================================================================
-- 1. qr-10-phut: start_class_session sinh mã base64url, hạn 10p ± 5s, chỉ lưu hash
-- ============================================================================
do $$
declare
  v_res record;
begin
  select * into v_res
  from public.start_class_session('cccccccc-cccc-4ccc-8ccc-000000000302'::uuid);

  insert into _rpc_test_state (k, v, ts) values
    ('qr_token_1', v_res.qr_token, v_res.qr_expires_at);
end $$;

select ok(
  (select v ~ '^[A-Za-z0-9_-]{32}$' from _rpc_test_state where k = 'qr_token_1'),
  'qr-10-phut: qr_token là chuỗi base64url 32 ký tự từ 24 byte ngẫu nhiên (không dấu =)'
);

select ok(
  (
    select abs(extract(epoch from (ts - (now() + interval '10 minutes')))) <= 5
    from _rpc_test_state
    where k = 'qr_token_1'
  ),
  'qr-10-phut: qr_expires_at cách now() đúng 10 phút (± 5 giây)'
);

select is(
  (select status from public.class_sessions where id = 'cccccccc-cccc-4ccc-8ccc-000000000302'),
  'dang-dien-ra',
  'qr-10-phut: trạng thái buổi chuyển sang dang-dien-ra'
);

select ok(
  (select started_at is not null and ended_at is null from public.class_sessions where id = 'cccccccc-cccc-4ccc-8ccc-000000000302'),
  'qr-10-phut: đặt started_at và ended_at là null'
);

select isnt(
  (select qr_token_hash from public.class_sessions where id = 'cccccccc-cccc-4ccc-8ccc-000000000302'),
  (select v from _rpc_test_state where k = 'qr_token_1'),
  'qr-10-phut: trong bảng không lưu plaintext qr_token'
);

select is(
  (select qr_token_hash from public.class_sessions where id = 'cccccccc-cccc-4ccc-8ccc-000000000302'),
  (select encode(pg_catalog.sha256(convert_to(v, 'UTF8')), 'hex') from _rpc_test_state where k = 'qr_token_1'),
  'qr-10-phut: qr_token_hash khớp lowercase hex SHA-256 UTF-8 của qr_token'
);

-- Lưu hash cũ để kiểm tra ở mục 2
insert into _rpc_test_state (k, v)
select 'qr_hash_1', qr_token_hash
from public.class_sessions
where id = 'cccccccc-cccc-4ccc-8ccc-000000000302';

select throws_like(
  $$select * from public.start_class_session('cccccccc-cccc-4ccc-8ccc-000000000303'::uuid)$$,
  '%session_already_live%',
  'qr-10-phut: mở buổi khác khi lớp đang có buổi live phải báo session_already_live'
);

-- ============================================================================
-- 2. doi-qr-vo-hieu-ma-cu: refresh_session_qr đổi hash mới, hash cũ không còn
-- ============================================================================
do $$
declare
  v_res record;
begin
  select * into v_res
  from public.refresh_session_qr('cccccccc-cccc-4ccc-8ccc-000000000302'::uuid);

  insert into _rpc_test_state (k, v, ts) values
    ('qr_token_2', v_res.qr_token, v_res.qr_expires_at);
end $$;

select ok(
  (select v ~ '^[A-Za-z0-9_-]{32}$' from _rpc_test_state where k = 'qr_token_2'),
  'doi-qr-vo-hieu-ma-cu: mã mới là chuỗi base64url 32 ký tự'
);

select isnt(
  (select v from _rpc_test_state where k = 'qr_token_2'),
  (select v from _rpc_test_state where k = 'qr_token_1'),
  'doi-qr-vo-hieu-ma-cu: mã QR mới khác mã cũ'
);

select ok(
  (
    select abs(extract(epoch from (ts - (now() + interval '10 minutes')))) <= 5
    from _rpc_test_state
    where k = 'qr_token_2'
  ),
  'doi-qr-vo-hieu-ma-cu: hạn mã mới cách now() 10 phút (± 5 giây)'
);

select is(
  (select qr_token_hash from public.class_sessions where id = 'cccccccc-cccc-4ccc-8ccc-000000000302'),
  (select encode(pg_catalog.sha256(convert_to(v, 'UTF8')), 'hex') from _rpc_test_state where k = 'qr_token_2'),
  'doi-qr-vo-hieu-ma-cu: bảng cập nhật đúng hash của mã QR mới'
);

select is(
  (
    select count(*)::int
    from public.class_sessions
    where qr_token_hash = (select v from _rpc_test_state where k = 'qr_hash_1')
  ),
  0,
  'doi-qr-vo-hieu-ma-cu: hash mã QR cũ không còn tồn tại trong bảng'
);

-- ============================================================================
-- 3. trang-thai-truc-tuyen: live_session_view ngưỡng 30 giây, không lộ hash, status học viên
-- ============================================================================
reset role;

-- Chèn 3 trạm + lượt tập trong buổi đang diễn ra (chỉ service_role / postgres được ghi stations & turn_results)
insert into public.stations (
  id, class_session_id, number, token_hash, current_student_id, pending_count, last_seen_at, closed_at
) values
  (
    'cccccccc-cccc-4ccc-8ccc-000000000401', 'cccccccc-cccc-4ccc-8ccc-000000000302', 1,
    'hash-st-1', 'cccccccc-cccc-4ccc-8ccc-000000000201', 0, now() - interval '5 seconds', null
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-000000000402', 'cccccccc-cccc-4ccc-8ccc-000000000302', 2,
    'hash-st-2', 'cccccccc-cccc-4ccc-8ccc-000000000202', 3, now() - interval '31 seconds', null
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-000000000403', 'cccccccc-cccc-4ccc-8ccc-000000000302', 3,
    'hash-st-3', 'cccccccc-cccc-4ccc-8ccc-000000000205', 1, now() - interval '2 seconds', null
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-000000000404', 'cccccccc-cccc-4ccc-8ccc-000000000302', 4,
    'hash-st-4', null, 0, now() - interval '2 seconds', now() - interval '1 second'
  );

insert into public.turn_results (
  id, class_session_id, station_id, student_id,
  is_test, include_in_research, module, level, outcome, recorded_at, payload
) values
  (
    'cccccccc-cccc-4ccc-8ccc-000000000504', 'cccccccc-cccc-4ccc-8ccc-000000000302',
    'cccccccc-cccc-4ccc-8ccc-000000000402', 'cccccccc-cccc-4ccc-8ccc-000000000202',
    false, false, 'cpr', 2, 'fail', now(), '{}'::jsonb
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-000000000505', 'cccccccc-cccc-4ccc-8ccc-000000000302',
    'cccccccc-cccc-4ccc-8ccc-000000000401', 'cccccccc-cccc-4ccc-8ccc-000000000203',
    false, false, 'cpr', 2, 'pass', now(), '{}'::jsonb
  );

set local role authenticated;

select is(
  (public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'session'->>'id'),
  'cccccccc-cccc-4ccc-8ccc-000000000302',
  'trang-thai-truc-tuyen: live_session_view trả đúng id buổi dang-dien-ra'
);

select is(
  (public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'session') ? 'qr_token_hash',
  false,
  'trang-thai-truc-tuyen: live_session_view không làm lộ qr_token_hash'
);

select is(
  jsonb_array_length(public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'stations'),
  3,
  'trang-thai-truc-tuyen: chỉ liệt kê các trạm đang mở (closed_at is null)'
);

select is(
  (public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'stations'->0->>'online')::boolean,
  true,
  'trang-thai-truc-tuyen: trạm có last_seen_at cách đây 5 giây -> online true'
);

select is(
  (public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'stations'->0->>'currentStudentCode'),
  'HV-01',
  'trang-thai-truc-tuyen: trạm 1 hiển thị đúng currentStudentCode = HV-01'
);

select is(
  (public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'stations'->1->>'online')::boolean,
  false,
  'trang-thai-truc-tuyen: trạm có last_seen_at cách đây 31 giây -> online false'
);

select is(
  (public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'stations'->1->>'pendingCount')::int,
  3,
  'trang-thai-truc-tuyen: trạm 2 trả đúng pendingCount = 3'
);

select is(
  (
    select elem->>'status'
    from jsonb_array_elements(public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'students') elem
    where elem->>'code' = 'HV-01'
  ),
  'dang-tap',
  'trang-thai-truc-tuyen: HV-01 ở trạm trực tuyến -> status dang-tap'
);

select is(
  (
    select elem->>'status'
    from jsonb_array_elements(public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'students') elem
    where elem->>'code' = 'HV-02'
  ),
  'chua-dat',
  'trang-thai-truc-tuyen: HV-02 ở trạm mất kết nối (31s) và có lượt fail -> status chua-dat'
);

select is(
  (
    select elem->>'status'
    from jsonb_array_elements(public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'students') elem
    where elem->>'code' = 'HV-03'
  ),
  'dat',
  'trang-thai-truc-tuyen: HV-03 có lượt pass trong buổi -> status dat'
);

select is(
  (
    select elem->>'status'
    from jsonb_array_elements(public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'students') elem
    where elem->>'code' = 'HV-04'
  ),
  'chua-tap',
  'trang-thai-truc-tuyen: HV-04 chưa có lượt trong buổi -> status chua-tap'
);

select is(
  (
    select count(*)::int
    from jsonb_array_elements(public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000102'::uuid)->'students') elem
    where elem->'displayName' <> 'null'::jsonb
  ),
  0,
  'trang-thai-truc-tuyen: lớp dưới 18 luôn trả displayName = null trong live_session_view'
);

-- ============================================================================
-- 4. ghep-ten-tam: resolve_temp_student chuyển lượt tập và trạm, ghi nguồn ghép
-- ============================================================================
select lives_ok(
  $$select public.resolve_temp_student(
      'cccccccc-cccc-4ccc-8ccc-000000000205'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000204'::uuid,
      'Đối chiếu danh sách lớp'
    )$$,
  'ghep-ten-tam: ghép TMP-01 vào HV-04 trong cùng lớp thành công'
);

select is(
  (select student_id from public.turn_results where id = 'cccccccc-cccc-4ccc-8ccc-000000000503'),
  'cccccccc-cccc-4ccc-8ccc-000000000204'::uuid,
  'ghep-ten-tam: lượt tập của tên tạm được chuyển sang học viên đích HV-04'
);

select is(
  (select include_in_research from public.turn_results where id = 'cccccccc-cccc-4ccc-8ccc-000000000503'),
  false,
  'ghep-ten-tam: đồng ý của HV-04 không bật cờ nghiên cứu của lượt cũ'
);

select is(
  (select current_student_id from public.stations where id = 'cccccccc-cccc-4ccc-8ccc-000000000403'),
  'cccccccc-cccc-4ccc-8ccc-000000000204'::uuid,
  'ghep-ten-tam: trạm đang gán tên tạm được chuyển sang học viên đích'
);

select is(
  (select merged_into from public.students where id = 'cccccccc-cccc-4ccc-8ccc-000000000205'),
  'cccccccc-cccc-4ccc-8ccc-000000000204'::uuid,
  'ghep-ten-tam: students.merged_into trên tên tạm đặt đúng id học viên đích'
);

select is(
  (
    select count(*)::int
    from jsonb_array_elements(public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'students') elem
    where elem->>'id' = 'cccccccc-cccc-4ccc-8ccc-000000000205'
  ),
  0,
  'ghep-ten-tam: tên tạm đã ghép không còn xuất hiện trong live_session_view'
);

select throws_like(
  $$select public.resolve_temp_student(
      'cccccccc-cccc-4ccc-8ccc-000000000205'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000211'::uuid,
      'Đối chiếu danh sách lớp'
    )$$,
  '%not_owner%',
  'ghep-ten-tam: ghép hai học viên khác lớp phải báo not_owner'
);

-- ============================================================================
-- 5. ket-thuc-dong-tram: end_class_session đổi da-xong, xoá QR, đóng mọi trạm
-- ============================================================================
select lives_ok(
  $$select public.end_class_session('cccccccc-cccc-4ccc-8ccc-000000000302'::uuid)$$,
  'ket-thuc-dong-tram: kết thúc buổi học thành công'
);

select is(
  (select status from public.class_sessions where id = 'cccccccc-cccc-4ccc-8ccc-000000000302'),
  'da-xong',
  'ket-thuc-dong-tram: trạng thái buổi chuyển sang da-xong'
);

select ok(
  (
    select ended_at is not null and qr_token_hash is null and qr_expires_at is null
    from public.class_sessions
    where id = 'cccccccc-cccc-4ccc-8ccc-000000000302'
  ),
  'ket-thuc-dong-tram: đặt ended_at và xoá qr_token_hash, qr_expires_at'
);

select is(
  (
    select count(*)::int
    from public.stations
    where class_session_id = 'cccccccc-cccc-4ccc-8ccc-000000000302'
      and (closed_at is null or current_student_id is not null)
  ),
  0,
  'ket-thuc-dong-tram: mọi trạm của buổi đều có closed_at và current_student_id = null'
);

select is(
  public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)->'session',
  'null'::jsonb,
  'ket-thuc-dong-tram: live_session_view trả session = null sau khi kết thúc buổi'
);

-- ============================================================================
-- 6. rut-dong-y-ngung-nghien-cuu: withdraw_consent gỡ quyền nghiên cứu và giữ luyện tập
-- ============================================================================
-- Trước khi rút: HV-01 có trong export_research_rows với đúng participant_ref và study_group
select is(
  (
    select count(*)::int
    from public.export_research_rows('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid) r
    where r.participant_ref = left(encode(pg_catalog.sha256(convert_to(
        'cccccccc-cccc-4ccc-8ccc-000000000201' || 'cccccccc-cccc-4ccc-8ccc-000000000101', 'UTF8'
      )), 'hex'), 10)
      and r.study_group = 'can-thiep'
      and (r.metrics->>'dangerErrorCount')::int = 1
  ),
  1,
  'rut-dong-y-ngung-nghien-cuu: trước khi rút, HV-01 có mặt trong export_research_rows với đúng participant_ref'
);

select lives_ok(
  $$select public.withdraw_consent('cccccccc-cccc-4ccc-8ccc-000000000201'::uuid)$$,
  'rut-dong-y-ngung-nghien-cuu: gọi withdraw_consent cho HV-01 thành công'
);

select is(
  public.has_research_consent('cccccccc-cccc-4ccc-8ccc-000000000201'::uuid),
  false,
  'rut-dong-y-ngung-nghien-cuu: has_research_consent(HV-01) trở thành false'
);

select is(
  (
    select count(*)::int
    from public.turn_results
    where student_id = 'cccccccc-cccc-4ccc-8ccc-000000000201'
      and include_in_research = true
  ),
  0,
  'rut-dong-y-ngung-nghien-cuu: không còn lượt nào của HV-01 có quyền nghiên cứu'
);

select is(
  (
    select count(*)::int
    from public.turn_results
    where student_id = 'cccccccc-cccc-4ccc-8ccc-000000000201'
      and include_in_research = false
  ),
  2,
  'rut-dong-y-ngung-nghien-cuu: cả hai lượt luyện tập của HV-01 được giữ lại với cờ nghiên cứu false'
);

select is(
  (
    select count(*)::int
    from public.export_research_rows('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid) r
    where r.participant_ref = left(encode(pg_catalog.sha256(convert_to(
        'cccccccc-cccc-4ccc-8ccc-000000000201' || 'cccccccc-cccc-4ccc-8ccc-000000000101', 'UTF8'
      )), 'hex'), 10)
  ),
  0,
  'rut-dong-y-ngung-nghien-cuu: sau khi rút, export_research_rows không còn HV-01'
);

select is(
  (
    select count(*)::int
    from public.export_research_rows('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid) r
    where r.participant_ref = left(encode(pg_catalog.sha256(convert_to(
        'cccccccc-cccc-4ccc-8ccc-000000000204' || 'cccccccc-cccc-4ccc-8ccc-000000000101', 'UTF8'
      )), 'hex'), 10)
      and r.score = 77
  ),
  1,
  'rut-dong-y-ngung-nghien-cuu: lượt nghiên cứu riêng của HV-04 vẫn xuất hiện với score = 77'
);

select is(
  (
    select count(*)::int
    from public.export_practice_rows('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid) p
    where p.code = 'HV-01'
      and p.display_name = 'Nguyễn An'
      and p.outcome = 'pass'
  ),
  1,
  'rut-dong-y-ngung-nghien-cuu: sau khi rút đồng ý, export_practice_rows vẫn còn HV-01 và bản ghi luyện tập'
);

-- Kiểm tra upsert consents khi học viên chưa từng có bản ghi consents (HV-03)
select lives_ok(
  $$select public.withdraw_consent('cccccccc-cccc-4ccc-8ccc-000000000203'::uuid)$$,
  'rut-dong-y-ngung-nghien-cuu: withdraw_consent tự tạo bản ghi consents khi học viên chưa có dòng cũ'
);

select ok(
  (select withdrawn_at is not null from public.consents where student_id = 'cccccccc-cccc-4ccc-8ccc-000000000203'),
  'rut-dong-y-ngung-nghien-cuu: consents.withdrawn_at được ghi cho HV-03'
);

-- ============================================================================
-- 7. xuat-duoi-18-khong-ten (+ nhóm đối chứng và lớp thường trong export_research_rows)
-- ============================================================================
select is(
  (select count(*)::int from public.export_practice_rows('cccccccc-cccc-4ccc-8ccc-000000000102'::uuid)),
  3,
  'xuat-duoi-18-khong-ten: export_practice_rows trả đủ 3 học sinh chính thức lớp dưới 18'
);

select is(
  (
    select count(*)::int
    from public.export_practice_rows('cccccccc-cccc-4ccc-8ccc-000000000102'::uuid)
    where display_name is not null
  ),
  0,
  'xuat-duoi-18-khong-ten: display_name luôn null ở mọi dòng của lớp dưới 18'
);

select is(
  (
    select main_errors
    from public.export_practice_rows('cccccccc-cccc-4ccc-8ccc-000000000102'::uuid)
    where code = 'HS-01'
  ),
  'Dốc ngược nạn nhân',
  'xuat-duoi-18-khong-ten: trích đúng main_errors từ dangerErrors cho HS-01'
);

select is(
  (
    select main_errors
    from public.export_practice_rows('cccccccc-cccc-4ccc-8ccc-000000000102'::uuid)
    where code = 'HS-02'
  ),
  'Tay rời ngực 3 lần',
  'xuat-duoi-18-khong-ten: trích đúng main_errors từ handsOffCount cho HS-02'
);

select is(
  (select count(*)::int from public.export_research_rows('cccccccc-cccc-4ccc-8ccc-000000000102'::uuid)),
  1,
  'xuat-duoi-18-khong-ten: export_research_rows lớp dưới 18 chỉ lấy học sinh đủ cả 2 phiếu đồng ý (HS-01)'
);

select is(
  (select study_group from public.export_research_rows('cccccccc-cccc-4ccc-8ccc-000000000103'::uuid) limit 1),
  'doi-chung',
  'xuat-nhom-doi-chung: export_research_rows lớp thi-diem-doi-chung trả study_group = doi-chung'
);

select is(
  (select count(*)::int from public.export_research_rows('cccccccc-cccc-4ccc-8ccc-000000000104'::uuid)),
  0,
  'xuat-lop-thuong: export_research_rows lớp thuong luôn trả 0 dòng'
);

-- ============================================================================
-- 8. khong-phai-chu-lop: giảng viên B gọi CẢ 8 HÀM trên lớp của A -> not_owner (+ anon bị chặn)
-- ============================================================================
reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-dddd-4ddd-8ddd-000000000012","role":"authenticated"}',
  true
);
set local role authenticated;

select throws_like(
  $$select * from public.start_class_session('cccccccc-cccc-4ccc-8ccc-000000000303'::uuid)$$,
  '%not_owner%',
  'khong-phai-chu-lop: GV B gọi start_class_session lớp A -> not_owner'
);

select throws_like(
  $$select * from public.refresh_session_qr('cccccccc-cccc-4ccc-8ccc-000000000303'::uuid)$$,
  '%not_owner%',
  'khong-phai-chu-lop: GV B gọi refresh_session_qr lớp A -> not_owner'
);

select throws_like(
  $$select public.end_class_session('cccccccc-cccc-4ccc-8ccc-000000000303'::uuid)$$,
  '%not_owner%',
  'khong-phai-chu-lop: GV B gọi end_class_session lớp A -> not_owner'
);

select throws_like(
  $$select public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)$$,
  '%not_owner%',
  'khong-phai-chu-lop: GV B gọi live_session_view lớp A -> not_owner'
);

select throws_like(
  $$select public.resolve_temp_student(
      'cccccccc-cccc-4ccc-8ccc-000000000205'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000201'::uuid,
      'Đối chiếu danh sách lớp'
    )$$,
  '%not_owner%',
  'khong-phai-chu-lop: GV B gọi resolve_temp_student lớp A -> not_owner'
);

select throws_like(
  $$select public.withdraw_consent('cccccccc-cccc-4ccc-8ccc-000000000201'::uuid)$$,
  '%not_owner%',
  'khong-phai-chu-lop: GV B gọi withdraw_consent học viên lớp A -> not_owner'
);

select throws_like(
  $$select * from public.export_practice_rows('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)$$,
  '%not_owner%',
  'khong-phai-chu-lop: GV B gọi export_practice_rows lớp A -> not_owner'
);

select throws_like(
  $$select * from public.export_research_rows('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)$$,
  '%not_owner%',
  'khong-phai-chu-lop: GV B gọi export_research_rows lớp A -> not_owner'
);

-- Không có JWT sub -> not_owner
reset role;
select set_config('request.jwt.claims', '{}', true);
set local role authenticated;

select throws_like(
  $$select public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)$$,
  '%not_owner%',
  'khong-phai-chu-lop: auth.uid() null -> not_owner'
);

-- Vai anon không được quyền thực thi hàm RPC
reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;

select throws_ok(
  $$select public.live_session_view('cccccccc-cccc-4ccc-8ccc-000000000101'::uuid)$$,
  '42501',
  null,
  'khong-phai-chu-lop: vai anon không được phép execute RPC'
);

reset role;

-- ============================================================================
-- 9. record-station-result (Đ2A + Đ2B): quyền EXECUTE chỉ cho service_role, khóa buổi & đọc consent trong giao dịch
-- ============================================================================
select is(
  has_function_privilege('anon', 'public.has_research_consent(uuid)', 'EXECUTE'),
  false,
  'has-research-consent: anon không có quyền EXECUTE'
);

select is(
  has_function_privilege(
    'anon',
    'public.record_station_result(uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, jsonb)',
    'EXECUTE'
  ),
  false,
  'record-station-result: anon không có quyền EXECUTE'
);

select is(
  has_function_privilege(
    'authenticated',
    'public.record_station_result(uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, jsonb)',
    'EXECUTE'
  ),
  false,
  'record-station-result: authenticated không có quyền EXECUTE'
);

select is(
  (
    select count(*)::int
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    cross join lateral pg_catalog.aclexplode(
      coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
    ) a
    where n.nspname = 'public'
      and p.proname = 'record_station_result'
      and a.grantee = 0::oid
      and a.privilege_type = 'EXECUTE'
  ),
  0,
  'record-station-result: PUBLIC không có quyền EXECUTE'
);

select is(
  has_function_privilege(
    'service_role',
    'public.record_station_result(uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, jsonb)',
    'EXECUTE'
  ),
  true,
  'record-station-result: service_role có quyền EXECUTE'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-000000000011","role":"authenticated"}',
  true
);
set local role authenticated;

select throws_ok(
  $$select public.record_station_result(
      'cccccccc-cccc-4ccc-8ccc-000000000591'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000399'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000499'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000201'::uuid,
      'cpr', 2::smallint, 'pass', now(), '{}'::jsonb
    )$$,
  '42501',
  null,
  'record-station-result: giảng viên gọi trực tiếp bị từ chối 42501'
);

reset role;

do $$
declare
  v_cls_d2a  uuid := 'cccccccc-cccc-4ccc-8ccc-000000000199';
  v_stu_d2a1 uuid := 'cccccccc-cccc-4ccc-8ccc-000000000291';
  v_stu_d2a2 uuid := 'cccccccc-cccc-4ccc-8ccc-000000000292';
  v_sess_d2a uuid := 'cccccccc-cccc-4ccc-8ccc-000000000399';
  v_st_d2a   uuid := 'cccccccc-cccc-4ccc-8ccc-000000000499';
begin
  insert into public.classes (
    id, instructor_id, name, kind, under18, status,
    assigned_module, assigned_level, assigned_prop, station_count
  ) values (
    v_cls_d2a, 'cccccccc-cccc-4ccc-8ccc-000000000011', 'RPC-D2A-01',
    'thi-diem-can-thiep', false, 'open', 'cpr', 2, 'bup-be', 2
  );

  insert into public.students (id, class_id, code, display_name, is_temp) values
    (v_stu_d2a1, v_cls_d2a, 'HV-01', 'Nguyễn An', false),
    (v_stu_d2a2, v_cls_d2a, 'HV-02', 'Trần Bình', false);

  insert into public.consents (student_id, adult_on, withdrawn_at) values
    (v_stu_d2a1, '2027-03-19', null);

  insert into public.class_sessions (id, class_id, kind, scheduled_on, status, started_at) values
    (v_sess_d2a, v_cls_d2a, 'kiem-tra-sau', '2027-03-20', 'dang-dien-ra', now());

  insert into public.stations (id, class_session_id, number, token_hash, current_student_id, last_seen_at)
  values (v_st_d2a, v_sess_d2a, 1, 'hash-d2a-st-01', v_stu_d2a1, now() - interval '10 seconds');
end $$;

set local role service_role;

select is(
  public.record_station_result(
    'cccccccc-cccc-4ccc-8ccc-000000000591'::uuid,
    'cccccccc-cccc-4ccc-8ccc-000000000399'::uuid,
    'cccccccc-cccc-4ccc-8ccc-000000000499'::uuid,
    'cccccccc-cccc-4ccc-8ccc-000000000291'::uuid,
    'cpr', 2::smallint, 'pass', '2027-03-20T08:00:00Z'::timestamptz,
    '{"metrics":{"handsOffCount":0,"depth":"chưa đo"}}'::jsonb, true
  ),
  jsonb_build_object(
    'id', 'cccccccc-cccc-4ccc-8ccc-000000000591'::uuid,
    'duplicate', false,
    'include_in_research', false
  ),
  'record-station-result: marker live và phiếu đủ vẫn chưa chứng minh thời điểm tập'
);

select is(
  (
    select jsonb_build_object(
      'is_test', tr.is_test,
      'current_student_id', st.current_student_id
    )
    from public.turn_results tr
    join public.stations st on st.id = tr.station_id
    where tr.id = 'cccccccc-cccc-4ccc-8ccc-000000000591'::uuid
  ),
  jsonb_build_object('is_test', true, 'current_student_id', null),
  'record-station-result: tự suy is_test = true từ buổi kiem-tra-sau và xóa current_student_id của trạm'
);

reset role;
-- Dữ liệu tổng hợp để kiểm tương thích ACK của lượt đã mang cờ trước F06.
update public.turn_results set include_in_research = true
where id = 'cccccccc-cccc-4ccc-8ccc-000000000591';
update public.consents
set adult_on = null
where student_id = 'cccccccc-cccc-4ccc-8ccc-000000000291'::uuid;
set local role service_role;

select is(
  public.record_station_result(
    'cccccccc-cccc-4ccc-8ccc-000000000591'::uuid,
    'cccccccc-cccc-4ccc-8ccc-000000000399'::uuid,
    'cccccccc-cccc-4ccc-8ccc-000000000499'::uuid,
    'cccccccc-cccc-4ccc-8ccc-000000000291'::uuid,
    'cpr', 2::smallint, 'pass', '2027-03-20T08:00:00Z'::timestamptz,
    '{"metrics":{"handsOffCount":0,"depth":"chưa đo"}}'::jsonb, true
  ),
  jsonb_build_object(
    'id', 'cccccccc-cccc-4ccc-8ccc-000000000591'::uuid,
    'duplicate', true,
    'include_in_research', true
  ),
  'record-station-result: gửi trùng cùng buổi + học viên trả duplicate = true kèm cờ đã lưu trong DB'
);

select throws_ok(
  $$select public.record_station_result(
      'cccccccc-cccc-4ccc-8ccc-000000000591'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000399'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000499'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000292'::uuid,
      'cpr', 2::smallint, 'pass', '2027-03-20T08:00:00Z'::timestamptz,
      '{}'::jsonb
    )$$,
  '23505',
  'result_id_conflict',
  'record-station-result: gửi trùng UUID nhưng khác học viên ném 23505 result_id_conflict'
);

select throws_like(
  $$select public.record_station_result(
      'cccccccc-cccc-4ccc-8ccc-000000000592'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000399'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000499'::uuid,
      'dddddddd-dddd-4ddd-8ddd-000000000241'::uuid,
      'cpr', 2::smallint, 'pass', '2027-03-20T08:00:00Z'::timestamptz,
      '{}'::jsonb
    )$$,
  '%student_not_found%',
  'record-station-result: học viên thuộc lớp khác ném student_not_found'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-000000000011","role":"authenticated"}',
  true
);
set local role authenticated;
select public.end_class_session('cccccccc-cccc-4ccc-8ccc-000000000399'::uuid);

reset role;
set local role service_role;

select throws_like(
  $$select public.record_station_result(
      'cccccccc-cccc-4ccc-8ccc-000000000593'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000399'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000499'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000291'::uuid,
      'cpr', 2::smallint, 'pass', '2027-03-20T08:01:00Z'::timestamptz,
      '{}'::jsonb
    )$$,
  '%station_closed%',
  'record-station-result: từ chối ghi với station_closed sau khi end_class_session đã đóng buổi'
);

select is(
  (select count(*)::int from public.turn_results where class_session_id = 'cccccccc-cccc-4ccc-8ccc-000000000399'::uuid),
  1,
  'record-station-result: không có dòng turn_results mới nào được tạo sau khi buổi đóng'
);

reset role;

-- ============================================================================
-- 10. submit-consent-va-dong-bo-d2b: RPC D8 kiểm tra chủ lớp, người lớn vs dưới 18 & không bật cờ lượt cũ
-- ============================================================================
select is(
  has_function_privilege('anon', 'public.submit_consent(uuid, uuid, date)', 'EXECUTE'),
  false,
  'submit-consent: anon không có quyền EXECUTE'
);

select is(
  (
    select count(*)::int
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    cross join lateral pg_catalog.aclexplode(
      coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))
    ) a
    where n.nspname = 'public'
      and p.proname = 'submit_consent'
      and a.grantee = 0::oid
      and a.privilege_type = 'EXECUTE'
  ),
  0,
  'submit-consent: PUBLIC không có quyền EXECUTE'
);

select is(
  has_function_privilege('authenticated', 'public.submit_consent(uuid, uuid, date)', 'EXECUTE'),
  true,
  'submit-consent: authenticated có quyền EXECUTE'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-dddd-4ddd-8ddd-000000000012","role":"authenticated"}',
  true
);
set local role authenticated;

select throws_like(
  $$select public.submit_consent(
      'cccccccc-cccc-4ccc-8ccc-000000000199'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000292'::uuid,
      '2027-03-21'::date
    )$$,
  '%not_owner%',
  'submit-consent: giảng viên B gọi trên lớp của giảng viên A bị từ chối not_owner'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-000000000011","role":"authenticated"}',
  true
);
set local role authenticated;

select throws_like(
  $$select public.submit_consent(
      'cccccccc-cccc-4ccc-8ccc-000000000102'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000292'::uuid,
      '2027-03-21'::date
    )$$,
  '%not_owner%',
  'submit-consent: truyền lệch class_id so với lớp thật của học viên bị từ chối not_owner'
);

select throws_ok(
  $$select public.submit_consent(
      'cccccccc-cccc-4ccc-8ccc-000000000199'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000292'::uuid,
      null::date
    )$$,
  '22023',
  'invalid_consent_date',
  'submit-consent: ngày nộp phiếu NULL ném 22023 invalid_consent_date'
);

reset role;

do $$
begin
  insert into public.class_sessions (id, class_id, kind, scheduled_on, status, started_at) values (
    'cccccccc-cccc-4ccc-8ccc-000000000398'::uuid,
    'cccccccc-cccc-4ccc-8ccc-000000000199'::uuid,
    'tap',
    '2027-03-21',
    'dang-dien-ra',
    now()
  );
  insert into public.stations (id, class_session_id, number, token_hash, last_seen_at) values (
    'cccccccc-cccc-4ccc-8ccc-000000000498'::uuid,
    'cccccccc-cccc-4ccc-8ccc-000000000398'::uuid,
    1,
    'hash-d2b-st-01',
    now()
  );
end $$;

set local role service_role;

select is(
  (
    public.record_station_result(
      'cccccccc-cccc-4ccc-8ccc-000000000594'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000398'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000498'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000292'::uuid,
      'cpr', 2::smallint, 'pass', '2027-03-21T08:00:00Z'::timestamptz,
      '{}'::jsonb
    )->>'include_in_research'
  )::boolean,
  false,
  'submit-consent: lượt ghi trước khi nộp phiếu có include_in_research = false'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-000000000011","role":"authenticated"}',
  true
);
set local role authenticated;
select public.submit_consent(
  'cccccccc-cccc-4ccc-8ccc-000000000199'::uuid,
  'cccccccc-cccc-4ccc-8ccc-000000000292'::uuid,
  '2027-03-21'::date
);

select is(
  (
    select jsonb_build_object(
      'adult_on', c.adult_on,
      'school_on', c.school_on,
      'parent_on', c.parent_on,
      'withdrawn_at', c.withdrawn_at,
      'old_turn_research', tr.include_in_research
    )
    from public.consents c
    join public.turn_results tr on tr.id = 'cccccccc-cccc-4ccc-8ccc-000000000594'::uuid
    where c.student_id = 'cccccccc-cccc-4ccc-8ccc-000000000292'::uuid
  ),
  jsonb_build_object(
    'adult_on', '2027-03-21'::date,
    'school_on', null,
    'parent_on', null,
    'withdrawn_at', null,
    'old_turn_research', false
  ),
  'submit-consent: lớp người lớn ghi adult_on, xóa withdrawn_at và không bật ngược cờ lượt lịch sử'
);

reset role;
set local role service_role;

select is(
  (
    public.record_station_result(
      'cccccccc-cccc-4ccc-8ccc-000000000595'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000398'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000498'::uuid,
      'cccccccc-cccc-4ccc-8ccc-000000000292'::uuid,
      'cpr', 2::smallint, 'pass', '2027-03-21T08:05:00Z'::timestamptz,
      '{}'::jsonb, true
    )->>'include_in_research'
  )::boolean,
  false,
  'submit-consent: nộp phiếu không biến marker thiết bị thành bằng chứng nghiên cứu'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-000000000011","role":"authenticated"}',
  true
);
set local role authenticated;
select public.withdraw_consent('cccccccc-cccc-4ccc-8ccc-000000000292'::uuid);

reset role;
set local role service_role;

select is(
  jsonb_build_object(
    'new_turn_after_withdraw',
    (
      public.record_station_result(
        'cccccccc-cccc-4ccc-8ccc-000000000596'::uuid,
        'cccccccc-cccc-4ccc-8ccc-000000000398'::uuid,
        'cccccccc-cccc-4ccc-8ccc-000000000498'::uuid,
        'cccccccc-cccc-4ccc-8ccc-000000000292'::uuid,
        'cpr', 2::smallint, 'pass', '2027-03-21T08:10:00Z'::timestamptz,
        '{}'::jsonb, true
      )->>'include_in_research'
    )::boolean,
    'retained_595',
    exists (select 1 from public.turn_results where id = 'cccccccc-cccc-4ccc-8ccc-000000000595'::uuid and not include_in_research),
    'kept_594',
    exists (select 1 from public.turn_results where id = 'cccccccc-cccc-4ccc-8ccc-000000000594'::uuid)
  ),
  jsonb_build_object(
    'new_turn_after_withdraw', false,
    'retained_595', true,
    'kept_594', true
  ),
  'submit-consent & withdraw_consent: rút đồng ý giữ các lượt 594–596 và loại tất cả khỏi nghiên cứu'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-000000000011","role":"authenticated"}',
  true
);
set local role authenticated;
select public.submit_consent(
  'cccccccc-cccc-4ccc-8ccc-000000000102'::uuid,
  'cccccccc-cccc-4ccc-8ccc-000000000213'::uuid,
  '2027-03-22'::date
);

select is(
  (
    select jsonb_build_object(
      'adult_on', c.adult_on,
      'school_on', c.school_on,
      'parent_on', c.parent_on,
      'withdrawn_at', c.withdrawn_at,
      'has_consent', public.has_research_consent('cccccccc-cccc-4ccc-8ccc-000000000213'::uuid)
    )
    from public.consents c
    where c.student_id = 'cccccccc-cccc-4ccc-8ccc-000000000213'::uuid
  ),
  jsonb_build_object(
    'adult_on', null,
    'school_on', '2027-03-22'::date,
    'parent_on', '2027-03-22'::date,
    'withdrawn_at', null,
    'has_consent', true
  ),
  'submit-consent: lớp dưới 18 tuổi ghi đủ school_on và parent_on, adult_on = NULL'
);

reset role;

select * from finish();

rollback;
