begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(16);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', '{"full_name": "Garden Owner"}'),
  ('00000000-0000-0000-0000-0000000000e2', '{"full_name": "Friend"}'),
  ('00000000-0000-0000-0000-0000000000e3', '{}'),
  ('00000000-0000-0000-0000-0000000000e4', '{"full_name": "Second Owner"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000e1', 'Quiet Garden', '2020-01-01', 'year'),
  ('00000000-0000-0000-0000-0000000000e1', 'Busy Garden', '2020-01-01', 'year');
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e4';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e4", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000e4', 'New Garden', '2020-01-01', 'year'),
  ('00000000-0000-0000-0000-0000000000e4', 'Draft Garden', '2020-01-01', 'year');
reset role;

update public.memorials set status = 'published', published_at = now() - interval '90 days'
  where full_name in ('Quiet Garden', 'Busy Garden');
update public.memorials set status = 'published', published_at = now() - interval '3 days'
  where full_name = 'New Garden';
update public.memorials set published_at = now() - interval '200 days'
  where status = 'published' and full_name not in ('Quiet Garden', 'Busy Garden', 'New Garden');

create temp table ids on commit drop as
  select
    (select id from public.memorials where full_name = 'Quiet Garden') as quiet,
    (select id from public.memorials where full_name = 'Busy Garden') as busy,
    (select id from public.memorials where full_name = 'New Garden') as fresh,
    (select id from public.memorials where full_name = 'Draft Garden') as draft;
grant select on ids to authenticated, anon;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated", "is_anonymous": false}';
select lives_ok(
  $$ insert into public.favorites (user_id, memorial_id) values ('00000000-0000-0000-0000-0000000000e2', (select quiet from ids)) $$,
  'a signed-in person favorites a shared garden'
);
select lives_ok(
  $$ insert into public.favorites (user_id, memorial_id) values ('00000000-0000-0000-0000-0000000000e2', (select fresh from ids)) $$,
  'and another'
);
select throws_ok(
  $$ insert into public.favorites (user_id, memorial_id) values ('00000000-0000-0000-0000-0000000000e2', (select draft from ids)) $$,
  '42501', null, 'drafts cannot be favorited'
);
select throws_ok(
  $$ insert into public.favorites (user_id, memorial_id) values ('00000000-0000-0000-0000-0000000000e1', (select busy from ids)) $$,
  '42501', null, 'nobody favorites for someone else'
);
select is(
  (select array_agg(full_name) from public.my_favorites()),
  array['New Garden', 'Quiet Garden']::text[],
  'my favorites list newest first'
);
select is(
  (select count(*)::integer from public.favorites where memorial_id = (select fresh from ids)),
  1,
  'people see their own favorites'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "is_anonymous": false}';
select is((select count(*)::integer from public.favorites), 0, 'nobody sees other people''s favorites');
select is((select count(*)::integer from public.my_favorites()), 0, 'and their list is their own');
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e3';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e3", "role": "authenticated", "is_anonymous": true}';
select throws_ok(
  $$ insert into public.favorites (user_id, memorial_id) values ('00000000-0000-0000-0000-0000000000e3', (select quiet from ids)) $$,
  '42501', null, 'visitors who have not signed in cannot favorite'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated", "is_anonymous": false}';
delete from public.favorites where memorial_id = (select fresh from ids);
select is((select count(*)::integer from public.my_favorites()), 1, 'people remove a favorite');
reset role;

update public.memorials set status = 'hidden' where id = (select quiet from ids);
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated", "is_anonymous": false}';
select is((select count(*)::integer from public.my_favorites()), 0, 'hidden gardens drop out of favorites');
reset role;
update public.memorials set status = 'published' where id = (select quiet from ids);

insert into public.favorites (user_id, memorial_id)
  select '00000000-0000-0000-0000-0000000000e4', id from public.memorials where status = 'published';
select throws_ok(
  $$ insert into public.favorites (user_id, memorial_id)
     select '00000000-0000-0000-0000-0000000000e4', gen_random_uuid()
     from generate_series(1, 600) $$,
  'P0001', 'Favorite limit reached', 'favorites stop at 500 per person'
);

delete from public.candles where memorial_id in (select quiet from ids union select busy from ids);
insert into public.candles (memorial_id, lit_by, lit_on, lit_at)
  values ((select busy from ids), '00000000-0000-0000-0000-0000000000e2', current_date, now() - interval '2 days'),
         ((select quiet from ids), '00000000-0000-0000-0000-0000000000e2', current_date - 60, now() - interval '60 days');

set local role anon;
select ok(
  (select quiet from ids) in (select id from public.gardens_needing_love()),
  'a garden untouched for 60 days needs love'
);
select ok(
  (select busy from ids) not in (select id from public.gardens_needing_love()),
  'a garden tended this week does not'
);
select ok(
  (select fresh from ids) not in (select id from public.gardens_needing_love()),
  'nor does a garden shared in the last 30 days'
);
select ok(
  (select count(*) from public.gardens_needing_love(50)) <= 10,
  'at most 10 are shown'
);
reset role;

select * from finish();
rollback;
