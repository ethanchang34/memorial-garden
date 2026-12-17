begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(19);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000b7', '{"full_name": "Owen Owner"}'),
  ('00000000-0000-0000-0000-0000000000b8', '{"full_name": "Vera Visitor"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b7';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b7", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000b7', 'Rose Rest', '2024-01-01', 'year'),
         ('00000000-0000-0000-0000-0000000000b7', 'Sam Shared', '2023-01-01', 'year');
reset role;
update public.memorials set status = 'hidden', published_at = now() where full_name = 'Rose Rest';
update public.memorials set status = 'published', published_at = now() where full_name = 'Sam Shared';

create temporary table ids as
  select
    (select id from public.memorials where full_name = 'Rose Rest') as rose,
    (select slug from public.memorials where full_name = 'Rose Rest') as rose_slug,
    (select id from public.memorials where full_name = 'Sam Shared') as sam;
grant select on ids to anon, authenticated;

insert into public.memorial_photos (id, memorial_id, uploader_id, storage_key, bytes, width, height, status)
  select gen_random_uuid(), (select rose from ids), '00000000-0000-0000-0000-0000000000b7',
         'photos/' || gen_random_uuid() || '.jpg', 1234, 10, 10, 'visible';

select ok(
  has_function_privilege('authenticated', 'public.delete_resting_garden(uuid, text)', 'execute')
    and not has_function_privilege('anon', 'public.delete_resting_garden(uuid, text)', 'execute'),
  'only signed-in users can delete a garden'
);
select ok(
  has_function_privilege('authenticated', 'public.restore_deleted_garden(uuid)', 'execute')
    and not has_function_privilege('anon', 'public.restore_deleted_garden(uuid)', 'execute'),
  'only signed-in users can restore a garden'
);
select ok(
  not has_function_privilege('authenticated', 'private.purge_deleted_gardens()', 'execute'),
  'nobody can run the purge through the API'
);
select is(
  (select count(*)::int from cron.job where jobname = 'purge-deleted-gardens'),
  1,
  'the purge runs every day'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b8';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b8", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.delete_resting_garden((select rose from ids), 'Rose Rest') $$,
  'P0002', 'Memorial not found', 'someone else cannot delete your garden'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b7';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b7", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.delete_resting_garden((select sam from ids), 'Sam Shared') $$,
  '22023', 'Only resting gardens can be deleted', 'a shared garden must rest first'
);
select throws_ok(
  $$ select public.delete_resting_garden((select rose from ids), 'Rose') $$,
  '22023', 'The name does not match', 'the name must be typed exactly'
);
select ok(
  public.delete_resting_garden((select rose from ids), ' Rose Rest ') > now() + interval '29 days',
  'the owner deletes it and gets the erase date'
);
select is(
  (select status from public.memorials where id = (select rose from ids)),
  'deleted',
  'the owner still sees it, marked deleted'
);
update public.memorials set epitaph = 'x' where id = (select rose from ids);
reset role;
select is(
  (select epitaph from public.memorials where id = (select rose from ids)),
  null,
  'a deleted garden cannot be edited'
);

set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '';
select is((select count(*)::int from public.memorials where id = (select rose from ids)), 0, 'visitors cannot see it');
select is(public.memorial_is_resting((select rose_slug from ids)), false, 'it does not show as resting');
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b7';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b7", "role": "authenticated", "is_anonymous": false}';
select is(public.restore_deleted_garden((select rose from ids)), 'hidden', 'the owner restores it as resting');
select throws_ok(
  $$ select public.restore_deleted_garden((select rose from ids)) $$,
  '22023', 'Only deleted gardens can be restored', 'restoring twice is refused'
);
select lives_ok(
  $$ select public.delete_resting_garden((select rose from ids), 'Rose Rest') $$,
  'it can be deleted again'
);
reset role;

select is(private.purge_deleted_gardens(), 0, 'a garden deleted today is not erased');
update public.memorials set deleted_at = now() - interval '31 days' where id = (select rose from ids);
select is(private.purge_deleted_gardens(), 1, 'after 30 days it is erased');
select is((select count(*)::int from public.memorials where id = (select rose from ids)), 0, 'the garden is gone');
select is(
  (select count(*)::int from public.media_trash where bytes = 1234),
  1,
  'its photo files are queued for removal from storage'
);

select * from finish();
rollback;
