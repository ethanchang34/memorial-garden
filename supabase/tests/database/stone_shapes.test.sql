begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(10);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f1', '{"full_name": "Stone Owner"}'),
  ('00000000-0000-0000-0000-0000000000f2', '{"full_name": "Stone Visitor"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000f1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000f1', 'Stone Garden', '2020-01-01', 'year');
select is(
  (select stone_shape from public.memorials where full_name = 'Stone Garden'),
  'arch',
  'every garden starts with the arch stone'
);
select is(
  (select stone_carving from public.memorials where full_name = 'Stone Garden'),
  'wreath',
  'and the wreath carving'
);
update public.memorials set stone_shape = 'pillar', stone_carving = 'lotus'
  where full_name = 'Stone Garden';
select is(
  (select stone_shape || '/' || stone_carving from public.memorials where full_name = 'Stone Garden'),
  'pillar/lotus',
  'the owner can choose a shape and a carving'
);
update public.memorials set stone_carving = 'om' where full_name = 'Stone Garden';
select is(
  (select stone_carving from public.memorials where full_name = 'Stone Garden'),
  'om',
  'the owner can choose the Om carving'
);
update public.memorials set stone_shape = 'celtic', stone_carving = 'none'
  where full_name = 'Stone Garden';
select is(
  (select stone_shape || '/' || stone_carving from public.memorials where full_name = 'Stone Garden'),
  'celtic/none',
  'the owner can choose the Celtic cross with no carving'
);
select throws_ok(
  $$ update public.memorials set stone_shape = 'boulder' where full_name = 'Stone Garden' $$,
  '23514', null, 'only known shapes are allowed'
);
select throws_ok(
  $$ update public.memorials set stone_shape = 'heart' where full_name = 'Stone Garden' $$,
  '23514', null, 'dropped shapes are not allowed'
);
select throws_ok(
  $$ update public.memorials set stone_carving = 'skull' where full_name = 'Stone Garden' $$,
  '23514', null, 'only known carvings are allowed'
);
reset role;
update public.memorials set status = 'published', published_at = now() where full_name = 'Stone Garden';

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000f2", "role": "authenticated", "is_anonymous": false}';
update public.memorials set stone_shape = 'arch', stone_carving = 'cross' where full_name = 'Stone Garden';
select is(
  (select stone_shape || '/' || stone_carving from public.memorials where full_name = 'Stone Garden'),
  'celtic/none',
  'visitors cannot change the stone'
);
reset role;

set local role anon;
select is(
  (select stone_shape from public.search_memorials('stone garden') limit 1),
  'celtic',
  'search results include the stone shape'
);
reset role;

select * from finish();
rollback;
