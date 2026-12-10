begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(17);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000b1', '{"full_name": "Garden Owner"}'),
  ('00000000-0000-0000-0000-0000000000b2', '{"full_name": "Maria Lopez"}'),
  ('00000000-0000-0000-0000-0000000000b3', '{"full_name": "Someone Else"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000b1', 'Notified Garden', '2020-01-01', 'year');
reset role;
update public.memorials set status = 'published', published_at = now() where full_name = 'Notified Garden';
create temp table ids on commit drop as
  select id as memorial from public.memorials where full_name = 'Notified Garden';
grant select on ids to authenticated;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b2", "role": "authenticated", "is_anonymous": false}';
insert into public.notes (memorial_id, author_id, body)
  select memorial, '00000000-0000-0000-0000-0000000000b2', 'We miss you.' from ids;
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "is_anonymous": false}';
insert into public.notes (memorial_id, author_id, body)
  select memorial, '00000000-0000-0000-0000-0000000000b1', 'My own note.' from ids;
reset role;

select is(
  (select count(*)::integer from public.notifications where kind = 'note'),
  1,
  'a visitor''s note notifies the owner, the owner''s own note does not'
);

insert into public.voice_memos (id, memorial_id, author_id, storage_key, content_type, bytes, duration_ms)
  select '00000000-0000-4000-9000-0000000000b1', memorial, '00000000-0000-0000-0000-0000000000b2',
         'memos/00000000-0000-4000-9000-0000000000b1.webm', 'audio/webm', 1000, 5000 from ids;
select is(
  (select count(*)::integer from public.notifications where kind = 'voice_memo'),
  0,
  'a memo still uploading does not notify'
);
update public.voice_memos set status = 'visible' where id = '00000000-0000-4000-9000-0000000000b1';
select is(
  (select count(*)::integer from public.notifications where kind = 'voice_memo'),
  1,
  'a finished memo notifies the owner'
);

insert into public.flowers (memorial_id, placed_by, flower_type, placed_on, message)
  select memorial, '00000000-0000-0000-0000-0000000000b2', 'rose', current_date, 'For you' from ids;
insert into public.flowers (memorial_id, placed_by, flower_type, placed_on)
  select memorial, '00000000-0000-0000-0000-0000000000b3', 'daisy', current_date from ids;
select is(
  (select count(*)::integer from public.notifications where kind = 'flower_message'),
  1,
  'only flowers with a message notify'
);

update public.profiles set notify_notes = false where id = '00000000-0000-0000-0000-0000000000b1';
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b3';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b3", "role": "authenticated", "is_anonymous": false}';
insert into public.notes (memorial_id, author_id, body)
  select memorial, '00000000-0000-0000-0000-0000000000b3', 'Another note.' from ids;
reset role;
select is(
  (select count(*)::integer from public.notifications where kind = 'note'),
  1,
  'turning notes off stops note notifications'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "is_anonymous": false}';
select is(
  (select array_agg(kind order by kind) from public.my_notifications()),
  array['flower_message', 'note', 'voice_memo']::text[],
  'the owner sees their notifications'
);
select is(
  (select actor_name from public.my_notifications() where kind = 'note'),
  'Maria L.',
  'with who did it, by their display name'
);
select is(
  (select memorial_name from public.my_notifications() limit 1),
  'Notified Garden',
  'and which garden'
);
select lives_ok($$ update public.profiles set notify_daily_summary = true where id = '00000000-0000-0000-0000-0000000000b1' $$, 'owners change their own settings');
select throws_ok(
  $$ insert into public.notifications (recipient_id, memorial_id, kind) select '00000000-0000-0000-0000-0000000000b1', memorial, 'note' from ids $$,
  '42501', null, 'nobody writes notifications directly'
);
select public.mark_notifications_read();
select is(
  (select count(*)::integer from public.my_notifications() where read_at is null),
  0,
  'marking read clears the unread count'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b2", "role": "authenticated", "is_anonymous": false}';
select is((select count(*)::integer from public.my_notifications()), 0, 'others see none of them');
select is((select count(*)::integer from public.notifications), 0, 'not even directly');
reset role;

update public.notes set status = 'removed' where author_id = '00000000-0000-0000-0000-0000000000b2';
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "is_anonymous": false}';
select is(
  (select count(*)::integer from public.my_notifications() where kind = 'note'),
  0,
  'a removed note drops out of the list'
);
reset role;

update public.profiles set time_zone = 'UTC', summary_sent_on = null where id = '00000000-0000-0000-0000-0000000000b1';
insert into public.candles (memorial_id, lit_by, lit_on)
  select memorial, '00000000-0000-0000-0000-0000000000b2', current_date from ids;
select is(
  private.send_daily_summaries(),
  case when extract(hour from now() at time zone 'UTC') >= 20 then 1 else 0 end,
  'the daily summary goes out after 8 pm in the owner''s time zone'
);
update public.profiles set time_zone = (
  select name from pg_timezone_names
  where extract(hour from now() at time zone name) between 20 and 22 limit 1
), summary_sent_on = null where id = '00000000-0000-0000-0000-0000000000b1';
select private.send_daily_summaries();
select is(
  (select counts from public.notifications where kind = 'daily_summary' limit 1),
  '{"candles": 1, "flowers": 2, "incense": 0, "cleanings": 0}'::jsonb,
  'it counts other people''s gestures from the last day'
);
select is(private.send_daily_summaries(), 0, 'and only once a day');

select * from finish();
rollback;
