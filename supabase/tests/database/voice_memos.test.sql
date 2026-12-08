begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(20);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000b1', '{"full_name": "Garden Owner"}'),
  ('00000000-0000-0000-0000-0000000000b2', '{"full_name": "Memo Author"}'),
  ('00000000-0000-0000-0000-0000000000b3', '{}'),
  ('00000000-0000-0000-0000-0000000000b4', '{"full_name": "Someone Else"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision) values
  ('00000000-0000-0000-0000-0000000000b1', 'Shared Person', '2020-01-01', 'year'),
  ('00000000-0000-0000-0000-0000000000b1', 'Draft Person', '2021-01-01', 'year');
reset role;
update public.memorials set status = 'published', published_at = now() where full_name = 'Shared Person';

create temporary table ids as
  select
    (select id from public.memorials where full_name = 'Shared Person') as shared,
    (select id from public.memorials where full_name = 'Draft Person') as draft;
grant select on ids to anon, authenticated;
create temporary table memo_ids (name text, id uuid);
grant all on memo_ids to anon, authenticated;

select ok(
  not has_column_privilege('anon', 'public.voice_memos', 'storage_key', 'select'),
  'storage keys are never exposed'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b3';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b3", "role": "authenticated", "is_anonymous": true}';
select throws_ok(
  $$ select * from public.reserve_memo_upload((select shared from ids), 1000, 5000, 'audio/webm') $$,
  '42501', 'Sign in to record a memo', 'anonymous visitors cannot record memos'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b2", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select * from public.reserve_memo_upload((select draft from ids), 1000, 5000, 'audio/webm') $$,
  'P0002', 'Memorial not found', 'nobody records on someone else''s draft'
);
select throws_ok(
  $$ select * from public.reserve_memo_upload((select shared from ids), 1000, 90000, 'audio/webm') $$,
  '22023', 'Memos are up to 60 seconds', 'memos over 60 seconds are refused'
);
select throws_ok(
  $$ select * from public.reserve_memo_upload((select shared from ids), 1000, 5000, 'audio/x-wav') $$,
  '22023', 'Unsupported recording', 'only webm and mp4 recordings are accepted'
);
insert into memo_ids
  select 'one', memo_id from public.reserve_memo_upload((select shared from ids), 1000, 5000, 'audio/webm');
insert into memo_ids
  select 'two', memo_id from public.reserve_memo_upload((select shared from ids), 1000, 5000, 'audio/mp4');
insert into memo_ids
  select 'three', memo_id from public.reserve_memo_upload((select shared from ids), 1000, 5000, 'audio/webm');
select throws_ok(
  $$ select * from public.reserve_memo_upload((select shared from ids), 1000, 5000, 'audio/webm') $$,
  'P0001', 'Memo limit reached', 'three memos per person per garden'
);
select throws_ok(
  $$ select public.set_memo_waveform((select id from memo_ids where name = 'one'), array[1, 2, 3]::smallint[]) $$,
  '22023', 'Invalid waveform', 'a waveform needs 16 to 96 bars'
);
select lives_ok(
  $$ select public.set_memo_waveform(
       (select id from memo_ids where name = 'one'),
       array(select (n % 101)::smallint from generate_series(1, 48) n)
     ) $$,
  'the author saves the waveform before confirming'
);
select lives_ok(
  $$ select public.confirm_memo_upload((select id from memo_ids where name = 'one')) $$,
  'the author confirms an upload'
);
select throws_ok(
  $$ select public.set_memo_waveform((select id from memo_ids where name = 'one'), array(select 5::smallint from generate_series(1, 48))) $$,
  'P0002', 'Memo not found', 'the waveform cannot change after the memo is confirmed'
);
select public.confirm_memo_upload((select id from memo_ids where name = 'two'));
select is(
  public.memo_storage_key((select id from memo_ids where name = 'two')),
  'memos/' || (select id from memo_ids where name = 'two')::text || '.m4a',
  'the storage key follows the recording type'
);
reset role;

set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{"role": "anon"}';
select is((select count(*)::int from public.voice_memos), 2, 'visitors hear confirmed memos only');
select is(
  public.memo_storage_key((select id from memo_ids where name = 'three')),
  null,
  'visitors get no key for a memo they cannot hear'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "is_anonymous": false}';
select lives_ok(
  $$ select public.set_memo_hidden((select id from memo_ids where name = 'one'), true) $$,
  'the garden owner hides a memo'
);
reset role;

set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{"role": "anon"}';
select is((select count(*)::int from public.voice_memos), 1, 'a hidden memo is silent for visitors');
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b2", "role": "authenticated", "is_anonymous": false}';
select is(
  (select count(*)::int from public.voice_memos where status = 'hidden_by_owner'),
  1,
  'the author still sees their hidden memo'
);
select throws_ok(
  $$ select public.set_memo_hidden((select id from memo_ids where name = 'two'), true) $$,
  'P0002', 'Memo not found', 'only the garden owner hides memos'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b4';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b4", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select public.delete_memo((select id from memo_ids where name = 'two')) $$,
  'P0002', 'Memo not found', 'someone else cannot delete a memo'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b2", "role": "authenticated", "is_anonymous": false}';
select is(
  public.delete_memo((select id from memo_ids where name = 'two')),
  'memos/' || (select id from memo_ids where name = 'two')::text || '.m4a',
  'the author deletes their memo'
);
reset role;

select is(
  (select count(*)::int from public.media_trash where storage_key like 'memos/%'),
  1,
  'a deleted memo waits in the trash and still counts toward storage'
);

select * from finish();
rollback;
