begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(9);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000d1', '{"full_name": "Garden Owner"}'),
  ('00000000-0000-0000-0000-0000000000d2', '{"full_name": "Visitor"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000d1', 'Stone Photo', '2020-01-01', 'year');
reset role;
update public.memorials set status = 'published', published_at = now() where full_name = 'Stone Photo';

insert into public.memorial_photos (id, memorial_id, uploader_id, storage_key, bytes, width, height, status)
  select v.id, m.id, '00000000-0000-0000-0000-0000000000d1', 'photos/' || v.id || '.jpg', 1000, 800, 600, v.status
  from public.memorials m,
       (values ('00000000-0000-4000-8000-0000000000d1'::uuid, 'visible'),
               ('00000000-0000-4000-8000-0000000000d2'::uuid, 'visible'),
               ('00000000-0000-4000-8000-0000000000d3'::uuid, 'hidden')) v(id, status)
  where m.full_name = 'Stone Photo';

create temp table ids on commit drop as
  select id as memorial from public.memorials where full_name = 'Stone Photo';
grant select on ids to authenticated;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d2", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.set_stone_photo((select memorial from ids), '00000000-0000-4000-8000-0000000000d1') $$,
  'P0002', 'Memorial not found', 'only the owner places a photo by the stone'
);
select throws_ok(
  $$ update public.memorials set stone_photo_id = '00000000-0000-4000-8000-0000000000d1' $$,
  '42501', null, 'nobody sets it directly'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated", "is_anonymous": false}';
select lives_ok(
  $$ select public.set_stone_photo((select memorial from ids), '00000000-0000-4000-8000-0000000000d1') $$,
  'the owner places a photo by the stone'
);
select is(
  (select stone_photo_id from public.memorials where id = (select memorial from ids)),
  '00000000-0000-4000-8000-0000000000d1'::uuid,
  'and it is saved'
);
select lives_ok(
  $$ select public.set_stone_photo((select memorial from ids), '00000000-0000-4000-8000-0000000000d2') $$,
  'placing another photo'
);
select is(
  (select stone_photo_id from public.memorials where id = (select memorial from ids)),
  '00000000-0000-4000-8000-0000000000d2'::uuid,
  'swaps it out'
);
select throws_ok(
  $$ select public.set_stone_photo((select memorial from ids), '00000000-0000-4000-8000-0000000000d3') $$,
  'P0002', 'Photo not found', 'hidden photos cannot be placed'
);
select lives_ok(
  $$ select public.set_stone_photo((select memorial from ids), null) $$,
  'the owner takes it back'
);
reset role;

update public.memorials set stone_photo_id = '00000000-0000-4000-8000-0000000000d2'
  where id = (select memorial from ids);
delete from public.memorial_photos where id = '00000000-0000-4000-8000-0000000000d2';
select is(
  (select stone_photo_id from public.memorials where id = (select memorial from ids)),
  null,
  'deleting the photo clears the stone'
);

select * from finish();
rollback;
