begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(30);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', '{"full_name": "Garden Owner"}'),
  ('00000000-0000-0000-0000-0000000000e2', '{"full_name": "Note Writer"}'),
  ('00000000-0000-0000-0000-0000000000e3', '{"full_name": "Reporter"}'),
  ('00000000-0000-0000-0000-0000000000e4', '{"full_name": "Site Admin"}'),
  ('00000000-0000-0000-0000-0000000000e5', '{"full_name": "Quiet Person"}');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000e4';
update public.profiles set display_name = 'Rude Name' where id = '00000000-0000-0000-0000-0000000000e2';

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000e1', 'Shared Person', '2020-01-01', 'year'),
  ('00000000-0000-0000-0000-0000000000e1', 'Draft Person', '2020-01-01', 'year');
reset role;
update public.memorials set id = '00000000-0000-4000-a000-0000000000e1' where full_name = 'Shared Person';
update public.memorials set id = '00000000-0000-4000-a000-0000000000e2' where full_name = 'Draft Person';
update public.memorials set status = 'published', published_at = now()
  where id = '00000000-0000-4000-a000-0000000000e1';
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated", "is_anonymous": false}';
insert into public.notes (memorial_id, author_id, body)
  values ('00000000-0000-4000-a000-0000000000e1', '00000000-0000-0000-0000-0000000000e2', 'A note');
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.report_content('memorial', '00000000-0000-4000-a000-0000000000e1', 'spam') $$,
  'P0002', 'Memorial not found', 'owners cannot report their own garden'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.report_content('profile', '00000000-0000-0000-0000-0000000000e2', 'hurtful') $$,
  'P0002', 'Name not found', 'people cannot report their own name'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e3';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e3", "role": "authenticated", "is_anonymous": false}';
select lives_ok(
  $$ select public.report_content('memorial', '00000000-0000-4000-a000-0000000000e1', 'fake', 'This person is my neighbour and alive') $$,
  'a visitor reports a garden as fake'
);
select throws_ok(
  $$ select public.report_content('memorial', '00000000-0000-4000-a000-0000000000e1', 'spam') $$,
  'P0001', 'Already reported', 'one report per person per garden'
);
select throws_ok(
  $$ select public.report_content('memorial', '00000000-0000-4000-a000-0000000000e2', 'spam') $$,
  'P0002', 'Memorial not found', 'drafts cannot be reported'
);
select throws_ok(
  $$ select public.report_content('memorial', '00000000-0000-4000-a000-0000000000e1', 'not_about') $$,
  '22023', 'Unknown reason', '"not about this person" is only for notes and media'
);
select lives_ok(
  $$ select public.report_content('profile', '00000000-0000-0000-0000-0000000000e2', 'hurtful') $$,
  'a visitor reports a name shown on a note'
);
select throws_ok(
  $$ select public.report_content('profile', '00000000-0000-0000-0000-0000000000e5', 'hurtful') $$,
  'P0002', 'Name not found', 'names that are not shown anywhere cannot be reported'
);
select throws_ok(
  $$ select public.report_content('note', (select id from public.notes limit 1), 'fake') $$,
  '22023', 'Unknown reason', '"fake" is only for gardens'
);
select throws_ok(
  $$ select * from public.admin_memorial_report_queue() $$,
  '42501', 'Admins only', 'only admins see reported gardens'
);
select throws_ok(
  $$ select * from public.admin_name_report_queue() $$,
  '42501', 'Admins only', 'only admins see reported names'
);
select throws_ok(
  $$ select public.admin_resolve_name_reports('00000000-0000-0000-0000-0000000000e2', 'remove', 'x') $$,
  '42501', 'Admins only', 'only admins reset names'
);
select throws_ok(
  $$ select public.admin_resolve_memorial_reports('00000000-0000-4000-a000-0000000000e1', 'remove', 'x') $$,
  '42501', 'Admins only', 'only admins take gardens down'
);
reset role;

select throws_ok(
  $$ select * from public.admin_name_report_queue() $$,
  '42501', 'Admins only', 'the queue needs a signed-in admin'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e4';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e4", "role": "authenticated", "is_anonymous": false}';
select is(
  (select array_agg(memorial_name || ':' || report_count || ':' || array_to_string(reasons, ',')) from public.admin_memorial_report_queue()),
  array['Shared Person:1:fake'],
  'admins see the reported garden with its reason'
);
select is(
  (select owner_name from public.admin_memorial_report_queue()),
  'Garden O.',
  'the queue shows who made the garden'
);
select is(
  (select array_agg(display_name || ':' || report_count) from public.admin_name_report_queue()),
  array['Rude Name:1'],
  'admins see the reported name'
);
select throws_ok(
  $$ select public.admin_resolve_name_reports('00000000-0000-0000-0000-0000000000e2', 'remove', '  ') $$,
  '22023', 'Give a reason', 'a reason is required'
);
select is(
  public.admin_resolve_name_reports('00000000-0000-0000-0000-0000000000e2', 'remove', 'Slur in the name'),
  1,
  'resetting a name resolves its report'
);
reset role;
select is(
  (select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000e2'),
  'Member',
  'the name is reset to Member'
);
select is(
  (select status from public.profiles where id = '00000000-0000-0000-0000-0000000000e2'),
  'active',
  'resetting alone does not suspend'
);
select is(
  (select count(*)::int from public.display_name_changes where profile_id = '00000000-0000-0000-0000-0000000000e2'),
  0,
  'an admin reset does not use up the person''s name changes'
);
select is(
  (select array_agg(action order by created_at, action) from public.admin_actions where target_id = '00000000-0000-0000-0000-0000000000e2'),
  array['reset_display_name', 'resolve_reports'],
  'the reset is logged'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e4';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e4", "role": "authenticated", "is_anonymous": false}';
select is(
  public.admin_resolve_memorial_reports('00000000-0000-4000-a000-0000000000e1', 'remove_and_suspend', 'Fake garden about a living person'),
  1,
  'taking a garden down resolves its report'
);
select is(
  (select count(*)::int from public.admin_memorial_report_queue()),
  0,
  'the garden leaves the queue'
);
reset role;
select is(
  (select status from public.memorials where id = '00000000-0000-4000-a000-0000000000e1'),
  'removed',
  'the garden is removed'
);
select is(
  (select status from public.profiles where id = '00000000-0000-0000-0000-0000000000e1'),
  'suspended',
  'and its owner is suspended'
);

set local role anon;
select is(
  (select count(*)::int from public.memorials where id = '00000000-0000-4000-a000-0000000000e1'),
  0,
  'visitors no longer see a removed garden'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
select is(
  (select status from public.memorials where id = '00000000-0000-4000-a000-0000000000e1'),
  'removed',
  'the owner still sees it, marked removed'
);
select throws_ok(
  $$ update public.memorials set status = 'published' where id = '00000000-0000-4000-a000-0000000000e1' $$,
  '42501',
  null,
  'the owner cannot put a removed garden back up'
);
reset role;

select * from finish();
rollback;
