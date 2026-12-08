begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(5);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000d1', '{"full_name": "Owner One"}'),
  ('00000000-0000-0000-0000-0000000000d2', '{"full_name": "Owner Two"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000d1', 'Tended Today', '2020-01-01', 'year'),
  ('00000000-0000-0000-0000-0000000000d1', 'Tended Long Ago', '2019-01-01', 'year');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d2", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000d2', 'Never Tended', '2018-01-01', 'year'),
  ('00000000-0000-0000-0000-0000000000d2', 'Draft Tended', '2017-01-01', 'year');
reset role;
update public.memorials set status = 'published', published_at = now() where full_name <> 'Draft Tended';

insert into public.candles (memorial_id, lit_by, lit_on, lit_at)
  select id, '00000000-0000-0000-0000-0000000000d2', current_date, now()
  from public.memorials where full_name in ('Tended Today', 'Draft Tended');
insert into public.flowers (memorial_id, placed_by, flower_type, placed_on, placed_at)
  select id, '00000000-0000-0000-0000-0000000000d2', 'rose', current_date - 20, now() - interval '20 days'
  from public.memorials where full_name = 'Tended Long Ago';

select ok(
  has_function_privilege('anon', 'public.recently_tended(integer)', 'execute'),
  'anyone can see recently tended gardens'
);

set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{"role": "anon"}';
select is(
  array(select full_name from public.recently_tended(6)),
  array['Tended Today'],
  'only shared gardens tended in the last 7 days'
);
select is(
  (select count(*)::int from public.recently_tended(6) where full_name = 'Draft Tended'),
  0,
  'drafts never show, however active'
);
select is(
  (select count(*)::int from public.recently_tended(500)),
  1,
  'asking for too many is capped'
);
reset role;
select ok(
  not has_table_privilege('anon', 'public.candles', 'select'),
  'visitors still cannot read individual candles'
);

select * from finish();
rollback;
