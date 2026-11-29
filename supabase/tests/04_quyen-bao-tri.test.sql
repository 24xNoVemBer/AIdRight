begin;

select plan(4);

create temp table _business_tables (table_id regclass primary key);
insert into _business_tables values
  ('public.orgs'), ('public.instructors'), ('public.classes'), ('public.students'),
  ('public.class_sessions'), ('public.stations'), ('public.turn_results'), ('public.consents');

select is(
  (select count(*) from _business_tables where has_table_privilege('anon', table_id, 'MAINTAIN')),
  0::bigint, 'anon không có quyền MAINTAIN trên tám bảng nghiệp vụ'
);

select is(
  (select count(*) from _business_tables where has_table_privilege('authenticated', table_id, 'MAINTAIN')),
  0::bigint, 'authenticated không có quyền MAINTAIN trên tám bảng nghiệp vụ'
);

select is(
  (select count(*) from _business_tables b join pg_catalog.pg_class c on c.oid = b.table_id
   cross join lateral pg_catalog.aclexplode(coalesce(c.relacl, pg_catalog.acldefault('r', c.relowner))) a
   where a.grantee = 0 and a.privilege_type = 'MAINTAIN'),
  0::bigint, 'PUBLIC không được cấp MAINTAIN trên tám bảng nghiệp vụ'
);

select is(
  (select count(*) from _business_tables where has_table_privilege('service_role', table_id, 'MAINTAIN')),
  8::bigint, 'service_role giữ quyền MAINTAIN hiện có'
);

select * from finish();
rollback;
