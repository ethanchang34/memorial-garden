begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(12);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.display_name_changes'::regclass),
  'display_name_changes has row level security'
);
select ok(
  not has_table_privilege('authenticated', 'public.display_name_changes', 'select,insert,update,delete'),
  'signed-in users cannot touch the change log'
);
select ok(
  not has_table_privilege('anon', 'public.display_name_changes', 'select,insert,update,delete'),
  'visitors cannot touch the change log'
);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', '{"full_name": "Pat Lee"}'),
  ('00000000-0000-0000-0000-0000000000c2', '{"full_name": "Sam Ng"}');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000c2';

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';

select lives_ok($q$update public.profiles set display_name = 'Pat One'$q$, 'first change');
select lives_ok($q$update public.profiles set display_name = 'Pat Two'$q$, 'second change');
select lives_ok($q$update public.profiles set display_name = 'Pat Three'$q$, 'third change');
select lives_ok($q$update public.profiles set display_name = 'Pat Four'$q$, 'fourth change');
select lives_ok($q$update public.profiles set display_name = 'Pat Five'$q$, 'fifth change');
select throws_ok(
  $q$update public.profiles set display_name = 'Pat Six'$q$,
  'P0001',
  'Display name changed too often',
  'a sixth change in a day is refused'
);
select lives_ok(
  $q$update public.profiles set display_name = 'Pat Five', locale = 'en'$q$,
  'saving the same name again does not count'
);

reset role;
update public.display_name_changes
set changed_at = now() - interval '25 hours'
where profile_id = '00000000-0000-0000-0000-0000000000c1'
  and id = (select min(id) from public.display_name_changes where profile_id = '00000000-0000-0000-0000-0000000000c1');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select lives_ok($q$update public.profiles set display_name = 'Pat Six'$q$, 'a change frees up after a day');

reset role;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
select lives_ok(
  $q$update public.profiles set display_name = 'Member' where id = '00000000-0000-0000-0000-0000000000c1'$q$,
  'changes made by someone else, like an admin reset, are not limited'
);

select * from finish();
rollback;
