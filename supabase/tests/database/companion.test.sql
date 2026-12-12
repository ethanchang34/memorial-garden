begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(13);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c7', '{"full_name": "Garden Owner"}'),
  ('00000000-0000-0000-0000-0000000000c8', '{"full_name": "Visitor"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c7';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c7", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000c7', 'Companion Garden', '2020-01-01', 'year');
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'cat_calico',
  'every garden starts with the calico cat'
);
update public.memorials set companion = 'bird_sparrow' where full_name = 'Companion Garden';
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'bird_sparrow',
  'the owner can choose the sparrow'
);
update public.memorials set companion = 'dog_corgi' where full_name = 'Companion Garden';
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'dog_corgi',
  'the owner can choose the corgi'
);
update public.memorials set companion = 'cat_tabby' where full_name = 'Companion Garden';
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'cat_tabby',
  'the owner can choose another cat coat'
);
update public.memorials set companion = 'dog_corgi_tricolor' where full_name = 'Companion Garden';
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'dog_corgi_tricolor',
  'the owner can choose the tricolor corgi'
);
update public.memorials set companion = 'dog_golden' where full_name = 'Companion Garden';
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'dog_golden',
  'the owner can choose another dog breed'
);
update public.memorials set companion = 'rabbit_brown' where full_name = 'Companion Garden';
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'rabbit_brown',
  'the owner can choose the rabbit'
);
update public.memorials set companion = 'bird_bluebird' where full_name = 'Companion Garden';
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'bird_bluebird',
  'the owner can choose another bird'
);
update public.memorials set companion = 'rabbit_dutch' where full_name = 'Companion Garden';
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'rabbit_dutch',
  'the owner can choose another rabbit coat'
);
update public.memorials set companion = 'none' where full_name = 'Companion Garden';
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'none',
  'the owner can choose no companion'
);
select throws_ok(
  $$ update public.memorials set companion = 'dragon' where full_name = 'Companion Garden' $$,
  '23514', null, 'only known companions are allowed'
);
reset role;
update public.memorials set status = 'published', published_at = now() where full_name = 'Companion Garden';

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c8';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c8", "role": "authenticated", "is_anonymous": false}';
update public.memorials set companion = 'cat_calico' where full_name = 'Companion Garden';
reset role;
select is(
  (select companion from public.memorials where full_name = 'Companion Garden'),
  'none',
  'visitors cannot change it'
);

insert into public.flowers (memorial_id, placed_by, flower_type, placed_on, placed_at)
  select m.id, null, 'rose', current_date - g, now() - g * interval '1 hour'
  from public.memorials m, generate_series(1, 20) g
  where m.full_name = 'Companion Garden';
select is(
  (select count(*)::integer from public.flower_credits(
    (select id from public.memorials where full_name = 'Companion Garden'))),
  20,
  'the flower list shows every blooming flower, even past the 15 in the vase'
);

select * from finish();
rollback;
