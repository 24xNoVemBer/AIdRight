begin;
select plan(11);
insert into auth.users (id,aud,role,email) values
 ('e0800000-0000-4000-8000-000000000011','authenticated','authenticated','f08-owner@aidright.test'),
 ('e0800000-0000-4000-8000-000000000012','authenticated','authenticated','f08-other@aidright.test');
insert into public.orgs (id,name) values ('e0800000-0000-4000-8000-000000000001','Synthetic');
insert into public.instructors (id,org_id,display_name) values
 ('e0800000-0000-4000-8000-000000000011','e0800000-0000-4000-8000-000000000001','Owner'),
 ('e0800000-0000-4000-8000-000000000012','e0800000-0000-4000-8000-000000000001','Other');
insert into public.classes (id,instructor_id,name,kind,under18) values
 ('e0800000-0000-4000-8000-000000000021','e0800000-0000-4000-8000-000000000011','Synthetic','thuong',true),
 ('e0800000-0000-4000-8000-000000000022','e0800000-0000-4000-8000-000000000011','Empty','thuong',false);
insert into public.students (id,class_id,code) select
 ('e0800000-0000-4000-8001-' || lpad(n::text,12,'0'))::uuid,'e0800000-0000-4000-8000-000000000021','S-' || lpad(n::text,4,'0') from generate_series(1,1250) n;
insert into public.class_sessions (id,class_id,kind) values ('e0800000-0000-4000-8000-000000000031','e0800000-0000-4000-8000-000000000021','tap');
insert into public.turn_results (id,class_session_id,student_id,module,level,outcome,recorded_at,payload) values
 ('e0800000-0000-4000-8000-000000000061','e0800000-0000-4000-8000-000000000031','e0800000-0000-4000-8001-000000000001','cpr',1,'pass','2026-11-28T10:00:00Z','{"dangerErrors":[{"label":"first"}]}'),
 ('e0800000-0000-4000-8000-000000000062','e0800000-0000-4000-8000-000000000031','e0800000-0000-4000-8001-000000000001','cpr',1,'pass','2026-11-28T10:00:00Z','{"dangerErrors":[{"label":"second"}]}');
select ok(not has_function_privilege('anon','public.export_practice_snapshot(uuid)','execute'),'anon denied');
select ok(has_function_privilege('authenticated','public.export_practice_snapshot(uuid)','execute'),'authenticated may invoke');
select is((select provolatile::text from pg_proc where oid='public.export_practice_rows(uuid)'::regprocedure),'s','legacy rows stable');
set local role authenticated;
set local request.jwt.claim.sub = 'e0800000-0000-4000-8000-000000000011';
create temporary table snap as select public.export_practice_snapshot('e0800000-0000-4000-8000-000000000021') as value;
select is((select jsonb_array_length(value->'rows') from snap),1250,'all rows included');
select is((select value->>'class_name' from snap),'Synthetic','metadata included');
select is((select value->'rows'->0->>'code' from snap),'S-0001','sorted first');
select is((select value->'rows'->1249->>'code' from snap),'S-1250','sorted last');
select is((select value->'rows'->0->>'main_errors' from snap),'first','UUID resolves tied results');
select ok((select not exists(select 1 from jsonb_array_elements(value->'rows') r where r->'display_name' <> 'null'::jsonb) from snap),'underage names absent');
select is(jsonb_array_length(public.export_practice_snapshot('e0800000-0000-4000-8000-000000000022')->'rows'),0,'empty class');
set local request.jwt.claim.sub = 'e0800000-0000-4000-8000-000000000012';
select throws_ok($$select public.export_practice_snapshot('e0800000-0000-4000-8000-000000000021')$$,'42501','not_owner','other owner denied');
select * from finish();
rollback;
