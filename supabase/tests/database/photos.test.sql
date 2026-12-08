begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(24);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', '{"full_name": "Photo Owner"}'),
  ('00000000-0000-0000-0000-0000000000a2', '{"full_name": "Someone Else"}'),
  ('00000000-0000-0000-0000-0000000000a3', '{}'),
  ('00000000-0000-0000-0000-0000000000a4', '{"full_name": "Admin Person"}');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000a4';

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000a1', 'Shared Person', '2020-01-01', 'year'),
  ('00000000-0000-0000-0000-0000000000a1', 'Draft Person', '2021-01-01', 'year');
reset role;
update public.memorials set status = 'published', published_at = now() where full_name = 'Shared Person';

create temporary table ids as
  select
    (select id from public.memorials where full_name = 'Shared Person') as shared,
    (select id from public.memorials where full_name = 'Draft Person') as draft;
grant select on ids to anon, authenticated;
create temporary table photo_ids (name text, id uuid);
grant all on photo_ids to anon, authenticated;

select ok(
  not has_table_privilege('authenticated', 'public.memorial_photos', 'insert'),
  'nobody inserts photos directly'
);
select ok(
  not has_column_privilege('anon', 'public.memorial_photos', 'storage_key', 'select'),
  'storage keys are never exposed'
);
select ok(
  not has_function_privilege('anon', 'public.reserve_photo_upload(uuid, integer, integer, integer, text)', 'execute'),
  'callers without a session cannot reserve uploads'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a2", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select * from public.reserve_photo_upload((select shared from ids), 1000, 800, 600) $$,
  'P0002', 'Memorial not found', 'only the owner adds photos'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a3';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a3", "role": "authenticated", "is_anonymous": true}';
select throws_ok(
  $$ select * from public.reserve_photo_upload((select shared from ids), 1000, 800, 600) $$,
  '42501', 'Sign in to add photos', 'anonymous visitors cannot add photos'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select * from public.reserve_photo_upload((select shared from ids), 4000000, 800, 600) $$,
  '22023', 'Photo too large', 'photos over 3 MB are refused'
);
insert into photo_ids
  select 'visible', photo_id from public.reserve_photo_upload((select shared from ids), 1000, 800, 600, ' Summer at the lake ');
insert into photo_ids
  select 'pending', photo_id from public.reserve_photo_upload((select shared from ids), 2000, 800, 600);
insert into photo_ids
  select 'draft', photo_id from public.reserve_photo_upload((select draft from ids), 3000, 800, 600);
select lives_ok(
  $$ select public.confirm_photo_upload((select id from photo_ids where name = 'visible')) $$,
  'the uploader confirms a finished upload'
);
select lives_ok(
  $$ select public.confirm_photo_upload((select id from photo_ids where name = 'draft')) $$,
  'a draft can have photos'
);
select is(
  (select count(*)::int from public.memorial_photos where memorial_id = (select shared from ids)),
  1,
  'the owner sees confirmed photos, not pending ones'
);
reset role;

select is(
  (select storage_key from public.memorial_photos where id = (select id from photo_ids where name = 'visible')),
  'photos/' || (select id from photo_ids where name = 'visible')::text || '.jpg',
  'the storage key is derived from the photo id'
);
select is(
  (select caption from public.memorial_photos where id = (select id from photo_ids where name = 'visible')),
  'Summer at the lake',
  'captions are trimmed'
);
select is(public.storage_used_bytes(), 6000::bigint, 'storage counts every reserved photo');

set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{"role": "anon"}';
select is(
  (select count(*)::int from public.memorial_photos),
  1,
  'visitors see only visible photos on shared memorials'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated", "is_anonymous": false}';
select lives_ok(
  $$ select public.set_photo_hidden((select id from photo_ids where name = 'visible'), true) $$,
  'the owner hides a photo'
);
reset role;

set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{"role": "anon"}';
select is((select count(*)::int from public.memorial_photos), 0, 'a hidden photo disappears for visitors');
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a2", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.delete_photo((select id from photo_ids where name = 'visible')) $$,
  'P0002', 'Photo not found', 'someone else cannot delete a photo'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated", "is_anonymous": false}';
select lives_ok(
  $$ select public.delete_photo((select id from photo_ids where name = 'visible')) $$,
  'the owner deletes a photo'
);
select public.delete_draft((select draft from ids));
reset role;

select is(
  (select count(*)::int from public.media_trash),
  2,
  'deleted photos and photos of deleted drafts wait in the trash'
);
select is(public.storage_used_bytes(), 6000::bigint, 'trash still counts until the files are removed');

update public.memorial_photos set created_at = now() - interval '2 hours'
  where id = (select id from photo_ids where name = 'pending');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a2", "role": "authenticated", "is_anonymous": false}';
select is(
  (select count(*)::int from public.take_media_trash(10)),
  3,
  'cleanup takes the trash, including uploads abandoned for an hour'
);
reset role;
select is(public.storage_used_bytes(), 0::bigint, 'removed files stop counting');

update public.app_settings set value = 5000 where key = 'storage_cap_bytes';
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select * from public.reserve_photo_upload((select shared from ids), 6000, 800, 600) $$,
  'P0001', 'Storage is full', 'uploads stop at the storage cap'
);
select throws_ok(
  $$ select public.admin_set_storage_cap(20, 'More room') $$,
  '42501', 'Admins only', 'only admins change the cap'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a4';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a4", "role": "authenticated", "is_anonymous": false}';
select public.admin_set_storage_cap(20, 'More room for family photos');
select is(
  (select cap_bytes from public.admin_storage()),
  20000000000::bigint,
  'an admin raises the cap, and it is logged'
);
reset role;

select * from finish();
rollback;
