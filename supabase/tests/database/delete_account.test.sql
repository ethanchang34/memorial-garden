begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(17);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', '{"full_name": "Leaving Person"}'),
  ('00000000-0000-0000-0000-0000000000e2', '{"full_name": "Staying Person"}'),
  ('00000000-0000-0000-0000-0000000000e3', '{}'),
  ('00000000-0000-0000-0000-0000000000e4', '{"full_name": "Admin Person"}');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000e4';

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000e1', 'Shared By Leaver', '2020-01-01', 'year'),
  ('00000000-0000-0000-0000-0000000000e1', 'Draft By Leaver', '2021-01-01', 'year');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000e2', 'Shared By Stayer', '2019-01-01', 'year');
reset role;
update public.memorials set status = 'published', published_at = now()
  where full_name in ('Shared By Leaver', 'Shared By Stayer');

create temporary table ids as
  select
    (select id from public.memorials where full_name = 'Shared By Leaver') as leaver_shared,
    (select id from public.memorials where full_name = 'Draft By Leaver') as leaver_draft,
    (select id from public.memorials where full_name = 'Shared By Stayer') as stayer_shared;
grant select on ids to anon, authenticated;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "is_anonymous": false}';
insert into public.notes (memorial_id, author_id, body)
  values ((select stayer_shared from ids), '00000000-0000-0000-0000-0000000000e1', 'From the leaver.');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated", "is_anonymous": false}';
insert into public.notes (memorial_id, author_id, body)
  values ((select leaver_shared from ids), '00000000-0000-0000-0000-0000000000e2', 'From the stayer.');
reset role;
insert into public.flowers (memorial_id, placed_by, flower_type, placed_on, message) values
  ((select stayer_shared from ids), '00000000-0000-0000-0000-0000000000e1', 'rose', current_date, 'Thinking of you');
insert into public.candles (memorial_id, lit_by, lit_on) values
  ((select stayer_shared from ids), '00000000-0000-0000-0000-0000000000e1', current_date);
insert into public.reports (reporter_id, target_type, target_id, reason) values
  ('00000000-0000-0000-0000-0000000000e1', 'note',
   (select id from public.notes where body = 'From the stayer.'), 'spam');

select ok(
  has_function_privilege('authenticated', 'public.delete_my_account()', 'execute'),
  'signed-in users can call delete_my_account'
);
select ok(
  not has_function_privilege('anon', 'public.delete_my_account()', 'execute'),
  'signed-out visitors cannot call delete_my_account'
);

set local role anon;
select throws_ok(
  $$ select public.delete_my_account() $$,
  '42501',
  null,
  'signed out, there is no account to delete'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e4';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e4", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.delete_my_account() $$,
  '42501',
  'Admins remove their admin role before deleting their account',
  'an admin cannot delete their account by accident'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "is_anonymous": false}';
select lives_ok($$ select public.delete_my_account() $$, 'a person deletes their own account');
reset role;

select is(
  (select count(*)::int from auth.users where id = '00000000-0000-0000-0000-0000000000e1'),
  0,
  'the sign-in account is gone'
);
select is(
  (select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-0000000000e1'),
  0,
  'the profile is gone'
);
select is(
  (select count(*)::int from public.notes where body = 'From the leaver.'),
  0,
  'their notes are gone'
);
select is(
  (select owner_id from public.memorials where id = (select leaver_shared from ids)),
  null,
  'their shared memorial stays up without an owner'
);
select is(
  (select count(*)::int from public.memorials where id = (select leaver_draft from ids)),
  0,
  'their draft is deleted'
);
select is(
  (select count(*)::int from public.notes where body = 'From the stayer.'),
  1,
  'other people''s notes on their memorial stay'
);
select is(
  (select message from public.flowers where memorial_id = (select stayer_shared from ids)),
  null,
  'their flower stays in the vase without its message'
);
select is(
  (select placed_by from public.flowers where memorial_id = (select stayer_shared from ids)),
  null,
  'the flower no longer points to them'
);
select is(
  (select count(*)::int from public.candles where memorial_id = (select stayer_shared from ids) and lit_by is null),
  1,
  'their candle keeps burning without a name'
);
select is(
  (select reporter_id from public.reports where reason = 'spam'),
  null,
  'their report stays for the admins without their name'
);
select is(
  (select count(*)::int from auth.users where id = '00000000-0000-0000-0000-0000000000e2'),
  1,
  'other accounts are untouched'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e3';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e3", "role": "authenticated", "is_anonymous": true}';
select lives_ok($$ select public.delete_my_account() $$, 'an anonymous visitor can delete their visitor account');
reset role;

select * from finish();
rollback;
