# AIdRight · Bằng chứng nghiệm thu backend

## Candidate Final Backend Closure

Migration `02000` và `02050`, replay 30/30, pgTAP 427/427, PostgreSQL transaction 41/41, App/Edge 125/125, Instructor 42/42, Vision 14/14. Auth/PostgREST và Chromium kiểm D6 với hai quyết định, mất ACK và reload. R08 có ca merge/promote thật với lock, R12 có CSV 1.251 dòng và MVCC trên snapshot local. [Báo cáo Final Backend Closure](../../../FINAL_BACKEND_CLOSURE_REPORT.md)

## Candidate Post-Audit đã kiểm chứng local

Evidence dưới đây mô tả candidate Post-Audit lịch sử: baseline Git `e2c3a8d` trên `backend/final-polish-20261129`, snapshot 40 tệp, local ledger/replay riêng 28 migration đến `01900`. Đây không phải evidence cho F03 Teacher-approved Late Recovery hiện đang WIP với migration dự kiến `02000`; implementation/regression mới chưa được xác nhận tại tài liệu này. [Báo cáo, manifest và log lịch sử](../../../POST_AUDIT_REMEDIATION_REPORT.md) ghi các ca loại trừ, review và giới hạn của candidate đó.

| Phạm vi | Bằng chứng mới trên candidate |
|---|---|
| R01/R02 | pgTAP quyền hiệu lực/RLS, Edge HTTP schema/size và Auth/PostgREST local. Không suy ra egress toàn thiết bị hoặc quyền hosted. |
| R03/R04 | Tranh khóa Đ2A/Đ2B, Edge ghi/ACK/đóng buổi, rollback test consent và flag research. |
| R05/R06 | pgTAP tạo lớp, tranh khóa đồng thời và test Web retry qua reload. |
| R07/R08 | pgTAP invariant mới, ZBar decode và token đúng buổi, live Edge QR hết hạn/đã đóng/vượt số trạm, PATCH và promote qua Auth/PostgREST, tranh khóa promote/merge. |
| R09/R10 | Chromium D6 với IndexedDB và localStorage, test ACK/queue/PWA và F03 pgTAP. Thiết bị thật, lỗi hệ điều hành và cross-device chờ. |
| R11/R12 | Roster tổng hợp 1.251 dòng, snapshot CSV 1.251 dòng duy nhất qua Auth/PostgREST và research MVCC trong giao dịch thử nghiệm. Cổng research vẫn tắt. |
| R13 | Staging, điện thoại thật, Pilot và Production chưa nghiệm thu. |

**Lịch sử.** Phần dưới giữ baseline `handoff/20261127 @ 19797a0` và Final Backend Polish. Neon báo 24 migration, 343 pgTAP, 26 transaction, App 105/106 (CRLF/LF), Instructor 33/34 (ZBar skip), Vision 14, Browser 7, CSV 1.251 unique/MVCC. Dùng số liệu này để đối chiếu lịch sử. Tất cả ca mới dùng fixture tổng hợp.

## Cách đọc và tái lập

- **Evidence trực tiếp** gồm assertion đã chạy SQL thật hoặc kiểm thử HTTP local với runtime thật. **Mock** kiểm tra application logic ở kịch bản kiểm soát được. **Static** kiểm tra dấu hiệu nhìn thấy trong code. **INSUFFICIENT EVIDENCE** nêu phần chưa có phép đo hoặc test phù hợp.
- Các log và trích dẫn phía baseline thuộc đợt kiểm chứng kỹ thuật ngày 27/11; chúng không chứng minh migrations `01100`–`01400`. Final Polish evidence được phân biệt bằng nhãn “Bổ sung Final Backend Polish” và đối chiếu với [checkpoint 28/11](../2026-11-28-final-backend-polish-checkpoint.md) cùng source lịch sử. Kết quả local của checkpoint không đồng nghĩa với thao tác manual của Owner hoặc xác minh Staging/thiết bị thật. Các lệnh dưới đây là lệnh tái lập baseline, không phải lệnh đã chạy trên snapshot audit hiện tại. `$LOCAL_DB_DSN` chỉ trỏ DB test ở loopback. `SERVICE_ROLE_KEY` của local cấp riêng cho Node backend test, giữ ngoài hồ sơ và trình duyệt.

```bash
npx --offline supabase@3.4.0 test db
python3 supabase/tests/station_transaction_checks.py --dsn "$LOCAL_DB_DSN" --all
python3 supabase/tests/class_creation_transaction_checks.py --dsn "$LOCAL_DB_DSN"
python3 supabase/tests/station_identity_transaction_checks.py --dsn "$LOCAL_DB_DSN"
SUPABASE_LOCAL_URL=http://127.0.0.1:56321 npm --prefix web run test:app
npm --prefix web run test:instructor
npm --prefix web test
```

**Điều kiện baseline ngày 27/11.** pgTAP trên Docker PostgreSQL 17.12, DB 56322. Edge và PostgREST 56321 trên cùng stack nâng đến `01050`. Đây là bằng chứng lịch sử; checkpoint Final Polish ghi stack local và replay riêng đã lên `01400`. Đợt phát lại baseline dùng `template0` rồi tạo lược đồ Auth, extensions và default ACL, seed tổng hợp. Replay và live integration là hai môi trường kiểm.

`final-pgtap.log:1–12`

```text
Target: local stack (127.0.0.1:56322)
/workspace/scratch/aidright-autonomous-db.5lZMjG/supabase/tests/01_lop-hoc.test.sql ...................... ok
/workspace/scratch/aidright-autonomous-db.5lZMjG/supabase/tests/02_rpc-giang-vien.test.sql ............... ok
/workspace/scratch/aidright-autonomous-db.5lZMjG/supabase/tests/03_tao-lop-nguyen-tu.test.sql ............ ok
/workspace/scratch/aidright-autonomous-db.5lZMjG/supabase/tests/04_quyen-bao-tri.test.sql ................ ok
/workspace/scratch/aidright-autonomous-db.5lZMjG/supabase/tests/05_tao-lop-chong-trung.test.sql .......... ok
/workspace/scratch/aidright-autonomous-db.5lZMjG/supabase/tests/06_roster-tram.test.sql .................. ok
/workspace/scratch/aidright-autonomous-db.5lZMjG/supabase/tests/06_toan-ven-tram-hoc-vien.test.sql ....... ok
/workspace/scratch/aidright-autonomous-db.5lZMjG/supabase/tests/07_khoa-cot-dinh-danh-hoc-vien.test.sql .. ok
All tests successful.
Files=8, Tests=216,  0 wallclock secs ( 0.04 usr  0.01 sys +  0.04 cusr  0.05 csys =  0.14 CPU)
Result: PASS
```

Ký hiệu log ngắn trong các mục dưới đây chỉ đúng bản lưu trong gói hoặc trích ngay trong phần này. File theo dõi nguồn lịch sử gồm các checkpoint Đ1, Đ2A, Đ2B-mini, Đ2B trong `docs/reports/codex-cloud/`, `BACKEND_D3_D4_CHECKPOINT.md`, checkpoint P0 runtime và checkpoint autonomous. Các checkpoint dùng để xác định thời điểm kiểm chứng. Source và log ở snapshot dùng để kết luận.

## R01

**RLS, ACL và quyền giảng viên.** A đọc lớp do A phụ trách, B đọc lớp của B và thấy 0 lớp/học viên của A. `anon` thấy 0 dòng trên 8 bảng và bị từ chối gọi RPC giảng viên. Quyền trên cột trạng thái buổi và helper consent được kiểm ở role thực dụng.

`supabase/migrations/20261126000110_rls.sql:57–63`

```sql
-- 3. classes: giảng viên đọc/ghi các lớp có instructor_id = auth.uid()
create policy classes_all_own
  on public.classes
  for all
  to authenticated
  using (instructor_id = auth.uid())
  with check (instructor_id = auth.uid());
```
`supabase/migrations/20261126000300_gioi-han-quyen-ghi.sql:19–23`

```sql
revoke insert, update, delete on public.class_sessions
from public, anon, authenticated;

grant insert (class_id, kind, scheduled_on) on public.class_sessions
to authenticated;
```
`supabase/migrations/20261126000550_gioi-han-quyen-doc-dong-y.sql:1–2`

```sql
-- Supabase grants EXECUTE directly to anon in addition to the PostgreSQL PUBLIC default.
revoke execute on function public.has_research_consent(uuid) from public, anon;
```
`supabase/tests/01_lop-hoc.test.sql:253–265`

```sql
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
```
`supabase/tests/01_lop-hoc.test.sql:297–301`

```sql
select is(
  (select count(*)::int from public.classes where id = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000103'),
  1,
  'rls-chinh-chu: giảng viên B đọc được lớp của chính mình'
);
```
`supabase/tests/02_rpc-giang-vien.test.sql:788–804`

```sql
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
```

**Input và kết quả.** Hai giảng viên và lớp giả lập, test đặt role `authenticated` cùng claim ID của B. Tiếp theo đặt role `anon`. Kỳ vọng A ẩn với B, lớp của B còn đọc được, RPC bị từ chối `42501`, helper `false`. Thực tế `01` đạt 53/53 và `02` đạt 87/87 trong `final-pgtap.log`. Dòng `01:359–366` kiểm cả tám bảng, `02:722–770` kiểm các RPC dùng ID lớp của người khác. Hai role và assertion dương giảm khả năng hiểu nhầm rằng cả hai đều bị khóa.

**Review và falsifier.** Sol High kiểm effective ACL và Terra rà diff P0. Một dòng A xuất hiện trong phiên B, hoặc role trình duyệt gọi thành công RPC đã thu hồi, là kết quả bác bỏ. RLS và quyền này có phạm vi role. `service_role` và owner trong ngữ cảnh đặc quyền vẫn cần kiểm soát riêng. **INSUFFICIENT EVIDENCE** cho vai trò tùy chỉnh, JWT/secret và cấu hình hosted ở Staging. Review lại ở R13.

## R02

**Giới hạn quyền mức bảng, payload và ranh giới media.** Role trình duyệt thiếu quyền bảo trì đã định nghĩa. Request quá 64 KiB bị chặn, Edge kiểm hợp đồng JSON và DB kiểm ràng buộc payload trước khi ghi.

`supabase/migrations/20261126000700_gioi-han-quyen-bao-tri.sql:2–11`

```sql
revoke maintain on table
  public.orgs,
  public.instructors,
  public.classes,
  public.students,
  public.class_sessions,
  public.stations,
  public.turn_results,
  public.consents
from public, anon, authenticated;
```
`supabase/tests/04_quyen-bao-tri.test.sql:10–18`

```sql
select is(
  (select count(*) from _business_tables where has_table_privilege('anon', table_id, 'MAINTAIN')),
  0::bigint, 'anon không có quyền MAINTAIN trên tám bảng nghiệp vụ'
);

select is(
  (select count(*) from _business_tables where has_table_privilege('authenticated', table_id, 'MAINTAIN')),
  0::bigint, 'authenticated không có quyền MAINTAIN trên tám bảng nghiệp vụ'
);
```
`supabase/functions/station/handlers.ts:589–608`

```ts
  const bodyRead = await readBodyBytesWithLimit(req, MAX_RESULT_BYTES);
  if (!bodyRead.ok) {
    if (bodyRead.tooLarge) {
      return jsonResponse({ error: "payload_too_large" }, 413);
    }
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  let parsedRaw: unknown;
  try {
    const rawText = textDecoder.decode(bodyRead.bytes);
    parsedRaw = JSON.parse(rawText);
  } catch {
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  const validated = validateStationResultRequest(parsedRaw);
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, validated.status);
  }
```
`supabase/migrations/20261126000100_lop-hoc.sql:108–109`

```sql
  payload jsonb not null default '{}'::jsonb
    check (octet_length(payload::text) <= 65536)
```
`web/app/test/be-station-handlers.test.mjs:234–246`

```js
    headers: {
      Authorization: `Bearer ${STATION_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: stream,
    duplex: "half",
  });

  const res = await handleResults(req, db);
  assert.equal(res.status, 413);
  assert.deepEqual(await res.json(), { error: "payload_too_large" });
  assert.ok(pulledChunks <= 4);
});
```

**Input và kết quả.** `04` kiểm ACL catalog cho `PUBLIC`, `anon`, `authenticated` và `service_role` trên tám bảng. Trước migration, hai assertion role trình duyệt lỗi, sau migration 4/4 đạt. `01:373–401` kiểm `TRUNCATE/REFERENCES/TRIGGER`. Unit Edge đưa stream quá trần không có `Content-Length`, assertion chứng minh 413 và dừng đọc payload sớm. Source cho thấy việc này xảy ra trước RPC. Test Edge kế tiếp ở `be-station-handlers.test.mjs:248–294` kiểm khóa lạ ở nested JSON và nhãn quá dài. Reviewer Sol đối chiếu tám RLS flag và ACL còn lại, `service_role` giữ 8/8 quyền bảo trì.

**Falsifier.** 413 phải đi cùng zero lượt mới. Quyền thu hồi phải thật sự không còn qua grant riêng hoặc membership. **INSUFFICIENT EVIDENCE** cho zero media egress trên toàn trình duyệt. Kích thước và schema chỉ giới hạn request ở endpoint kết quả, nên cần kiểm tra mạng trên thiết bị mẫu với dữ liệu tổng hợp nếu đây là gate.

## R03

**Bổ sung Final Backend Polish.** Final Polish bổ sung 01350. Edge kiểm chứng cùng UUID và payload nhận 201/200, payload khác nhận 409 kể cả khi gửi đồng thời. pgTAP 09 kiểm thử replay theo provenance sau ghép, từ chối ID đích, timestamp khác và lượt mới cho nguồn đã ghép. Hai ca khóa đóng/ghi vẫn đạt.

**Ghi kết quả đúng buổi, đúng học viên và không nhân đôi.** Cùng UUID chỉ có một dòng trong ca thử lại của buổi đang mở. Nếu giảng viên kết thúc trước commit lượt, DB từ chối ghi. Nếu lượt commit trước, dòng đó được giữ và buổi mới đóng.

`supabase/migrations/20261126001000_toan-ven-tram-hoc-vien.sql:98–107`

```sql
  -- 1. Khóa dòng buổi học bằng FOR SHARE (tương thích giữa các trạm, xung đột với FOR UPDATE của end_class_session).
  select cs.class_id, cs.kind, cs.status
  into v_class_id, v_session_kind, v_session_status
  from public.class_sessions cs
  where cs.id = p_session_id
  for share;

  if not found or v_session_status <> 'dang-dien-ra' then
    raise exception 'station_closed' using errcode = 'P0001';
  end if;
```
`supabase/migrations/20261126000200_rpc-giang-vien.sql:151–159`

```sql
  perform 1
  from public.class_sessions cs
  join public.classes c on c.id = cs.class_id
  where cs.id = p_session_id
    and c.instructor_id = v_uid
  for update of cs;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
```
`supabase/migrations/20261126001000_toan-ven-tram-hoc-vien.sql:183–189`

```sql
  on conflict (id) do nothing;

  if found then
    update public.stations st
    set last_seen_at = pg_catalog.now(),
        current_student_id = null
    where st.id = p_station_id;
```
`supabase/migrations/20261126001000_toan-ven-tram-hoc-vien.sql:198–209`

```sql
  -- 6. Câu lệnh SELECT riêng sau ON CONFLICT DO NOTHING để đọc snapshot mới tại READ COMMITTED.
  select tr.class_session_id, tr.student_id, tr.include_in_research
  into v_existing_session_id, v_existing_student_id, v_existing_include
  from public.turn_results tr
  where tr.id = p_result_id;

  if not found
     or v_existing_session_id <> p_session_id
     or v_existing_student_id <> p_student_id
  then
    raise exception 'result_id_conflict' using errcode = '23505';
  end if;
```
`supabase/tests/station_transaction_checks.py:590–600`

```python
        t = threading.Thread(target=worker_record_a1, daemon=True)
        t.start()
        blockers = wait_for_blocking_pid(obs, c2.backend_pid, c1.backend_pid)
        c1.execute("commit")
        t.join(timeout=10)

        err = outcome_c2.get("err")
        assert_true(isinstance(err, PgError), f"Kỳ vọng PgError station_closed nhưng nhận: {outcome_c2}")
        assert_true("station_closed" in str(err), f"Thông điệp lỗi phải chứa station_closed: {err}")
        cnt_a1 = obs.scalar("select count(*) from public.turn_results where id = $1::uuid", [res_a1])
        assert_true(cnt_a1 == 0, f"Kỳ vọng 0 dòng turn_results khi đóng buổi trước, nhận {cnt_a1}")
```
`supabase/tests/station_transaction_checks.py:627–636`

```python
        t2 = threading.Thread(target=worker_end_a2, daemon=True)
        t2.start()
        blockers2 = wait_for_blocking_pid(obs, c2.backend_pid, c1.backend_pid)
        c1.execute("commit")
        t2.join(timeout=10)

        assert_true(outcome_end.get("ok") is True, f"end_class_session phải commit sau khi ghi xong: {outcome_end}")
        cnt_a2 = obs.scalar("select count(*) from public.turn_results where id = $1::uuid", [res_a2])
        status_a2 = obs.scalar("select status from public.class_sessions where id = $1::uuid", [SESS_D2A_2])
        assert_true(cnt_a2 == 1 and status_a2 == "da-xong", f"Trạng thái A2 sai: cnt={cnt_a2}, status={status_a2}")
```
`web/app/test/be-station-function.test.mjs:374–392`

```js
      assert.equal(diffStudent.status, 409);
      assert.equal(diffStudent.json?.error, "result_id_conflict");

      // Gửi sai sessionId -> 409 session_mismatch
      const wrongSession = await callStation(LOCAL_URL, "POST", "/results", {
        token: pilotStationToken,
        body: {
          sessionId: regularSession.id,
          studentId: adultWithConsent.id,
          result: buildValidResult(crypto.randomUUID()),
        },
      });
      assert.equal(wrongSession.status, 409);
      assert.equal(wrongSession.json?.error, "session_mismatch");

      const rows = await db.get(`turn_results?id=eq.${dupId}`);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].include_in_research, true);
      assert.equal(rows[0].is_test, true);
```

**Input và kết quả.** Hai kết nối trong test, một role giảng viên và một `service_role`, cùng buổi tổng hợp. Kết nối quan sát xác nhận PID bị chặn trước khi thả khóa. Đóng trước kỳ vọng `station_closed` và 0 dòng. Ghi trước kỳ vọng 1 dòng và trạng thái `da-xong`. Edge live dùng cùng UUID, lần đầu 201, lần sau 200. Ca gửi ID buổi sai và ca đổi học viên với UUID cũ nhận 409. Assertion DB trực tiếp xác nhận 1 dòng cho UUID đã gửi.

`final-locks.log:1–4`

```text
== Chạy kiểm thử Đ2A (Atomic Station Result Recording & Lock Contention) ==
  [PASS] Phân quyền EXECUTE record_station_result chỉ cấp cho service_role
  [PASS] Đ2A-A1: end_class_session chặn record_station_result (pg_blocking_pids=[13239]) -> station_closed, 0 dòng mới
  [PASS] Đ2A-A2: record_station_result chặn end_class_session (pg_blocking_pids=[13239]) -> 1 dòng đã lưu & buổi chuyển da-xong
```

**Review và giới hạn tại baseline 27/11.** Reviewer xác nhận thứ tự khóa của đường đóng và ghi. Khi đó cùng UUID, buổi và học viên với payload khác vẫn có thể được coi là duplicate; xem phần bổ sung Final Polish ở đầu mục này về migration `01350`, đã thêm so sánh nội dung. Retry sau đóng, ghép legacy không có provenance và vòng đời khóa sau xóa lớp vẫn nằm ngoài các bảo đảm được ghi. Đây cũng là giới hạn liên quan của R09.

## R04

**Final Acceptance Audit.** 01600 giữ marker client để tương thích và luôn ghi cờ nghiên cứu false cho lượt mới qua RPC trạm. Giữ cờ đã lưu khi ACK retry và giữ cơ chế rút phiếu. Gate nghiên cứu vẫn tắt. `received_at` là giờ nhận DB, `recorded_at` là giờ thiết bị báo.

**Khóa consent trong cùng transaction và giới hạn quyền đổi phiếu.** Kết quả nghiên cứu phải dùng thông tin vừa commit tại thời điểm quyết định ghi. Quy trình nộp lại phiếu và rút phiếu vẫn theo baseline kỹ thuật.

`supabase/migrations/20261126001000_toan-ven-tram-hoc-vien.sql:109–138`

```sql
  -- 2. Khóa dòng học viên bằng FOR SHARE (điểm đồng bộ chung với FOR UPDATE của withdraw_consent,
  --    submit_consent và resolve_temp_student, kể cả khi học viên chưa có dòng trong consents).
  select s.merged_into into v_merged_into
  from public.students s
  where s.id = p_student_id
    and s.class_id = v_class_id
  for share;

  if not found or v_merged_into is not null then
    raise exception 'student_not_found' using errcode = 'P0001';
  end if;

  -- 3. Câu lệnh SELECT riêng biệt ngay sau khi giữ khóa students:
  --    Ở READ COMMITTED, câu lệnh mới lấy snapshot sau thời điểm nhận khóa nên luôn thấy trạng thái
  --    consents vừa được withdraw_consent hoặc submit_consent commit trước đó.
  select
    (c.kind <> 'thuong')
    and exists (
      select 1
      from public.consents co
      where co.student_id = p_student_id
        and co.withdrawn_at is null
        and (
          (c.under18 and co.school_on is not null and co.parent_on is not null)
          or (not c.under18 and co.adult_on is not null)
        )
    )
  into v_include_in_research
  from public.classes c
  where c.id = v_class_id;
```
`supabase/migrations/20261126000500_dong-bo-giao-dich-consent.sql:197–208`

```sql
  select c.under18
  into v_under18
  from public.students s
  join public.classes c on c.id = s.class_id
  where s.id = p_student_id
    and s.class_id = p_class_id
    and c.instructor_id = v_uid
  for update of s;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;
```
`supabase/migrations/20261126000200_rpc-giang-vien.sql:414–432`

```sql
  perform 1
  from public.students s
  join public.classes c on c.id = s.class_id
  where s.id = p_student_id
    and c.instructor_id = v_uid
  for update of s;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  insert into public.consents (student_id, withdrawn_at)
  values (p_student_id, now())
  on conflict (student_id) do update
    set withdrawn_at = excluded.withdrawn_at;

  delete from public.turn_results tr
  where tr.student_id = p_student_id
    and tr.include_in_research = true;
```
`supabase/tests/station_transaction_checks.py:688–700`

```python
        t1 = threading.Thread(target=worker_record_b1, daemon=True)
        t1.start()
        blockers_b1 = wait_for_blocking_pid(obs, c2.backend_pid, c1.backend_pid)
        c1.execute("commit")
        t1.join(timeout=10)

        rec_b1 = outcome_rec_b1.get("res")
        assert_true(
            isinstance(rec_b1, dict) and rec_b1.get("include_in_research") is False,
            f"Sau khi withdraw_consent commit trước, include_in_research phải là false: {outcome_rec_b1}",
        )
        inc_b1 = obs.scalar("select include_in_research from public.turn_results where id = $1::uuid", [res_b1])
        assert_true(inc_b1 is False, f"Giá trị trong DB phải là false, nhận {inc_b1}")
```
`supabase/tests/station_transaction_checks.py:736–748`

```python
        assert_true(outcome_withdraw_b2.get("ok") is True, f"withdraw_consent B2 thất bại: {outcome_withdraw_b2}")
        remaining_b2 = obs.scalar(
            "select count(*) from public.turn_results where student_id = $1::uuid and include_in_research = true",
            [STU_A2],
        )
        assert_true(remaining_b2 == 0, f"Kỳ vọng 0 dòng include_in_research=true sau khi rút đồng ý, nhận {remaining_b2}")

        # Kiểm tra export_research_rows trả 0 dòng cho cả 2 học viên đã rút đồng ý
        c1.execute("begin")
        set_authenticated_role(c1, GV_A)
        exported_rows = c1.query("select * from public.export_research_rows($1::uuid)", [CLS_ADULT])
        c1.execute("rollback")
        assert_true(len(exported_rows) == 0, f"export_research_rows phải trả 0 dòng sau khi rút, nhận {len(exported_rows)}")
```
`final-locks.log:5–9`

```text
== Chạy kiểm thử Đ2B (Consent Transaction Locking & submit_consent D8 RPC) ==
  [PASS] Thu hồi hoàn toàn INSERT/UPDATE/DELETE/TRUNCATE trực tiếp trên public.consents
  [PASS] Đ2B-B1: withdraw_consent chặn record_station_result (pg_blocking_pids=[13242]) -> ghi include_in_research=false
  [PASS] Đ2B-B2: record_station_result chặn withdraw_consent (pg_blocking_pids=[13242]) -> 0 dòng trong export_research_rows
  [PASS] Đ2B-B3: submit_consent (not_owner 42501, under18 school_on+parent_on, không bật ngược lượt lịch sử)
```

**Input và kết quả.** Một lớp thí điểm, học viên người lớn có phiếu, tạo giao dịch rút/ghi ở cả hai thứ tự. Rút trước giữ lượt đào tạo mới với `include_in_research=false`. Ghi trước rồi rút, source migration hiện tại cập nhật các lượt bị ảnh hưởng thành `include_in_research=false`, giữ UUID và payload; export nghiên cứu mới loại chúng. Trong `station_transaction_checks.py:751–798`, D8 kiểm quyền, lớp dưới 18 và nộp lại phiếu không bật ngược cờ lịch sử. Checkpoint 28/11 ghi 9 ca Edge live sau thay đổi O01; đối chiếu với log gói trước khi dùng số đó làm bằng chứng phát hành.

**Review và falsifier.** Đối chiếu một khóa chung trên `students`, cách đọc statement mới và ACL thu hồi ghi trực tiếp. Sai cờ sau khi khóa đã chuyển tay, hoặc export mới vẫn có dòng vừa rút từ fixture, bác bỏ phạm vi này. **INSUFFICIENT EVIDENCE** cho CSV đã phát hành, thời điểm hiệu lực của sự kiện offline và tương tác với chỉnh `classes.kind/under18` đồng thời. Bản hiện tại giữ lượt đào tạo trong bảng chung, nhưng chính sách retention và xử lý CSV đã tải vẫn cần Owner/nhóm nghiên cứu quyết định trước Pilot.

**D8 — behavior source và evidence scope.** Migration `20261128001200_tach-quyen-nghien-cuu.sql` đặt `include_in_research=false` thay vì xóa dòng trong `turn_results`; `submit_consent` ở migration `20261126000500_dong-bo-giao-dich-consent.sql` dùng RPC được bảo vệ. Đây là mô tả behavior source, không phê duyệt policy. Kết quả D8/pgTAP/transaction trong checkpoint 28/11 là historical. Candidate mới cần fresh test/review; M04 chưa chạy và cần so CSV luyện tập trước/sau rút trên fixture được Owner cho phép. Nộp lại consent không được tự khôi phục cờ lịch sử theo ca regression.

`web/instructor/js/screens/d8-phieu-dong-y.js:72–83`

```js
      activeDialogNode = createDialog({
        id: "d8-withdraw-dialog",
        title: `Rút đồng ý của ${studentLabel}?`,
        description:
          "Dữ liệu nghiên cứu của người này trên máy chủ sẽ bị xoá và không khôi phục được. Bản ghi luyện tập của lớp vẫn giữ.",
        cancelLabel: "Huỷ",
        confirmLabel: "Rút và xoá",
        confirmKind: "danger",
        onConfirm: async () => {
          consentData = await api.withdrawConsent(consentData.classId, row.id);
          renderMain();
        },
```
`supabase/migrations/20261126000200_rpc-giang-vien.sql:523–545`

```sql
  from public.students s
  left join lateral (
    select
      cs.kind as session_kind,
      (tr.recorded_at at time zone 'UTC')::date as recorded_on,
      tr.module,
      tr.level,
      tr.outcome,
      tr.payload
    from public.turn_results tr
    join public.class_sessions cs on cs.id = tr.class_session_id
    where tr.student_id = s.id
      and cs.class_id = p_class_id
    order by
      (tr.outcome = 'pass') desc,
      tr.level desc,
      tr.recorded_at desc
    limit 1
  ) lt on true
  where s.class_id = p_class_id
    and s.merged_into is null
    and not s.is_temp
  order by s.code asc;
```

## R05

**Tạo lớp atomic có quyền chủ lớp.** Lớp, học viên, lịch cùng tồn tại hoặc cùng rollback. Client không chọn chủ lớp, trạng thái hoặc tự ghi tên dưới 18.

`supabase/migrations/20261126000600_tao-lop-nguyen-tu.sql:8–22`

```sql
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_owner uuid := auth.uid();
  v_class public.classes%rowtype;
  v_students jsonb;
  v_sessions jsonb;
begin
  if v_owner is null or not exists (
    select 1 from public.instructors i where i.id = v_owner
  ) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
```
`supabase/migrations/20261126000600_tao-lop-nguyen-tu.sql:54–74`

```sql
  ), added as (
    insert into public.students (class_id, code, display_name)
    select v_class.id, roster.code, case when v_class.under18 then null else roster.display_name end
    from roster
    returning *
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(added) order by roster.position), '[]'::jsonb)
  into v_students
  from added join roster on roster.code = added.code;

  with added as (
    insert into public.class_sessions (class_id, kind, scheduled_on)
    select v_class.id, input.kind, input.scheduled_on
    from pg_catalog.jsonb_to_recordset(p_sessions) as input(kind text, scheduled_on date)
    returning *
  )
  select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(added)) into v_sessions from added;

  return pg_catalog.jsonb_build_object(
    'class', pg_catalog.to_jsonb(v_class), 'students', v_students, 'sessions', v_sessions
  );
```
`supabase/tests/03_tao-lop-nguyen-tu.test.sql:165–188`

```sql
select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A lỗi lịch"}',
    '[{"code":"D3A-ROLLBACK"}]', '[{"kind":"tap"},{"kind":"khong-hop-le"}]')$$,
  '23514', null, 'loại buổi sai làm giao dịch thất bại sau bước ghi học viên'
);

select throws_ok(
  $$select public.create_class_atomic('{"name":"Đ3A thiếu lịch"}', '[]', '[]')$$,
  '22023', null, 'từ chối lịch rỗng'
);

reset role;

select is(
  (select count(*) from public.classes where name in ('Đ3A lỗi học viên', 'Đ3A lỗi lịch', 'Đ3A thiếu lịch')),
  0::bigint,
  'rollback toàn bộ lớp khi học viên hoặc lịch thất bại'
);

select is(
  (select count(*) from public.students where code in ('D3A-DUP', 'D3A-ROLLBACK')),
  0::bigint,
  'rollback cả học viên khi phát hiện dữ liệu lịch sai'
);
```

**Input và kết quả.** Roster có mã trùng, lịch có một loại không hợp lệ, lịch trống. Kỳ vọng tương ứng `23505`, `23514`, `22023`, DB còn 0 lớp và học viên có dấu test. `03:84–130` xác nhận positive case, chủ lớp lấy từ `auth.uid()`, hai học viên dưới 18 đều có tên NULL, hai buổi thuộc lớp vừa tạo. Thực tế 23/23 assertion trên stack local. Node Instructor còn kiểm gọi đúng một RPC trong ca tạo lớp và không ghi riêng ra từng bảng. Reviewer không thấy vấn đề blocking về rollback hoặc quyền chủ lớp.

**Falsifier và giới hạn.** Chỉ cần một lớp hoặc roster còn sót từ ca lỗi là fail. Dữ liệu mẫu và rollback trong DB xác minh lỗi transaction đã test. Mất ACK sau commit cần R06. UI xem đủ lịch chỉ chứng minh kết quả của ca thành công.

## R06

**Bổ sung Final Backend Polish.** D3 giữ khóa của yêu cầu trong tab theo tài khoản qua mất ACK và reload. Sửa nội dung dùng lại khóa và báo xung đột. Bỏ yêu cầu cần xác nhận và tuần tự hóa với gửi. Review độc lập tái hiện race rồi xác nhận bản sửa qua D3 thật với API mock; PostgreSQL hai kết nối xác minh duplicate và rollback.

**Idempotency khi tạo lớp sau khi mất phản hồi.** Cùng giảng viên, cùng UUID và dữ liệu chuẩn hóa trả cùng ID lớp. Nội dung khác phải báo xung đột. Lần rollback không giữ chỗ UUID.

`supabase/migrations/20261126000800_tao-lop-chong-trung.sql:3–12`

```sql
create table private.class_creation_requests (
  instructor_id uuid not null,
  request_id uuid not null,
  payload_hash bytea not null,
  class_id uuid unique references public.classes(id) on delete cascade,
  primary key (instructor_id, request_id)
);

alter table private.class_creation_requests enable row level security;
revoke all on table private.class_creation_requests from public, anon, authenticated, service_role;
```
`supabase/migrations/20261126000800_tao-lop-chong-trung.sql:82–107`

```sql
  v_payload_hash := pg_catalog.sha256(pg_catalog.convert_to(
    pg_catalog.jsonb_build_array(v_class, v_students, v_sessions)::text, 'UTF8'
  ));

  -- Khóa duy nhất phân xử hai giao dịch. Nếu tạo lớp lỗi, bản ghi giữ chỗ cũng rollback.
  insert into private.class_creation_requests (instructor_id, request_id, payload_hash)
  values (v_owner, p_request_id, v_payload_hash)
  on conflict (instructor_id, request_id) do nothing;

  if found then
    v_response := public.create_class_atomic(v_class, v_students, v_sessions);
    v_class_id := (v_response #>> '{class,id}')::uuid;

    update private.class_creation_requests r
    set class_id = v_class_id
    where r.instructor_id = v_owner and r.request_id = p_request_id;
  else
    -- Ở READ COMMITTED, câu lệnh mới đọc được bản ghi vừa commit sau khi chờ khóa.
    select r.payload_hash, r.class_id into v_saved_hash, v_class_id
    from private.class_creation_requests r
    where r.instructor_id = v_owner and r.request_id = p_request_id;

    if not found or v_saved_hash is distinct from v_payload_hash then
      raise exception 'class_creation_request_conflict' using errcode = '23505';
    end if;
  end if;
```
`supabase/tests/05_tao-lop-chong-trung.test.sql:81–92`

```sql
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
```
`supabase/tests/class_creation_transaction_checks.py:95–108`

```python
        [instructor_id, first_name, second_name],
    )
    assert_true(classes == [(expected_id,)], "phải có đúng một lớp đã commit")
    counts = observer.query(
        """
        select (select count(*) from public.students where class_id = $1::uuid),
               (select count(*) from public.class_sessions where class_id = $1::uuid),
               (select count(*) from private.class_creation_requests
                where instructor_id = $2::uuid and request_id = $3::uuid and class_id = $1::uuid)
        """,
        [expected_id, instructor_id, request_id],
    )
    assert_true(counts == [(1, 1, 1)], "phải lưu đúng một roster, lịch và bản ghi chống trùng")
    print(f"[PASS] {label} (pg_blocking_pids={blockers})")
```

**Input và kết quả.** Hai giao dịch trên cùng khóa với payload giống/khác và một lần rollback. `05:107–141` kiểm rollback và UUID trùng giữa hai chủ lớp. Kỳ vọng 1 lớp, 1 học viên/lịch/mapping đúng chủ và xung đột `23505` cho payload khác. 19/19 pgTAP và 3/3 khi quan sát khóa thật. Scratch smoke `instructor-retry-csv.mjs` dùng API giảng viên thật, chặn phản hồi thành công ở client rồi gọi lại. Log live ghi cùng UUID, cùng lớp, một dòng. Smoke dùng dữ liệu tổng hợp và key cấp trong bộ nhớ.

**Review và falsifier.** Reviewer tái hiện bằng mock một lần xác thực chậm làm gửi trùng. `web/instructor/js/api-supabase.js:546–577` đăng ký lần gửi trước khi chờ xác thực và chia sẻ kết quả. `web/instructor/test/be-api-supabase.test.mjs:1146–1181` giữ lần xác thực thứ hai, cho lần đầu hoàn tất, rồi kiểm `one-class` và 1 RPC. Re-review đạt. Falsifier là hai ID lớp trong cùng phạm vi khóa hoặc lỗi rollback giữ chỗ.

**INSUFFICIENT EVIDENCE.** Chữ ký cũ ba tham số vẫn atomic và không có UUID chống trùng. Cùng tab và cùng payload là điều kiện sau reload có sessionStorage. Mở tab khác, chuyển tài khoản đúng lúc đang xác thực, browser storage bị chặn ngoài mock và xóa lớp là giới hạn phải thống nhất. Replay trả trạng thái hiện có của lớp. Khi xóa lớp, mapping cũng bị xóa theo FK.

## R07

**Bổ sung Final Backend Polish.** Playwright render D4 trong Chromium với CSS thật. ZBar giải mã đúng token từ hình QR đã render. Kiểm thử Node xác minh replacement sau refresh và C1 nhận đúng chuỗi. Edge live xác minh quyền theo token, buổi, hết hạn và đóng. Camera trên iOS/Android vẫn chờ Đ6.

**Mở trạm và đóng buổi dùng chung row lock.** Khi đóng trước, QR cũ không mở trạm mới. Khi mở trước, buổi đóng sẽ đóng cả trạm vừa mở. Khi QR còn hash nhưng buổi không active hoặc đã hết hạn, contract dùng `qr_expired`.

`supabase/migrations/20261126001000_toan-ven-tram-hoc-vien.sql:16–38`

```sql
  v_station_id uuid;
begin
  select cs.* into v_session
  from public.class_sessions cs
  where cs.qr_token_hash = p_qr_token_hash
  order by cs.id
  limit 1
  for share;

  if not found then
    raise exception 'qr_invalid' using errcode = 'P0001';
  end if;

  -- Lấy giờ sau khi chờ khóa để từ chối QR đã hết hạn trong lúc chờ.
  v_opened_at := pg_catalog.clock_timestamp();
  if v_session.status <> 'dang-dien-ra' or v_session.qr_expires_at is null
     or v_session.qr_expires_at <= v_opened_at then
    raise exception 'qr_expired' using errcode = 'P0001';
  end if;

  if p_station_number is null or p_station_number not between 1 and 6 then
    raise exception 'invalid_station_number' using errcode = 'P0001';
  end if;
```
`supabase/tests/station_identity_transaction_checks.py:106–124`

```python
def check_open(observer, first, second, owner: str) -> None:
    fixture = make_fixture(observer, owner)
    _, result, blockers = check_overlap(observer, first, second,
        (owner, END, [fixture.session_id]), (None, OPEN, [fixture.qr_hash, str(uuid4())]))
    expect_error(result, "P0001", "qr_invalid")
    assert_true(observer.scalar(
        "select count(*) from public.stations where class_session_id = $1::uuid and number = 2",
        [fixture.session_id],
    ) == 0, "đóng buổi trước không được tạo trạm")
    print(f"[PASS] Đóng buổi trước từ chối mở trạm (pg_blocking_pids={blockers})")

    fixture = make_fixture(observer, owner)
    opened, result, blockers = check_overlap(observer, first, second,
        (None, OPEN, [fixture.qr_hash, str(uuid4())]), (owner, END, [fixture.session_id]))
    assert_true(not isinstance(result, PgError), "đóng buổi sau mở trạm phải hoàn tất")
    assert_true(observer.scalar(
        "select closed_at is not null from public.stations where id = $1::uuid", [opened["station_id"]],
    ), "đóng buổi sau phải đóng trạm vừa mở")
    print(f"[PASS] Mở trạm trước vẫn bị đóng khi kết thúc buổi (pg_blocking_pids={blockers})")
```

**Input và kết quả.** Hai kết nối thực hiện mở/đóng trên một fixture. Python xác nhận chờ khóa, 0 dòng station hoặc `closed_at` có giá trị theo thứ tự. pgTAP `06_toan-ven-tram-hoc-vien.test.sql:68–90` kiểm QR sai, hết hạn, số trạm và lỗi tương ứng. Review Terra tìm thấy lệch mã 404/410 ở nhánh QR có hash nhưng inactive. SQL cuối đã tách nhánh và test cũ đỏ 1/12, test mới đạt 12/12. Khóa so giờ gọi sau khi chờ được nhìn thấy trong source, chưa có log ca QR hết hạn đúng lúc đang chờ.

**Giới hạn.** App live có nhánh Auth/RPC tùy điều kiện tại `be-station-function.test.mjs:669–674,717–743,766`. Reviewer muốn chạy nhánh đó cần cung cấp `SEED_PASSWORD` và `PUBLISHABLE_KEY` hoặc `ANON_KEY` của môi trường thử trong process, ngoài hồ sơ. Assertion kiểu boolean ở cuối chưa chứng minh nhánh đã chạy. Kiểm riêng đăng nhập thành công và các bước RPC thực sự được gọi. Smoke Auth/giảng viên trên stack local là nguồn riêng cho bắt đầu, đổi QR và kết thúc. Số trạm kiểm 1–6 toàn cục. **INSUFFICIENT EVIDENCE** cho giới hạn theo `classes.station_count`, QR hết hạn trong tranh khóa và mạng/thiết bị thật.

**Sửa lỗi QR D4 → C1 đã được kiểm tra lại.** D4 đưa `qrSeed` (token sống) vào `encodeQr`, rồi chuyển ma trận QR cho renderer. `api-supabase.js` không còn thay token bằng session/class ID khi cache thiếu hoặc hết hạn. Test độc lập `web/instructor/test/d4-qr-roundtrip.test.mjs` chạy 1/1 PASS: bộ giải mã ngoài xác nhận byte token bằng nhau, C1 nhận đúng token và refresh thay token. Camera thiết bị thật chưa được kiểm.

`web/instructor/js/screens/d4-buoi-hoc.js:62–69`

```js
    function renderQrPanel() {
      const qrBox = live.qrSeed ? createQR({
        matrix: encodeQr(live.qrSeed), label: "Mã QR", caption: "Mã QR",
      }) : null;

      const desc = el("p", { className: "ins-qr-panel__desc" }, live.qrHelpText);
```
`web/app/js/components/qr.js:42–60`

```js
  const gridSize = Array.isArray(matrix) && matrix.length > 0 ? matrix.length : 21;
  const seed = hashCode(String(code || "qr"));
  const rects = [];

  for (let r = 0; r < gridSize; r += 1) {
    for (let c = 0; c < gridSize; c += 1) {
      let active = false;
      if (Array.isArray(matrix)) {
        active = Boolean(matrix[r] && matrix[r][c]);
      } else {
        const finder = isFinderCell(r, c, gridSize);
        if (finder !== null) {
          active = finder;
        } else if (r === 7 || c === 7) {
          active = false;
        } else {
          const v = Math.imul(seed ^ (r * 31 + c * 17), 2654435761) >>> 0;
          active = (v & 3) === 0 || (v & 7) === 3;
        }
```
`web/app/js/screens/goi6/c1-mo-tram.js:135–144`

```js
      const poll = async () => {
        if (destroyed || activeState !== "quet-qr" || !mediaStream) {
          return;
        }
        try {
          const barcodes = await detector.detect(videoNode);
          if (Array.isArray(barcodes) && barcodes.length > 0 && barcodes[0]?.rawValue) {
            await handleQrCandidate(barcodes[0].rawValue);
            return;
          }
```

## R08

**Candidate evidence scope.** Báo cáo Post-Audit ghi evidence local cho R08 trên snapshot candidate 40 tệp tới `01900`, gồm các invariant, Auth/PostgREST và kiểm tra transaction ghi trong báo cáo. Kết quả là lịch sử của candidate ấy; chúng không chứng minh F03 `02000`, cũng không thay Owner manual acceptance. R08 manual M08 vẫn để Owner ghi kết quả.

**Final Acceptance Audit.** 01550 bảo vệ trạm và import bằng FK tới học viên chưa ghép. 01700 giữ đích/buổi của lượt đã có provenance. RED/GREEN pgTAP, test hai kết nối và preflight giữ nguyên dòng legacy sai.

**Bổ sung Final Backend Polish · snapshot `cd1f9c9`.** Migration `20261128001100_toan-ven-duong-ghi.sql` preflight dữ liệu trước khi thêm FK composite; `20261128001150_hieu-chinh-danh-tinh.sql` chỉ ghép hồ sơ tạm chưa ghép sang hồ sơ chính thức chưa ghép trong cùng lớp, ghi actor/lý do/audit và provenance; `20261128001250_vong-doi-lop.sql` bảo vệ lịch sử khỏi cascade. Test preflight dùng dòng sai tổng hợp, xác nhận schema và dòng giữ nguyên khi hủy migration. 29 ca ghép/retry và 12 ca quan hệ được checkpoint báo đạt. Trích dẫn migration `01050` phía dưới chỉ chứng minh ACL cột của baseline. Cùng lớp, heartbeat/import đặc quyền vẫn có thể dùng nguồn đã ghép; ghi lượt mới qua RPC thông thường từ chối.

**Đúng học viên/lớp, bảo vệ tên dưới 18 và quyền cột.** Ca ghi sau khi ghép phải thất bại, ca ghi trước rồi ghép giữ đúng lượt theo hành vi baseline. Hai thứ tự tên/lớp dưới 18 phải chặn trạng thái cuối có tên. Trình duyệt không trực tiếp sửa liên kết ghép hoặc chuyển lớp.

`supabase/migrations/20261126001000_toan-ven-tram-hoc-vien.sql:111–119`

```sql
  select s.merged_into into v_merged_into
  from public.students s
  where s.id = p_student_id
    and s.class_id = v_class_id
  for share;

  if not found or v_merged_into is not null then
    raise exception 'student_not_found' using errcode = 'P0001';
  end if;
```
`supabase/migrations/20261126001000_toan-ven-tram-hoc-vien.sql:235–258`

```sql
create or replace function public.enforce_under18_student_no_name()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_under18 boolean;
begin
  if new.display_name is not null then
    select c.under18 into v_under18
    from public.classes c
    where c.id = new.class_id
    for share;

    if v_under18 then
      raise exception 'under18_name_forbidden'
        using errcode = 'check_violation',
              hint = 'Lớp dưới 18 tuổi chỉ lưu mã số, không lưu display_name.';
    end if;
  end if;
  return new;
end;
$$;
```
`supabase/migrations/20261126001050_khoa-cot-dinh-danh-hoc-vien.sql:1–6`

```sql
-- Giảng viên sửa thông tin roster. Liên kết ghép do resolve_temp_student quản lý.
revoke insert, update on table public.students from public, anon, authenticated;

grant insert (id, class_id, code, display_name, is_temp),
      update (code, display_name, is_temp)
on table public.students to authenticated;
```
`supabase/tests/station_identity_transaction_checks.py:127–148`

```python
def check_merge(observer, first, second, owner: str) -> None:
    fixture = make_fixture(observer, owner)
    record_id = str(uuid4())
    _, result, blockers = check_overlap(observer, first, second,
        (owner, MERGE, [fixture.temp_id, fixture.target_id]),
        (None, RECORD, [record_id, fixture.session_id, fixture.station_id, fixture.temp_id]))
    expect_error(result, "P0001", "student_not_found")
    assert_true(observer.scalar(
        "select count(*) from public.turn_results where id = $1::uuid", [record_id],
    ) == 0, "không ghi lượt mới vào hồ sơ đã ghép")
    print(f"[PASS] Ghép trước từ chối lượt đến sau (pg_blocking_pids={blockers})")

    fixture = make_fixture(observer, owner)
    record_id = str(uuid4())
    _, result, blockers = check_overlap(observer, first, second,
        (None, RECORD, [record_id, fixture.session_id, fixture.station_id, fixture.temp_id]),
        (owner, MERGE, [fixture.temp_id, fixture.target_id]))
    assert_true(not isinstance(result, PgError), "ghép sau khi ghi phải hoàn tất")
    assert_true(observer.scalar(
        "select student_id::text from public.turn_results where id = $1::uuid", [record_id],
    ) == fixture.target_id, "lượt đã ghi phải được giữ theo hành vi ghép hiện có")
    print(f"[PASS] Ghi trước bảo toàn lượt qua thao tác ghép (pg_blocking_pids={blockers})")
```
`supabase/tests/station_identity_transaction_checks.py:151–168`

```python
def check_under18(observer, first, second, owner: str) -> None:
    fixture = make_fixture(observer, owner)
    _, result, blockers = check_overlap(observer, first, second,
        (owner, SET_MINOR, [fixture.class_id]), (owner, NAME_STUDENT, [fixture.target_id]))
    expect_error(result, "23514", "under18_name_forbidden")
    assert_true(observer.scalar(
        "select display_name is null from public.students where id = $1::uuid", [fixture.target_id],
    ), "lớp đã chuyển dưới 18 không được lưu tên")
    print(f"[PASS] Đổi lớp dưới 18 trước từ chối ghi tên (pg_blocking_pids={blockers})")

    fixture = make_fixture(observer, owner)
    _, result, blockers = check_overlap(observer, first, second,
        (owner, NAME_STUDENT, [fixture.target_id]), (owner, SET_MINOR, [fixture.class_id]))
    expect_error(result, "23514", "under18_name_forbidden")
    assert_true(observer.scalar(
        "select not under18 from public.classes where id = $1::uuid", [fixture.class_id],
    ), "lớp đã có tên không được chuyển dưới 18")
    print(f"[PASS] Ghi tên trước từ chối chuyển lớp dưới 18 (pg_blocking_pids={blockers})")
```
`supabase/tests/07_khoa-cot-dinh-danh-hoc-vien.test.sql:20–39`

```sql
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
  has_table_privilege('service_role', 'public.students', 'INSERT')
  and has_table_privilege('service_role', 'public.students', 'UPDATE')
  and has_table_privilege('service_role', 'public.students', 'DELETE')
  and has_table_privilege('authenticated', 'public.students', 'DELETE'),
  'quyền service_role và hành vi xóa hiện hành được giữ'
```

**Input và kết quả.** Ba cặp hai kết nối trong script gồm mở/đóng, ghép/ghi và đổi `under18`/ghi tên. Đối với dưới 18, một ca kiểm `display_name IS NULL`, một ca kiểm lớp vẫn là người lớn. Với roster, dùng role giảng viên, test allowlist cột, luồng xác nhận tên tạm và 42501 cho cột định danh ngoài phạm vi. Thực tế 6/6 Python, `06_toan-ven` 12/12 và `07` 10/10.

`final-locks.log:14–19`

```text
[PASS] Đóng buổi trước từ chối mở trạm (pg_blocking_pids=[13256])
[PASS] Mở trạm trước vẫn bị đóng khi kết thúc buổi (pg_blocking_pids=[13256])
[PASS] Ghép trước từ chối lượt đến sau (pg_blocking_pids=[13256])
[PASS] Ghi trước bảo toàn lượt qua thao tác ghép (pg_blocking_pids=[13256])
[PASS] Đổi lớp dưới 18 trước từ chối ghi tên (pg_blocking_pids=[13256])
[PASS] Ghi tên trước từ chối chuyển lớp dưới 18 (pg_blocking_pids=[13256])
```

**Bằng chứng phản bác phạm vi mạnh hơn.** `resolve_temp_student` hiện chỉ kiểm quyền, cùng lớp và khác ID trước khi chuyển các lượt sang đích và cập nhật cờ. Các predicate trạng thái nguồn và đích chưa xuất hiện trong hàm. FK của `turn_results` tham chiếu từng ID riêng. Test ACL còn xác nhận quyền xóa và ghi bằng `service_role` được giữ.

`supabase/migrations/20261126000200_rpc-giang-vien.sql:350–384`

```sql
  select s.class_id, c.kind
  into v_temp_class_id, v_class_kind
  from public.students s
  join public.classes c on c.id = s.class_id
  where s.id = p_temp_id
    and c.instructor_id = v_uid
  for update of s;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select s.class_id
  into v_target_class_id
  from public.students s
  join public.classes c on c.id = s.class_id
  where s.id = p_target_id
    and c.instructor_id = v_uid
  for update of s;

  if not found or v_target_class_id <> v_temp_class_id then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if p_temp_id = p_target_id then
    raise exception 'invalid_merge' using errcode = '22023';
  end if;

  v_include_in_research := (v_class_kind <> 'thuong')
    and public.has_research_consent(p_target_id);

  update public.turn_results tr
  set student_id = p_target_id,
      include_in_research = v_include_in_research
  where tr.student_id = p_temp_id;
```
`supabase/migrations/20261126000100_lop-hoc.sql:96–100`

```sql
create table public.turn_results (
  id uuid primary key default gen_random_uuid(),
  class_session_id uuid not null references public.class_sessions(id) on delete cascade,
  station_id uuid references public.stations(id) on delete set null,
  student_id uuid not null references public.students(id) on delete cascade,
```

Terra review xác nhận đường hợp lệ và chỉ ra cascade vẫn tồn tại. Nếu Owner yêu cầu server luôn chặn ghép từ hồ sơ chính thức hoặc đã ghép, source hiện tại chưa bảo đảm yêu cầu đó. **INSUFFICIENT EVIDENCE** cho invariant đường ghi đặc quyền, ghép dây chuyền, xóa có kiểm soát, và sửa thuộc tính lớp ngoài các đường đã test. Đây là các gate riêng trong ma trận. Không tái hiện ngoài những test fixture đã lưu.

## R09

**F03 / offline recovery.** 02000 và 02050 đã qua pgTAP và Auth/PostgREST/Chromium. Giữ nguồn khi quyết định, receipt commit riêng. Manual Owner và thiết bị thật còn chờ. [Contract](../../architecture/OFFLINE_RECOVERY.md)

**Chuyển thiết bị vẫn BLOCKED.** Không có producer JSON/tệp chuyển sang thiết bị khác trong contract. Không diễn giải D6/O05 local reconciliation là cross-device transfer hoặc F03 acceptance. Chờ Owner duyệt contract chuyển thiết bị và có implementation/test riêng trước khi viết acceptance guide cho flow đó.

**Queue cô lập đúng phiên và giữ dữ liệu gốc.** `flushQueue` gửi lại cùng `sessionId`, `studentId` và kết quả. Lỗi một mục được cách ly. Lỗi toàn phiên dừng. ACK đúng UUID mới đưa mục ra khỏi danh sách chờ ghi lại.

`web/app/js/screens/goi6/station-remote.js:610–636`

```js
        // Không suy đoán session cho mục cũ thiếu sessionId.
        if (!item.sessionId) {
          remainingAll.push({ ...item, reconciliation: { kind: "permanent", error: "missing_session_id" } });
          continue;
        }
        const res = await requestEndpoint("POST", "/results", {
          body: { sessionId: item.sessionId, studentId: item.studentId, result: item.result },
          requireAuth: true,
        });
        const invalidAck = (res.status === 200 || res.status === 201) && !confirmsResult(res, item.result?.id);
        if (confirmsResult(res, item.result?.id)) {
          sentCount += 1;
          continue;
        }
        if (isPermanentResultError(res)) {
          remainingAll.push({ ...item, reconciliation: { kind: "permanent", status: res.status, error: res.error } });
          continue;
        }
        aborted = true;
        lastError = invalidAck ? "invalid_ack" : res.error;
        if (invalidAck || res.isNetworkError || res.status === 0 || res.status === 429 || res.status >= 500) {
          const attempts = Math.min(16, Math.max(0, Number(item.retry?.attempts) || 0) + 1);
          const delay = Math.min(60_000, 1000 * 2 ** (attempts - 1));
          remainingAll.push({ ...item, retry: { attempts, nextAttemptAt: now() + delay } });
        } else {
          remainingAll.push(item);
        }
```
`web/app/js/screens/goi6/station-remote.js:639–647`

```js
      const persisted = await writeQueueToStorage(storage, queueKey, remainingAll);
      const active = persisted ? remainingAll : all;
      const remainingForFilter = active.filter((item) => matchQueueFilter(item, filter)).length;
      const quarantinedCount = active.filter((item) => matchQueueFilter(item, filter) && item.reconciliation?.kind === "permanent").length;
      return {
        ok: persisted && !aborted && quarantinedCount === 0,
        ...(!persisted ? { error: "storage_write_failed" } : lastError ? { error: lastError } : {}),
        sentCount,
        remainingCount: remainingForFilter,
```
`web/app/test/be-station-remote.test.mjs:656–674`

```js
  const bad = { sessionId: "session-a", classId: "class-a", studentId: "bad", result: sampleSessionResult({ id: "11111111-1111-4111-8111-111111111111" }) };
  await remote.enqueueResult(bad);
  await remote.enqueueResult({ ...bad, studentId: "good", result: sampleSessionResult({ id: "22222222-2222-4222-8222-222222222222" }) });
  const before = (await remote.getQueue())[0];
  const res = await remote.flushQueue({ sessionId: "session-a" });
  assert.equal(res.sentCount, 1);
  assert.equal(res.remainingCount, 1);
  assert.equal(res.quarantinedCount, 1);
  assert.deepEqual(calls.map((c) => c.studentId), ["bad", "good"]);
  const reloaded = createStationRemote({ storage: createStorage({ indexedDB: null, localStorage: local }), fetchImpl });
  const queue = await reloaded.getQueue();
  assert.equal(queue.length, 1);
  const { reconciliation, ...original } = queue[0];
  assert.deepEqual(original, before);
  assert.deepEqual(reconciliation, { kind: "permanent", status: 400, error: "invalid_result" });
  reloaded.setToken("token");
  await reloaded.flushQueue({ sessionId: "session-a" });
  assert.equal(calls.length, 2);
});
```

**Input và kết quả.** Mock hai mục một buổi, mục đầu nhận 400, mục sau 201, rồi tạo lại remote dùng cùng storage. Kỳ vọng gửi thành công 1, còn 1 mục nguyên bản có trạng thái cách ly. `be-station-remote.test.mjs:468–535` mở buổi B với hàng đợi của A và mục thiếu buổi, kiểm 0 POST khi mở sai buổi, rồi flush đúng A. `747–787` kiểm backoff 503 qua reload giả lập và giữ nguyên khi 401 hoặc phiên lệch. `844–855` kiểm ACK 200 sai UUID. Actual `final-app.log` ghi các ca đạt.

`final-app.log:32–52`

```text
✔ lỗi dữ liệu cách ly tại chỗ, lượt sau gửi được và dữ liệu gốc còn sau reload (1.682597ms)
✔ đọc hàng đợi thất bại không ghi đè dữ liệu và báo lỗi (0.384488ms)
✔ flush báo thất bại khi không lưu được hàng đợi sau khi server nhận (6.219562ms)
✔ queue chỉ báo lưu bền sau commit IndexedDB; abort không dùng bản local cũ (1.114477ms)
✔ lỗi đọc IndexedDB không dùng fallback để ghi đè hàng đợi (0.454362ms)
✔ lỗi tạm thời dừng FIFO, lưu backoff qua reload và retry giữ nguyên định danh (0.909194ms)
✔ 401 và session mismatch dừng hàng đợi, không cách ly hay đổi danh tính (5.291961ms)
✔ lỗi dữ liệu gửi trực tiếp được giữ bền để đối soát (0.403827ms)
✔ UUID trùng khác học viên không ghi đè lượt chưa đồng bộ (0.490716ms)
✔ server xác nhận nhưng xóa hàng đợi thất bại vẫn báo pending thực tế (0.761225ms)
✔ lỗi permanent sau retry trực tiếp gắn metadata vào đúng mục đã tồn tại (0.702578ms)
✔ phản hồi 200 sai UUID không được coi là xác nhận hoặc xóa hàng đợi (0.443014ms)
✔ lỗi đọc queue trả trạng thái không xác định thay vì phá luồng (0.27095ms)
✔ không đổi học viên cho lượt cách ly hoặc khi ghi bền thất bại (0.879069ms)
✔ IndexedDB mở lỗi tạm thời phải được thử lại nhưng không ghi fallback (0.426801ms)
✔ queue phát hiện hai bản lưu cũ khác nhau và không gửi hay ghi đè bản nào (0.373743ms)
✔ queue giữ bản gốc đọc được khi dọn mirror thất bại rồi nâng cấp khi thử lại (0.814053ms)
✔ invalid_session_id và legacy thiếu session được cách ly, không chặn mục hợp lệ (0.785371ms)
✔ station live: lỗi đọc queue không phá mở trạm hoặc xác nhận gửi, không cho thoát mù (11.599905ms)
✔ đổi học viên live chỉ cập nhật trạng thái sau khi hàng đợi ghi bền (5.464035ms)
✔ Vẫn thoát khi không đọc được queue: đóng trạm, giữ nguyên mọi kết quả (0.918418ms)
```

**Review và falsifier.** Reviewer chặn việc lỗi đọc dẫn tới mở thoát sai trạng thái, sửa học viên khi ghi bền chưa thành công và để mục legacy cản mục hợp lệ. Các ca regression và re-review đạt. Mất UUID/buổi gốc, xóa mục khi ACK sai hoặc gửi sang buổi khác bác bỏ phạm vi. **INSUFFICIENT EVIDENCE** cho reload mất token, eviction trên thiết bị thật và đối soát có người vận hành. Backoff chạy theo các điểm kích hoạt flush đang có. Xem O05.

## R10

**Final Acceptance Audit.** F04 áp hạn mức sau lọc, giữ riêng từng mirror, loại mục không xác minh được khỏi request và giữ dữ liệu gốc. Review độc lập tái hiện dữ liệu IndexedDB không phải JSON và route fallback trước khi sửa.

**Storage chỉ xác nhận sau commit và giữ các bản legacy.** IndexedDB chờ `oncomplete`. Hai bản lệch được giữ, không tự chọn bản nào. Nếu cần dọn bản sao giống, commit bản gốc trước khi dọn.

`web/app/js/core/storage.js:74–85`

```js
function writeIdbDurable(db, storeName, key, value) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      tx.oncomplete = () => resolve(true);
      tx.onabort = tx.onerror = () => resolve(false);
      tx.objectStore(storeName).put(value, key);
    } catch {
      resolve(false);
    }
  });
}
```
`web/app/js/core/storage.js:201–207`

```js
    const idb = await runIdbRequest(db, storeName, "readonly", (store) => store.get(key));
    if (!idb.ok) return { ok: false };
    if (idb.value !== undefined && localValue !== undefined &&
        JSON.stringify(idb.value) !== JSON.stringify(localValue)) {
      // Old versions could write localStorage while an older IndexedDB value remained.
      return { ok: false, error: "storage_copies_diverged" };
    }
```
`web/app/js/core/storage.js:227–241`

```js
    async setDurable(key, value) {
      try {
        const clean = cloneSafe(value);
        if (clean === undefined) return false;
        const db = await getDb();
        if (idbFactory && !db) return false;
        if (db) {
          const previous = await readDurableCopies(db, key);
          if (!previous.ok) return false;
          if (previous.localRaw !== null) {
            // Make the original durable in IndexedDB before removing its exact duplicate.
            if (!previous.hasIdbValue && !await writeIdbDurable(db, storeName, key, previous.value)) return false;
            if (localStore.getItem(keyPrefix + key) !== previous.localRaw || !removeLocal(key)) return false;
          }
          return await writeIdbDurable(db, storeName, key, clean);
```
`web/app/test/be-station-remote.test.mjs:925–935`

```js
  const remote = createStationRemote({
    storage: createStorage({ indexedDB, localStorage: local }),
    fetchImpl: async () => { assert.fail("must not submit an ambiguous copy"); },
  });
  remote.setToken("station");
  assert.equal(await remote.getQueue(), null);
  assert.equal((await remote.flushQueue()).error, "storage_read_failed");
  assert.equal(local.getItem(queueStorageKey), localCopy);
  assert.deepEqual(prior, [{ id: "only-idb" }]);
  assert.equal(writes, 0);
});
```
`web/app/test/be-station-remote.test.mjs:965–977`

```js
  const makeRemote = () => createStationRemote({ storage: createStorage({ indexedDB, localStorage: local }) });
  const args = { studentId: "sample", sessionId: "sample-session", result: sampleSessionResult() };
  assert.equal((await makeRemote().enqueueResult(args)).persisted, false);
  assert.deepEqual(await makeRemote().getQueue(), [{ id: "legacy" }]);
  local.removeItem = remove;
  const enqueued = await makeRemote().enqueueResult(args);
  assert.equal(enqueued.persisted, true);
  assert.equal(local.getItem(queueStorageKey), null);
  const queue = await makeRemote().getQueue();
  assert.equal(queue.length, 2);
  assert.equal(queue[0].id, "legacy");
  assert.equal(queue[1].studentId, "sample");
});
```

**Input và kết quả.** `706–729` mô phỏng put thành công rồi transaction abort, kỳ vọng `persisted:false`, bản cũ không đổi. Ca hai bản lệch kỳ vọng không gửi và không ghi. Ca dọn thất bại rồi thử lại phải giữ bản gốc và chỉ thêm lượt sau lần commit thành công. Tất cả hiện là test mock và có dòng `✔` trong log R09. Sol High đã yêu cầu sửa thứ tự commit sau khi tái hiện một lần dọn mirror lỗi. Re-review 27/27 và ba mô phỏng gián đoạn xác nhận bản gốc còn đọc được.

**Falsifier và giới hạn.** Báo thành công trước tx hoàn tất hoặc giao diện hiển thị dữ liệu đã mất là lỗi. **INSUFFICIENT EVIDENCE** cho crash thực, quota, nhiều tab không có Web Locks, chế độ riêng tư và iOS eviction. Giữ bản diverged vẫn cần quy trình đối soát. Test mock kiểm được thứ tự sự kiện, phạm vi thiết bị ở R13.

## O05 · Đối soát hàng chờ (Fix 2)

**Cổng quyền D6 chạy trước khi đọc storage.** Nút “Kiểm tra dữ liệu trên thiết bị” gọi `api.reconcilePendingResults(classId, [], reason)` và chỉ sau phản hồi hợp lệ mới gọi `remote.exportReconciliation`. Migration `01300` xác minh `auth.uid()` là chủ lớp ngay đầu RPC, trước khi kiểm tra/duyệt `p_items`; vì vậy truy cập D6 trực tiếp hoặc gọi RPC cho lớp khác không đọc queue thiết bị.

**Đầu ra chỉ đối chiếu và audit.** RPC giới hạn 100 mục/1 MiB, kiểm tra schema allowlist và trả từng `exact_match`, `pending`, `conflict` hoặc `unverifiable`. Nó chỉ thêm `private.reconciliation_audit` gồm class, actor, lý do, fingerprint và trạng thái; không ghi/đổi/xóa `turn_results`. Bảng audit bật RLS, không cấp SELECT cho authenticated và FK ngăn xóa lớp làm mất audit. Fingerprint là hash mục, không lưu lại payload trong audit.

**Export trên thiết bị.** `getDurableCopiesForExport` đọc IndexedDB và localStorage riêng; `exportReconciliation` giữ hai bản lệch riêng, bỏ metadata, lọc đúng class ID và fail closed với bản lỗi, mồ côi hoặc schema lạ. Không có thao tác ghi queue trong đường export. `reassignLastTurnLearner` trả `null` ở live trước khi cập nhật người học, giữ danh tính ban đầu khi ACK không xác định.

`node --test web/app/test/o05-reconciliation-export.test.mjs` trong lượt kiểm tra 28/11: **6/6 PASS**. Bao gồm hai mirror lệch không bị ghi, export chỉ đọc, scope lớp/orphan, C6 không hiện nút khi vào thẳng trạng thái pending và C5 giữ người ban đầu khi ACK mơ hồ. Checkpoint 28/11 ghi 16/16 pgTAP trên DB clone và một ca hai kết nối cho RPC; đây là báo cáo checkpoint, không phải lệnh đã chạy trong lượt rà soát source này.

**Giới hạn.** Chưa có thao tác D6 trên thiết bị thật cho mất mạng, buổi đóng và reload; chưa đánh giá việc vận hành khi token trạm mất, hai mirror lệch hoặc lượt chưa xác minh. Test O05 pgTAP trong working tree chưa được chạy ở lượt này. Không dùng kết quả local hiện có để kết luận O06/O07 hoặc readiness Đ6.

## R11

**Roster đủ và giảm request theo học viên.** Handler hash token, gọi một RPC và trả đúng JSON contract. SQL lọc học viên đã ghép, che tên dưới 18, tính consent/done/busy và cập nhật heartbeat.

`supabase/functions/station/handlers.ts:328–343`

```ts
export async function handleRoster(req: Request, db: SupabaseRestClient): Promise<Response> {
  const token = extractBearerToken(req);
  if (!token) {
    return jsonResponse({ error: "station_closed" }, 401);
  }
  const roster = await db.rpc<{ students: unknown[] }>("station_roster_view", {
    p_token_hash: await sha256Hex(token),
  });
  if (!roster.ok) {
    return jsonResponse({ error: "roster_query_failed" }, 500);
  }
  if (!roster.data) {
    return jsonResponse({ error: "station_closed" }, 401);
  }
  return jsonResponse(roster.data, 200);
}
```
`supabase/migrations/20261126000900_roster-tram-mot-luot.sql:7–24`

```sql
  with requester as (
    update public.stations st
    set last_seen_at = pg_catalog.statement_timestamp()
    from public.class_sessions cs
    join public.classes c on c.id = cs.class_id
    where st.id = (
      select candidate.id
      from public.stations candidate
      where candidate.token_hash = p_token_hash
      order by candidate.id
      limit 1
    )
      and st.class_session_id = cs.id
      and st.closed_at is null
      and cs.status = 'dang-dien-ra'
    returning st.id, st.class_session_id, cs.class_id, c.under18
  )
  select pg_catalog.jsonb_build_object(
```
`supabase/migrations/20261126000900_roster-tram-mot-luot.sql:28–55`

```sql
        'code', s.code,
        'displayName', case when r.under18 then null else s.display_name end,
        'done', exists (
          select 1 from public.turn_results tr
          where tr.class_session_id = r.class_session_id and tr.student_id = s.id
        ),
        'consent', co.withdrawn_at is null and (
          (r.under18 and co.school_on is not null and co.parent_on is not null)
          or (not r.under18 and co.adult_on is not null)
        ),
        'busyAtStation', busy.station_number
      ) order by s.is_temp, s.code)
      from public.students s
      left join public.consents co on co.student_id = s.id
      left join (
        select st.current_student_id, min(st.number) as station_number
        from public.stations st
        where st.class_session_id = r.class_session_id
          and st.id <> r.id
          and st.closed_at is null
          and st.current_student_id is not null
          and st.last_seen_at >= pg_catalog.statement_timestamp() - interval '30 seconds'
        group by st.current_student_id
      ) busy on busy.current_student_id = s.id
      where s.class_id = r.class_id and s.merged_into is null
    ), '[]'::jsonb)
  )
  from requester r;
```
`supabase/migrations/20261126000900_roster-tram-mot-luot.sql:58–59`

```sql
revoke all on function public.station_roster_view(text) from public, anon, authenticated;
grant execute on function public.station_roster_view(text) to service_role;
```
`supabase/tests/06_roster-tram.test.sql:39–44`

```sql
select ok(
  not has_function_privilege('anon', 'public.station_roster_view(text)', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.station_roster_view(text)', 'EXECUTE')
  and has_function_privilege('service_role', 'public.station_roster_view(text)', 'EXECUTE'),
  'chỉ service_role gọi được roster RPC trong nhóm vai trò API'
);
```
`supabase/tests/06_roster-tram.test.sql:54–65`

```sql
select is((select jsonb_array_length(payload->'students') from _roster_result), 1250,
          'đủ 1250 học viên và ẩn học viên đã ghép');
select is((select payload #>> '{students,0,code}' from _roster_result), 'HS-0001', 'xếp theo mã');
select is((select payload #> '{students,0,displayName}' from _roster_result), 'null'::jsonb,
          'roster dưới 18 chỉ có mã');
select ok((select (payload #>> '{students,0,done}')::boolean
             and (payload #>> '{students,0,consent}')::boolean
             and (payload #>> '{students,0,busyAtStation}')::int = 2
           from _roster_result), 'done, consent và trạm bận khớp dữ liệu');
select is((select payload #>> '{students,1,consent}' from _roster_result), 'false', 'phiếu đã rút không còn hiệu lực');
select ok((select last_seen_at is not null from public.stations where token_hash = 'roster-test-hash'),
          'làm mới thời gian của trạm yêu cầu');
```

**Input và kết quả.** SQL dùng 1.251 học viên tổng hợp, trong đó một đã ghép, kỳ vọng 1.250 dòng và các cờ/dữ liệu đã trích. 8/8 đạt. Mock Edge `be-station-handlers.test.mjs:46–72` bắt đúng một RPC, token thiếu hoặc không khớp nhận 401, lỗi RPC nhận 500. Reviewer kiểm quyền EXECUTE và xác nhận một request của handler.

**Phương pháp benchmark.** `roster-benchmark.mjs:22–47` gọi handler Node với fetch đếm request HTTP tới PostgREST trên cùng stack local 56321/56322. Trước dùng handler baseline ở bản sao HEAD. Sau dùng handler đã gộp và migration `00900`. Mỗi kích cỡ có 8 lượt tuần tự, bỏ lượt đầu để warm-up. `requestsPerRoster` ghi số call của lượt đầu giữ lại. `medianMs` là trung vị 7 lượt sau làm tròn. `chainsPerSec` là số lượt hoàn thành chia tổng thời gian tuần tự. Phép đo gồm handler và HTTP nội bộ tới PostgREST. Log gốc lưu aggregate dưới đây, từng duration riêng chưa được lưu. Môi trường dùng fixture tổng hợp và không đo đường truyền từ thiết bị thật.

Reviewer có thể dùng lại harness của gói trên stack local dùng riêng có cùng cổng và seed. `$LOCAL_STATUS_JSON` là file tạm riêng chứa output trạng thái local có quyền đọc hạn chế, lưu ngoài gói. `$BASELINE_HANDLER` trỏ đến `handlers.ts` trong bản sao HEAD sạch, cạnh `result-schema.ts` tương ứng. Hai lần chạy chỉ dùng fixture tổng hợp.

```bash
node evidence-logs/roster-benchmark.mjs "$BASELINE_HANDLER" baseline < "$LOCAL_STATUS_JSON"
node evidence-logs/roster-benchmark.mjs "$REVIEW_SOURCE/supabase/functions/station/handlers.ts" batched < "$LOCAL_STATUS_JSON"
```

`roster-before.log:1–3`

```json
{"source":"baseline","fixture":80,"rows":80,"requestsPerRoster":85,"medianMs":57,"maxMs":68,"chainsPerSec":17.31}
{"source":"baseline","fixture":320,"rows":320,"requestsPerRoster":325,"medianMs":219,"maxMs":254,"chainsPerSec":4.49}
{"source":"baseline","fixture":1250,"rows":1000,"requestsPerRoster":1005,"medianMs":856,"maxMs":1040,"chainsPerSec":1.15}
```
`roster-after.log:1–3`

```json
{"source":"batched","fixture":80,"rows":80,"requestsPerRoster":1,"medianMs":5,"maxMs":9,"chainsPerSec":176.32}
{"source":"batched","fixture":320,"rows":320,"requestsPerRoster":1,"medianMs":6,"maxMs":10,"chainsPerSec":153.8}
{"source":"batched","fixture":1250,"rows":1250,"requestsPerRoster":1,"medianMs":16,"maxMs":18,"chainsPerSec":63.17}
```

**Falsifier và giới hạn.** Sai số dòng, trạng thái/cờ, lộ tên dưới 18 hoặc thêm call PostgREST bác bỏ tiêu chí. **INSUFFICIENT EVIDENCE** cho tải đồng thời, SLA, kích cỡ lớp ngoài mẫu và phân phối consent/kết quả dày hơn. `roster-query-plan.log` đo truy vấn đọc trích riêng với fixture nhỏ ở bảng consent/results, chưa đại diện mọi dữ liệu. Nguồn SQL chọn số nhỏ nhất nếu nhiều trạm báo bận cùng một học viên. Ca đó chưa có assertion riêng.

## R12

**Candidate evidence scope.** Báo cáo Post-Audit ghi verification local R12 trên snapshot 40 tệp tới `01900`, bao gồm CSV 1,251 dòng duy nhất qua Auth/PostgREST và test pgTAP/MVCC. Đây là evidence lịch sử cho candidate ấy, không phải regression cho F03 WIP; nghiên cứu vẫn theo gate tắt. Owner manual M12 chưa tự được đánh dấu đạt.

**Final Acceptance Audit.** 01650 thay pagination luyện tập hiện hành bằng snapshot. PostgREST live tái hiện trùng mã khi thêm học viên giữa trang cũ. Snapshot mới trả 1.251 mã duy nhất. Ca overlap giữ roster trước commit rồi đọc kết quả mới sau ghép/thêm/archive. Kết quả 01400 về snapshot nghiên cứu thuộc Final Polish.

**Bổ sung Final Backend Polish · snapshot `cd1f9c9`.** Migration `20261128001400_xuat-nghien-cuu-snapshot.sql` cung cấp snapshot nghiên cứu trong một statement với thời gian UTC, phạm vi, quyền chủ lớp, consent và gate mặc định tắt. Checkpoint ghi 28 ca pgTAP liên quan, 1.004 dòng và ca hai kết nối (1.004 dòng trong snapshot đang mở, 2 ở statement sau commit). CSV luyện tập phân trang theo code học viên; D6 dừng và không tải tệp nếu trang sau lỗi. Luyện tập qua nhiều request vẫn có thể thấy tập dữ liệu thay đổi giữa trang; không khẳng định snapshot consistency cho luồng đó. Các trích dẫn cũ phía dưới là baseline trước 01400.

**CSV đủ trang với phân quyền.** Hàm chung đọc page 1.000 dòng và kiểm lỗi trước khi gộp. Hai RPC xuất giữ kiểm tra chủ lớp và filter consent. Kết quả nghiên cứu được gom theo mã giả danh ngay cả khi hai lượt nằm khác trang.

`web/instructor/js/api-supabase.js:509–524`

```js
const EXPORT_PAGE_SIZE = 1000;

async function readExportRows(makeQuery, errorMessage) {
  const rows = [];
  for (let offset = 0; ; offset += EXPORT_PAGE_SIZE) {
    const query = makeQuery();
    const supportsRange = typeof query?.range === "function";
    const { data, error } = await (supportsRange
      ? query.range(offset, offset + EXPORT_PAGE_SIZE - 1)
      : query);
    assertNoError(error, errorMessage);
    const page = Array.isArray(data) ? data : [];
    rows.push(...page);
    if (!supportsRange || page.length < EXPORT_PAGE_SIZE) return rows;
  }
}
```
`supabase/migrations/20261126000200_rpc-giang-vien.sql:461–476`

```sql
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select c.under18
  into v_under18
  from public.classes c
  where c.id = p_class_id
    and c.instructor_id = v_uid;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  return query
  select
```
`supabase/migrations/20261126000200_rpc-giang-vien.sql:569–592`

```sql
  v_uid uuid := auth.uid();
  v_class_kind text;
begin
  if v_uid is null then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  select c.kind
  into v_class_kind
  from public.classes c
  where c.id = p_class_id
    and c.instructor_id = v_uid;

  if not found then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  if v_class_kind not in ('thi-diem-can-thiep', 'thi-diem-doi-chung') then
    return;
  end if;

  return query
  select
    left(encode(pg_catalog.sha256(convert_to(s.id::text || p_class_id::text, 'UTF8')), 'hex'), 10),
```
`supabase/migrations/20261126000200_rpc-giang-vien.sql:616–625`

```sql
    end
  from public.turn_results tr
  join public.class_sessions cs on cs.id = tr.class_session_id
  join public.students s on s.id = tr.student_id
  where cs.class_id = p_class_id
    and s.class_id = p_class_id
    and s.merged_into is null
    and tr.include_in_research = true
    and public.has_research_consent(s.id) = true
  order by 1 asc, tr.recorded_at asc;
```
`web/instructor/test/be-api-supabase.test.mjs:278–291`

```js
  const api = createSupabaseInstructorApi(client);
  const practiceCsv = await api.exportPracticeCsv(cls.id);
  assert.equal(practiceCsv.rows.length, 1250);
  assert.equal(practiceCsv.rows.at(-1)[1], "HS-1250");
  const researchCsv = await api.exportResearchCsv(cls.id);
  assert.equal(researchCsv.rows.length, 1000);
  assert.deepEqual(researchCsv.rows.at(-1).slice(3, 5), ["70 điểm", "95 điểm"]);
  assert.deepEqual(ranges, [
    ["export_practice_rows", 0, 999],
    ["export_practice_rows", 1000, 1999],
    ["export_research_rows", 0, 999],
    ["export_research_rows", 1000, 1999],
  ]);
});
```
`final-instructor-live.log:1–4`

```text
Đ3A-mini live: mô phỏng mất phản hồi sau commit, dùng lại UUID và ID lớp, một lớp duy nhất
{"method":"exportPracticeCsv","beforeRows":1000,"afterRows":1250,"baselineMs":24,"pagedMs":65}
{"method":"exportResearchCsv","beforeRows":1000,"afterRows":1250,"baselineMs":49,"pagedMs":59}
CSV live: giảng viên khác nhận 42501 cho cả hai RPC
```

**Input và kết quả.** Mock Web có 1.250 practice rows và 1.001 research records, trong đó một participant nằm qua ranh giới trang. Kỳ vọng 1.250 practice rows, 1.000 dòng nghiên cứu đã gom, đủ điểm trước/sau và hai range như assertion. Lệnh `npm --prefix web run test:instructor` đạt 22/22. Smoke PostgREST fixture riêng có 1.250 dòng mỗi loại và tài khoản khác nhận `42501`. Thời gian CSV trong log là hai phép đo một lượt thực hiện khối lượng khác nhau, không dùng để khẳng định cải thiện latency.

**Review và giới hạn.** Reviewer duyệt contract với fixture ổn định đã chạy. Code chuyển lỗi trang thành exception trước khi trả rows. **INSUFFICIENT EVIDENCE** cho ca lỗi ở trang sau, danh sách tất cả lớp vượt 1.000, dữ liệu cập nhật đồng thời và snapshot chung. Mỗi page là một HTTP/RPC nên offset có thể dịch khi dữ liệu thay đổi. Xuất nghiên cứu sắp theo mã giả danh và `recorded_at`, thiếu khóa phân biệt duy nhất cho hai lượt cùng thời điểm của một người. Đây là giới hạn cả với tập dữ liệu đứng yên có các dòng đồng hạng. Mã giả danh không tự chứng minh đã ẩn danh hoàn toàn. Điều kiện snapshot thuộc O07.

## R13

**Bổ sung Final Backend Polish.** Final Polish đã chạy migration replay và regression local. Đ6 còn chờ HTTPS Staging, Auth/SMTP, rollback/restore dữ liệu, hai thiết bị thật, chính sách quyền riêng tư và cố vấn y khoa.

**Staging và Pilot cần bộ bằng chứng riêng.** Mục tiêu gồm Staging HTTPS cô lập, Auth/SMTP thật, migration–Edge–PWA tương thích, restore/rollback, iOS Safari và Android Chrome thật, cùng phê duyệt consent và y khoa.

`docs/plans/2026-11-27-backend-d6-staging-pilot.md:1–12`

```md
# Đ6 · Kế hoạch kiểm chứng Staging và Pilot

Trạng thái `PLANNED`. Áp dụng sau khi Owner nghiệm thu các batch backend local và duyệt mở môi trường Staging. Bằng chứng lịch sử nằm ở [Engineering Progress Checkpoint](../2026-11-27-backend-autonomous-checkpoint.md).

| Mốc | Việc cần thực hiện | Điều kiện đạt |
|---|---|---|
| 1 · Bàn giao release | Đối chiếu hash source, manifest PWA, thứ tự migrations và hợp đồng RPC. Chuẩn bị backup, diễn tập restore trên DB thử nghiệm và ghi cách quay lại phiên bản Web/Edge tương thích nếu rollout lỗi. | Có bản restore kiểm chứng và phương án quay lui cho migration tiến. |
| 2 · Staging tách biệt | Theo `OPS-01/02/03`, thiết lập Supabase Staging, HTTPS, quản lý secret phía server, signup theo phạm vi giảng viên và SMTP. Triển khai migration trước Edge và Web/PWA theo thứ tự tương thích. Dùng dữ liệu tổng hợp. | Kiểm tra migration ledger, quyền API, RLS, Edge và Auth qua HTTPS. Khôi phục mật khẩu chạy bằng tài khoản thử. |
| 3 · Kịch bản lớp | Trên iOS Safari và Android Chrome, tạo và retry lớp, mở/đổi QR, ghi kết quả, đóng buổi, ngắt mạng và reload cùng phiên, xem queue chờ, xuất CSV lớn, cấp và rút phiếu theo baseline kiểm thử. | UUID, học viên và buổi gốc được bảo toàn. Phân tách dữ liệu luyện tập/nghiên cứu theo chính sách được duyệt. Lưu kết quả đo và bằng chứng thao tác. |
| 4 · Sẵn sàng thí điểm | Owner và nhóm nghiên cứu chốt `POL-01`, retention, phiếu lớp dưới 18 và đối soát các lượt nằm ngoài phiên đang mở. Cố vấn y tế và Han chốt `MED-01` cùng đánh giá Vision trên thiết bị. | Owner duyệt mở Pilot sau các cổng chuyên môn, quyền riêng tư và kiểm chứng thiết bị. |

Theo dõi lỗi RPC/Edge, tỉ lệ gửi lại, số lượt cần đối soát và thời gian phản hồi roster/CSV bằng số liệu tổng hợp. Hạn chế log ở mã lỗi và ID kỹ thuật cần truy vết. Tài liệu nghiệm thu theo [Definition of Done](../../engineering/DEFINITION_OF_DONE.md).
```

**Expected và actual.** Evidence hiện có là replay schema sạch và live local. Docker báo exit 125 khi mở stack đầy đủ thứ tư, nên replay dùng DB sạch trong Docker hiện tại. Ba log Node ghi 95/95 App, 22/22 Instructor và 14/14 Vision, cùng log pgTAP 216 và khóa 16. Bản sao patch/tar Cloud diễn tập khôi phục mã, chưa phải bài restore DB Staging. Ca Edge có nhánh Auth/RPC tùy điều kiện như R07. Chưa có lệnh hoặc log triển khai Staging trong phạm vi hồ sơ.

**INSUFFICIENT EVIDENCE.** Ghi `DEFER` cho readiness khi chưa có evidence trên cùng release đã triển khai Staging. Quan sát HTTPS, runbook restore đã chạy, ma trận thiết bị và phân quyền thật mới có thể chuyển gate. Các test bám UI trong tài liệu manual hỗ trợ nghiệm thu local và thu bằng chứng nghiệm thu ở tầng phù hợp.
