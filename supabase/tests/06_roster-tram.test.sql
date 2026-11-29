begin;

select plan(8);

insert into public.classes (id, instructor_id, name, under18, station_count)
values ('ad600000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Roster mẫu', true, 2);

insert into public.class_sessions (id, class_id, kind, status)
values ('ad600000-0000-4000-8000-000000000002', 'ad600000-0000-4000-8000-000000000001', 'tap', 'dang-dien-ra');

insert into public.students (class_id, code, is_temp)
select 'ad600000-0000-4000-8000-000000000001', 'HS-' || lpad(n::text, 4, '0'), n = 1251
from generate_series(1, 1251) n;

update public.students s
set merged_into = target.id
from public.students target
where s.class_id = 'ad600000-0000-4000-8000-000000000001' and s.code = 'HS-1251'
  and target.class_id = s.class_id and target.code = 'HS-0001';

insert into public.consents (student_id, school_on, parent_on, withdrawn_at)
select id, current_date, current_date, case when code = 'HS-0002' then now() end
from public.students
where class_id = 'ad600000-0000-4000-8000-000000000001' and code in ('HS-0001', 'HS-0002');

insert into public.turn_results (class_session_id, student_id, module, level, outcome)
select 'ad600000-0000-4000-8000-000000000002', id, 'cpr', 1, 'pass'
from public.students
where class_id = 'ad600000-0000-4000-8000-000000000001' and code = 'HS-0001';

insert into public.stations (class_session_id, number, token_hash, current_student_id, last_seen_at)
select 'ad600000-0000-4000-8000-000000000002', station.number, station.hash,
       case when station.number > 1 then s.id end,
       case when station.number > 1 then statement_timestamp() end
from (values (1, 'roster-test-hash'), (2, 'roster-other-hash')) station(number, hash)
cross join public.students s
where s.class_id = 'ad600000-0000-4000-8000-000000000001' and s.code = 'HS-0001';

select ok(
  not has_function_privilege('anon', 'public.station_roster_view(text)', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.station_roster_view(text)', 'EXECUTE')
  and has_function_privilege('service_role', 'public.station_roster_view(text)', 'EXECUTE'),
  'chỉ service_role gọi được roster RPC trong nhóm vai trò API'
);

create temp table _roster_result (payload jsonb);
grant select, insert on _roster_result to service_role;

set local role service_role;
insert into _roster_result select public.station_roster_view('roster-test-hash');
select is(public.station_roster_view('roster-unknown-hash'), null::jsonb, 'token không có không trả roster');
reset role;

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

select * from finish();
rollback;
