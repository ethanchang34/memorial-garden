begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(9);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f8', '{"full_name": "Search Owner"}'),
  ('00000000-0000-0000-0000-0000000000f9', '{"full_name": "Second Owner"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f8';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000f8", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000f8', 'Rosa Martínez', '2024-01-01', 'year'),
  ('00000000-0000-0000-0000-0000000000f8', 'Rosalind Grey', '2010-01-01', 'year');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f9';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000f9", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000f9', 'Private Rosa', '2020-01-01', 'year'),
  ('00000000-0000-0000-0000-0000000000f9', 'Joe 100%_Sure', '2019-01-01', 'year');
reset role;
update public.memorials set status = 'published', published_at = now()
  where full_name in ('Rosa Martínez', 'Rosalind Grey', 'Joe 100%_Sure');

select ok(
  has_function_privilege('anon', 'public.search_memorials(text)', 'execute'),
  'signed-out visitors can search'
);

set local role anon;
select is(
  array(select full_name from public.search_memorials('rosa')),
  array['Rosa Martínez', 'Rosalind Grey'],
  'a name search finds shared gardens, best match first'
);
select is(
  array(select full_name from public.search_memorials('martinez')),
  array['Rosa Martínez'],
  'accents don''t matter'
);
select is(
  array(select full_name from public.search_memorials('  ROSA MARTINEZ ')),
  array['Rosa Martínez'],
  'case and spaces don''t matter'
);
select is(
  array(select full_name from public.search_memorials('Martnez')),
  array['Rosa Martínez'],
  'a small typo still finds the garden'
);
select is(
  (select count(*)::int from public.search_memorials('private')),
  0,
  'drafts never show in search'
);
select is(
  (select count(*)::int from public.search_memorials('r')),
  0,
  'a one-letter search returns nothing'
);
select is(
  array(select full_name from public.search_memorials('%')),
  array[]::text[],
  'a percent sign is matched literally'
);
select is(
  array(select full_name from public.search_memorials('100%_')),
  array['Joe 100%_Sure'],
  'wildcard characters in a name can still be searched'
);
reset role;

select * from finish();
rollback;
