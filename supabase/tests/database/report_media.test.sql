begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(12);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', '{"full_name": "Garden Owner"}'),
  ('00000000-0000-0000-0000-0000000000c2', '{"full_name": "Memo Author"}'),
  ('00000000-0000-0000-0000-0000000000c3', '{"full_name": "Reporter"}'),
  ('00000000-0000-0000-0000-0000000000c4', '{"full_name": "Admin"}');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000c4';

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000c1', 'Shared Person', '2020-01-01', 'year');
reset role;
update public.memorials set status = 'published', published_at = now();

insert into public.memorial_photos (id, memorial_id, uploader_id, storage_key, bytes, width, height, status)
  select '00000000-0000-4000-8000-0000000000c1', id, '00000000-0000-0000-0000-0000000000c1',
         'photos/00000000-0000-4000-8000-0000000000c1.jpg', 1000, 800, 600, 'visible'
  from public.memorials;
insert into public.voice_memos (id, memorial_id, author_id, storage_key, content_type, bytes, duration_ms, status)
  select '00000000-0000-4000-9000-0000000000c1', id, '00000000-0000-0000-0000-0000000000c2',
         'memos/00000000-0000-4000-9000-0000000000c1.webm', 'audio/webm', 1000, 5000, 'visible'
  from public.memorials;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.report_content('photo', '00000000-0000-4000-8000-0000000000c1', 'spam') $$,
  'P0002', 'Photo not found', 'people cannot report their own photos'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c3';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c3", "role": "authenticated", "is_anonymous": false}';
select lives_ok(
  $$ select public.report_content('photo', '00000000-0000-4000-8000-0000000000c1', 'private', 'Shows a home address') $$,
  'a visitor reports a photo'
);
select lives_ok(
  $$ select public.report_content('voice_memo', '00000000-0000-4000-9000-0000000000c1', 'hurtful') $$,
  'a visitor reports a voice memo'
);
select throws_ok(
  $$ select public.report_content('voice_memo', '00000000-0000-4000-9000-0000000000c1', 'hurtful') $$,
  'P0001', 'Already reported', 'one report per person per item'
);
select throws_ok(
  $$ select * from public.admin_media_report_queue() $$,
  '42501', 'Admins only', 'only admins see the queue'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c4';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c4", "role": "authenticated", "is_anonymous": false}';
select is(
  (select array_agg(target_type order by target_type) from public.admin_media_report_queue()),
  array['photo', 'voice_memo'],
  'the admin sees reported photos and memos'
);
select is(
  (select details from public.admin_media_report_queue() where target_type = 'photo'),
  array['Shows a home address'],
  'with the reporter''s details'
);
select throws_ok(
  $$ select public.admin_resolve_media_reports('voice_memo', '00000000-0000-4000-9000-0000000000c1', 'remove', ' ') $$,
  '22023', 'Give a reason', 'a decision needs a reason'
);
select is(
  public.admin_resolve_media_reports('voice_memo', '00000000-0000-4000-9000-0000000000c1', 'remove_and_suspend', 'Abusive'),
  1,
  'the admin removes the memo and suspends its author'
);
select is(
  public.admin_resolve_media_reports('photo', '00000000-0000-4000-8000-0000000000c1', 'dismiss', 'Family photo, fine'),
  1,
  'the admin dismisses the photo report'
);
reset role;

select is(
  (select status from public.profiles where id = '00000000-0000-0000-0000-0000000000c2'),
  'suspended',
  'the memo author is suspended'
);

set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{"role": "anon"}';
select is(
  (select array_agg(kind order by kind) from (
    select 'photo' as kind from public.memorial_photos
    union all select 'memo' from public.voice_memos
  ) seen),
  array['photo'],
  'the removed memo is gone for visitors; the dismissed photo stays'
);
reset role;

select * from finish();
rollback;
