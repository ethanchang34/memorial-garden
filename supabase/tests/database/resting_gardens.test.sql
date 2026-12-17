begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(17);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a7', '{"full_name": "Owen Owner"}'),
  ('00000000-0000-0000-0000-0000000000a8', '{"full_name": "Vera Visitor"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a7';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a7", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000a7', 'Resting Rose', '2024-01-01', 'year'),
         ('00000000-0000-0000-0000-0000000000a7', 'Still Draft', '2023-01-01', 'year');
reset role;
update public.memorials set status = 'published', published_at = now() where full_name = 'Resting Rose';

create temporary table ids as
  select
    (select id from public.memorials where full_name = 'Resting Rose') as rose,
    (select slug from public.memorials where full_name = 'Resting Rose') as rose_slug,
    (select id from public.memorials where full_name = 'Still Draft') as draft;
grant select on ids to anon, authenticated;

select ok(
  has_function_privilege('authenticated', 'public.set_memorial_resting(uuid, boolean)', 'execute')
    and not has_function_privilege('anon', 'public.set_memorial_resting(uuid, boolean)', 'execute'),
  'only signed-in users can rest a garden'
);
select ok(
  has_function_privilege('anon', 'public.memorial_is_resting(text)', 'execute'),
  'visitors can ask whether a garden is resting'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a8';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a8", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.set_memorial_resting((select rose from ids), true) $$,
  'P0002', 'Memorial not found', 'someone else cannot rest your garden'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a7';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a7", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.set_memorial_resting((select draft from ids), true) $$,
  '22023', 'Only shared gardens can rest', 'a draft cannot rest'
);
select is(public.set_memorial_resting((select rose from ids), true), 'hidden', 'the owner rests the garden');
select is(public.set_memorial_resting((select rose from ids), true), 'hidden', 'resting twice changes nothing');
reset role;

set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '';
select is((select count(*)::int from public.memorials where id = (select rose from ids)), 0, 'visitors cannot read a resting garden');
select is(public.memorial_is_resting((select rose_slug from ids)), true, 'visitors learn the garden is resting');
select is(public.memorial_is_resting('no-such-garden'), false, 'an unknown slug is not resting');
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a7';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a7", "role": "authenticated", "is_anonymous": false}';
select is((select count(*)::int from public.memorials where id = (select rose from ids)), 1, 'the owner still sees it');
select lives_ok(
  $$ update public.memorials set epitaph = 'Resting a while' where id = (select rose from ids) $$,
  'the owner can still edit it'
);
select lives_ok(
  $$ insert into public.notes (memorial_id, author_id, body)
     values ((select rose from ids), '00000000-0000-0000-0000-0000000000a7', 'Still here') $$,
  'the owner can still write a note'
);
select is((select lit_count from public.candle_state((select rose from ids))), 0, 'the owner still sees the candles');
reset role;

select is((select epitaph from public.memorials where id = (select rose from ids)), 'Resting a while', 'the edit was saved');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a8';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a8", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ insert into public.notes (memorial_id, author_id, body)
     values ((select rose from ids), '00000000-0000-0000-0000-0000000000a8', 'Hello') $$,
  null, null, 'visitors cannot write notes while it rests'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a7';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a7", "role": "authenticated", "is_anonymous": false}';
select is(public.set_memorial_resting((select rose from ids), false), 'published', 'the owner shares it again for free');
reset role;

set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '';
select is((select count(*)::int from public.memorials where id = (select rose from ids)), 1, 'visitors can read it again');
reset role;

select * from finish();
rollback;
