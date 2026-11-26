-- Dữ liệu mẫu phát triển cục bộ (aidright-dev)
-- Không ghi cứng mật khẩu, không lưu mã QR hay mã trạm.
-- Để đặt mật khẩu đăng nhập từ biến môi trường SEED_PASSWORD khi nạp thủ công:
--   SET app.seed_password = '<mật khẩu>'; rồi chạy file này.
-- Khi không đặt app.seed_password (ví dụ trong `supabase db reset`), mật khẩu được sinh ngẫu nhiên an toàn.

do $$
declare
  v_configured_password text := nullif(current_setting('app.seed_password', true), '');
  v_seed_password text := coalesce(
    v_configured_password,
    encode(extensions.gen_random_bytes(24), 'base64')
  );
  v_password_hash text := extensions.crypt(v_seed_password, extensions.gen_salt('bf'));

  -- 2 đơn vị thí điểm
  v_org_1 uuid := '10000000-0000-4000-8000-000000000001';
  v_org_2 uuid := '10000000-0000-4000-8000-000000000002';

  -- 2 giảng viên
  v_gv_1 uuid := '20000000-0000-4000-8000-000000000001';
  v_gv_2 uuid := '20000000-0000-4000-8000-000000000002';
  v_id_1 uuid := '21000000-0000-4000-8000-000000000001';
  v_id_2 uuid := '21000000-0000-4000-8000-000000000002';

  -- Lớp học mẫu
  v_cls_ctd07 uuid := '30000000-0000-4000-8000-000000000001'; -- Thí điểm can thiệp người lớn (giống fixture ctd-07)
  v_cls_ptit  uuid := '30000000-0000-4000-8000-000000000002'; -- Lớp thường người lớn (CLB-PTIT)
  v_cls_u18   uuid := '30000000-0000-4000-8000-000000000003'; -- Lớp thí điểm dưới 18 tuổi (THPT-A2)
  v_cls_gv2   uuid := '30000000-0000-4000-8000-000000000004'; -- Lớp đối chứng dưới 18 tuổi của gv2 (THPT-B1)

  -- Học viên lớp CTĐ-07
  v_an    uuid := '40000000-0000-4000-8000-000000000001';
  v_binh  uuid := '40000000-0000-4000-8000-000000000002';
  v_chi   uuid := '40000000-0000-4000-8000-000000000003';
  v_giang uuid := '40000000-0000-4000-8000-000000000004';
  v_dung  uuid := '40000000-0000-4000-8000-000000000005';
  v_khanh uuid := '40000000-0000-4000-8000-000000000006';
  v_nga   uuid := '40000000-0000-4000-8000-000000000007';
  v_minh  uuid := '40000000-0000-4000-8000-000000000008'; -- tên tạm

  -- Học viên lớp CLB-PTIT (thường, người lớn)
  v_ha   uuid := '40000000-0000-4000-8000-000000000011';
  v_lan  uuid := '40000000-0000-4000-8000-000000000012';
  v_tuan uuid := '40000000-0000-4000-8000-000000000013';

  -- Học viên lớp THPT-A2 (thí điểm dưới 18, chỉ có mã HS-xx, display_name NULL)
  v_hs01 uuid := '40000000-0000-4000-8000-000000000021';
  v_hs02 uuid := '40000000-0000-4000-8000-000000000022';
  v_hs03 uuid := '40000000-0000-4000-8000-000000000023';
  v_hs04 uuid := '40000000-0000-4000-8000-000000000024';

  -- Học viên lớp THPT-B1 (của gv2, dưới 18)
  v_b1_hs01 uuid := '40000000-0000-4000-8000-000000000031';
  v_b1_hs02 uuid := '40000000-0000-4000-8000-000000000032';

  -- Buổi học
  v_ctd07_s1 uuid := '50000000-0000-4000-8000-000000000001';
  v_ctd07_s2 uuid := '50000000-0000-4000-8000-000000000002';
  v_ctd07_s3 uuid := '50000000-0000-4000-8000-000000000003';
  v_ctd07_s4 uuid := '50000000-0000-4000-8000-000000000004';
  v_ctd07_s5 uuid := '50000000-0000-4000-8000-000000000005';
  v_ptit_s1  uuid := '50000000-0000-4000-8000-000000000011';
  v_u18_s1   uuid := '50000000-0000-4000-8000-000000000021';
  v_u18_s2   uuid := '50000000-0000-4000-8000-000000000022';
  v_u18_s3   uuid := '50000000-0000-4000-8000-000000000023';
  v_u18_s4   uuid := '50000000-0000-4000-8000-000000000024';
  v_b1_s1    uuid := '50000000-0000-4000-8000-000000000031';
  v_b1_s2    uuid := '50000000-0000-4000-8000-000000000032';
  v_b1_s3    uuid := '50000000-0000-4000-8000-000000000033';
begin
  -- 1. Đơn vị thí điểm
  insert into public.orgs (id, name) values
    (v_org_1, 'Công ty May Sông Hồng'),
    (v_org_2, 'Trường THPT Nguyễn Trãi')
  on conflict (id) do nothing;

  -- 2. Tài khoản giảng viên (auth.users + auth.identities + public.instructors)
  insert into auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    email_change_token_current,
    email_change_confirm_status,
    phone_change,
    phone_change_token,
    reauthentication_token,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    is_sso_user,
    is_anonymous,
    created_at,
    updated_at
  )
  values
    (
      '00000000-0000-0000-0000-000000000000',
      v_gv_1,
      'authenticated',
      'authenticated',
      'gv1@aidright.test',
      v_password_hash,
      now(),
      '',
      '',
      '',
      '',
      '',
      0,
      '',
      '',
      '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Nguyễn Minh Anh"}'::jsonb,
      false,
      false,
      false,
      now(),
      now()
    ),
    (
      '00000000-0000-0000-0000-000000000000',
      v_gv_2,
      'authenticated',
      'authenticated',
      'gv2@aidright.test',
      v_password_hash,
      now(),
      '',
      '',
      '',
      '',
      '',
      0,
      '',
      '',
      '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Trần Thu Hà"}'::jsonb,
      false,
      false,
      false,
      now(),
      now()
    )
  on conflict (id) do update
    set encrypted_password = case
          when v_configured_password is not null then excluded.encrypted_password
          else auth.users.encrypted_password
        end,
        updated_at = now();

  insert into auth.identities (
    id,
    user_id,
    provider_id,
    provider,
    identity_data,
    last_sign_in_at,
    created_at,
    updated_at
  )
  values
    (
      v_id_1,
      v_gv_1,
      v_gv_1::text,
      'email',
      jsonb_build_object(
        'sub', v_gv_1::text,
        'email', 'gv1@aidright.test',
        'email_verified', true,
        'phone_verified', false
      ),
      now(),
      now(),
      now()
    ),
    (
      v_id_2,
      v_gv_2,
      v_gv_2::text,
      'email',
      jsonb_build_object(
        'sub', v_gv_2::text,
        'email', 'gv2@aidright.test',
        'email_verified', true,
        'phone_verified', false
      ),
      now(),
      now(),
      now()
    )
  on conflict (id) do nothing;

  insert into public.instructors (id, org_id, display_name) values
    (v_gv_1, v_org_1, 'Nguyễn Minh Anh'),
    (v_gv_2, v_org_2, 'Trần Thu Hà')
  on conflict (id) do nothing;

  -- 3. Lớp học mẫu
  insert into public.classes (
    id, instructor_id, name, kind, under18, status,
    assigned_module, assigned_level, assigned_prop, station_count
  ) values
    (v_cls_ctd07, v_gv_1, 'CTĐ-07', 'thi-diem-can-thiep', false, 'open', 'cpr', 2, 'Búp bê tập CPR', 6),
    (v_cls_ptit,  v_gv_1, 'CLB-PTIT', 'thuong', false, 'open', 'cpr', 2, 'Búp bê tập CPR', 4),
    (v_cls_u18,   v_gv_1, 'THPT-A2', 'thi-diem-can-thiep', true, 'open', 'cpr', 2, 'Búp bê tập CPR', 4),
    (v_cls_gv2,   v_gv_2, 'THPT-B1', 'thi-diem-doi-chung', true, 'open', 'cpr', 2, 'Búp bê tập CPR', 2)
  on conflict (id) do nothing;

  -- 4. Học viên
  insert into public.students (id, class_id, code, display_name, is_temp) values
    -- CTĐ-07 (người lớn)
    (v_an,    v_cls_ctd07, 'HV-01', 'Nguyễn An', false),
    (v_binh,  v_cls_ctd07, 'HV-02', 'Trần Bình', false),
    (v_chi,   v_cls_ctd07, 'HV-03', 'Lê Chi', false),
    (v_giang, v_cls_ctd07, 'HV-04', 'Hoàng Giang', false),
    (v_dung,  v_cls_ctd07, 'HV-05', 'Phạm Dung', false),
    (v_khanh, v_cls_ctd07, 'HV-06', 'Đỗ Khánh', false),
    (v_nga,   v_cls_ctd07, 'HV-07', 'Đinh Nga', false),
    (v_minh,  v_cls_ctd07, 'TMP-01', 'Ngô Minh', true),
    -- CLB-PTIT (thường, người lớn)
    (v_ha,   v_cls_ptit, 'SV-01', 'Vũ Hà', false),
    (v_lan,  v_cls_ptit, 'SV-02', 'Bùi Lan', false),
    (v_tuan, v_cls_ptit, 'SV-03', 'Nguyễn Tuấn', false),
    -- THPT-A2 (thí điểm dưới 18: chỉ lưu mã số, display_name luôn NULL)
    (v_hs01, v_cls_u18, 'HS-01', null, false),
    (v_hs02, v_cls_u18, 'HS-02', null, false),
    (v_hs03, v_cls_u18, 'HS-03', null, false),
    (v_hs04, v_cls_u18, 'HS-04', null, false),
    -- THPT-B1 (của gv2, đối chứng dưới 18: display_name luôn NULL)
    (v_b1_hs01, v_cls_gv2, 'HS-01', null, false),
    (v_b1_hs02, v_cls_gv2, 'HS-02', null, false)
  on conflict (id) do nothing;

  -- 5. Phiếu đồng ý nghiên cứu
  insert into public.consents (student_id, adult_on, school_on, parent_on, withdrawn_at) values
    -- CTĐ-07 (người lớn)
    (v_an,   '2027-03-08', null, null, null),
    (v_binh, '2027-03-08', null, null, null),
    (v_dung, '2027-03-08', null, null, null),
    -- THPT-A2 (dưới 18: HS-01 và HS-04 đủ cả 2 phiếu; HS-02 và HS-03 mới có phiếu nhà trường)
    (v_hs01, null, '2027-03-08', '2027-03-09', null),
    (v_hs02, null, '2027-03-08', null, null),
    (v_hs03, null, '2027-03-08', null, null),
    (v_hs04, null, '2027-03-08', '2027-03-09', null),
    -- THPT-B1 (của gv2)
    (v_b1_hs01, null, '2027-03-08', '2027-03-09', null)
  on conflict (student_id) do nothing;

  -- 6. Buổi học
  insert into public.class_sessions (
    id, class_id, kind, scheduled_on, status, started_at, ended_at
  ) values
    -- CTĐ-07
    (v_ctd07_s1, v_cls_ctd07, 'kiem-tra-truoc',      '2027-03-10', 'da-xong',      '2027-03-10T02:00:00Z', '2027-03-10T02:45:00Z'),
    (v_ctd07_s2, v_cls_ctd07, 'tap',                 '2027-03-10', 'chua-bat-dau', null, null),
    (v_ctd07_s3, v_cls_ctd07, 'tap',                 '2027-03-17', 'chua-bat-dau', null, null),
    (v_ctd07_s4, v_cls_ctd07, 'kiem-tra-sau',        '2027-03-17', 'chua-bat-dau', null, null),
    (v_ctd07_s5, v_cls_ctd07, 'kiem-tra-sau-2-tuan', '2027-03-31', 'chua-bat-dau', null, null),
    -- CLB-PTIT
    (v_ptit_s1, v_cls_ptit, 'tap', '2027-03-15', 'chua-bat-dau', null, null),
    -- THPT-A2
    (v_u18_s1, v_cls_u18, 'kiem-tra-truoc',      '2027-03-12', 'da-xong',      '2027-03-12T01:30:00Z', '2027-03-12T02:15:00Z'),
    (v_u18_s2, v_cls_u18, 'tap',                 '2027-03-12', 'chua-bat-dau', null, null),
    (v_u18_s3, v_cls_u18, 'kiem-tra-sau',        '2027-03-19', 'chua-bat-dau', null, null),
    (v_u18_s4, v_cls_u18, 'kiem-tra-sau-2-tuan', '2027-04-02', 'chua-bat-dau', null, null),
    -- THPT-B1 (đối chứng: chỉ có 3 buổi kiểm tra)
    (v_b1_s1, v_cls_gv2, 'kiem-tra-truoc',      '2027-03-12', 'chua-bat-dau', null, null),
    (v_b1_s2, v_cls_gv2, 'kiem-tra-sau',        '2027-03-19', 'chua-bat-dau', null, null),
    (v_b1_s3, v_cls_gv2, 'kiem-tra-sau-2-tuan', '2027-04-02', 'chua-bat-dau', null, null)
  on conflict (id) do nothing;

  -- 7. Kết quả lượt kiểm tra trước (đã xong) cho CTĐ-07 và THPT-A2
  insert into public.turn_results (
    id, class_session_id, station_id, student_id,
    is_test, include_in_research, module, level, outcome, recorded_at, payload
  ) values
    (
      '60000000-0000-4000-8000-000000000001',
      v_ctd07_s1, null, v_an,
      true, true, 'cpr', 2, 'fail', '2027-03-10T02:12:00Z',
      jsonb_build_object(
        'variant', 'duoi-nuoc',
        'prop', 'bup-be',
        'durationSec', 125,
        'score', null,
        'metrics', jsonb_build_object(
          'meanRateBpm', 98,
          'inTargetPct', 64,
          'longestPauseSec', 14,
          'handsOffCount', 4,
          'depth', 'chưa đo'
        ),
        'dangerErrors', jsonb_build_array(
          jsonb_build_object('code', 'doll_lifted', 'label', 'Dốc ngược nạn nhân', 'atSec', 18, 'resolvedAfterSec', 5),
          jsonb_build_object('code', 'long_pause', 'label', 'Dừng ép 14 giây', 'atSec', 72, 'resolvedAfterSec', 14)
        )
      )
    ),
    (
      '60000000-0000-4000-8000-000000000002',
      v_ctd07_s1, null, v_binh,
      true, true, 'cpr', 2, 'fail', '2027-03-10T02:15:00Z',
      jsonb_build_object(
        'variant', 'duoi-nuoc',
        'prop', 'bup-be',
        'durationSec', 120,
        'score', null,
        'metrics', jsonb_build_object(
          'meanRateBpm', 108,
          'inTargetPct', 82,
          'longestPauseSec', 12,
          'handsOffCount', 1,
          'depth', 'chưa đo'
        ),
        'dangerErrors', jsonb_build_array(
          jsonb_build_object('code', 'long_pause', 'label', 'Dừng ép 12 giây', 'atSec', 65, 'resolvedAfterSec', 12)
        )
      )
    ),
    (
      '60000000-0000-4000-8000-000000000003',
      v_ctd07_s1, null, v_chi,
      true, false, 'cpr', 2, 'fail', '2027-03-10T02:20:00Z',
      jsonb_build_object(
        'variant', 'duoi-nuoc',
        'prop', 'bup-be',
        'durationSec', 118,
        'score', null,
        'metrics', jsonb_build_object(
          'meanRateBpm', 92,
          'inTargetPct', 55,
          'longestPauseSec', 6,
          'handsOffCount', 2,
          'depth', 'chưa đo'
        ),
        'dangerErrors', jsonb_build_array()
      )
    ),
    (
      '60000000-0000-4000-8000-000000000004',
      v_u18_s1, null, v_hs01,
      true, true, 'cpr', 2, 'pass', '2027-03-12T01:40:00Z',
      jsonb_build_object(
        'variant', 'duoi-nuoc',
        'prop', 'bup-be',
        'durationSec', 122,
        'score', null,
        'metrics', jsonb_build_object(
          'meanRateBpm', 112,
          'inTargetPct', 91,
          'longestPauseSec', 4,
          'handsOffCount', 0,
          'depth', 'chưa đo'
        ),
        'dangerErrors', jsonb_build_array()
      )
    ),
    (
      '60000000-0000-4000-8000-000000000005',
      v_u18_s1, null, v_hs02,
      true, false, 'cpr', 2, 'fail', '2027-03-12T01:46:00Z',
      jsonb_build_object(
        'variant', 'duoi-nuoc',
        'prop', 'bup-be',
        'durationSec', 115,
        'score', null,
        'metrics', jsonb_build_object(
          'meanRateBpm', 105,
          'inTargetPct', 78,
          'longestPauseSec', 5,
          'handsOffCount', 2,
          'depth', 'chưa đo'
        ),
        'dangerErrors', jsonb_build_array()
      )
    )
  on conflict (id) do nothing;
end $$;
