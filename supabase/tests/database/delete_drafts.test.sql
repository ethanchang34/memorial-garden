begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(9);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000d1', '{"full_name": "Owen Owner"}'),
  ('00000000-0000-0000-0000-0000000000d2', '{"full_name": "Other Person"}'),
  ('00000000-0000-0000-0000-0000000000d3', '{}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000d1', 'Draft Person', '2024-01-01', 'year'),
         ('00000000-0000-0000-0000-0000000000d1', 'Shared Person', '2020-01-01', 'year');
reset role;
update public.memorials set status = 'published', published_at = now() where full_name = 'Shared Person';

create temporary table ids as
  select
    (select id from public.memorials where full_name = 'Draft Person') as draft,
    (select id from public.memorials where full_name = 'Shared Person') as shared;
grant select on ids to anon, authenticated;

select ok(
  has_function_privilege('authenticated', 'public.delete_draft(uuid)', 'execute'),
  'signed-in users can call delete_draft'
);
select ok(
  not has_function_privilege('anon', 'public.delete_draft(uuid)', 'execute'),
  'signed-out visitors cannot call delete_draft'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d2", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.delete_draft((select draft from ids)) $$,
  'P0002',
  'Memorial not found',
  'someone else cannot delete your draft'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d3';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d3", "role": "authenticated", "is_anonymous": true}';
select throws_ok(
  $$ select public.delete_draft((select draft from ids)) $$,
  '42501',
  'Not signed in',
  'anonymous visitors cannot delete drafts'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.delete_draft((select shared from ids)) $$,
  '42501',
  'Only drafts can be deleted',
  'a shared memorial cannot be deleted'
);
select throws_ok(
  $$ select public.delete_draft('00000000-0000-0000-0000-00000000dead') $$,
  'P0002',
  'Memorial not found',
  'an unknown id is not found'
);
select lives_ok(
  $$ select public.delete_draft((select draft from ids)) $$,
  'the owner deletes their own draft'
);
reset role;

select is(
  (select count(*) from public.memorials where id = (select draft from ids)),
  0::bigint,
  'the draft is gone'
);
select is(
  (select count(*) from public.memorials where id = (select shared from ids)),
  1::bigint,
  'the shared memorial is untouched'
);

select * from finish();
rollback;
