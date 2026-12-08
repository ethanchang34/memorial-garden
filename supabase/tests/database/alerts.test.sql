begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(19);

select is(
  (select schedule from cron.job where jobname = 'send-alerts'),
  '*/10 * * * *',
  'alerts run every 10 minutes'
);
select ok(
  exists (select 1 from cron.job where jobname = 'trim-cron-history'),
  'old cron history is trimmed'
);
select ok(
  not has_function_privilege('anon', 'private.send_alerts()', 'execute')
    and not has_function_privilege('authenticated', 'private.send_alerts()', 'execute'),
  'nobody outside the database can send alerts'
);
select ok(
  not has_table_privilege('authenticated', 'private.alert_sends', 'select'),
  'the send log is private'
);

update public.reports set alerted_at = coalesce(alerted_at, now());
update public.support_requests set alerted_at = coalesce(alerted_at, now());

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', '{"full_name": "Garden Owner"}'),
  ('00000000-0000-0000-0000-0000000000a2', '{"full_name": "Reporter"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000a1', 'Alert Person', '2020-01-01', 'year');
reset role;

insert into public.memorial_photos (id, memorial_id, uploader_id, storage_key, bytes, width, height, status, caption)
  select '00000000-0000-4000-8000-0000000000a1', id, '00000000-0000-0000-0000-0000000000a1',
         'photos/00000000-0000-4000-8000-0000000000a1.jpg', 1000, 800, 600, 'visible', 'At the lake'
  from public.memorials where full_name = 'Alert Person';
insert into public.reports (reporter_id, target_type, target_id, reason, details)
  values ('00000000-0000-0000-0000-0000000000a2', 'photo', '00000000-0000-4000-8000-0000000000a1',
          'private', 'Shows a house number');
insert into public.support_requests (email, category, subject, message)
  values ('someone@example.com', 'help', 'Locked out', E'I can''t sign in.\nPlease help.');

select is(
  private.send_alerts(),
  'Not set up: add resend_api_key and alert_email to Vault',
  'without the Vault secrets nothing is sent'
);
select is(
  (select count(*)::integer from public.reports where alerted_at is null),
  1,
  'and the report still waits'
);

select vault.create_secret('re_test_key', 'resend_api_key');
select vault.create_secret('admin@example.com', 'alert_email');

select is(
  private.send_alerts(),
  'Memorial Garden: 1 report and 1 message',
  'one email covers the new report and message'
);
select is(
  (select count(*)::integer from net.http_request_queue where url = 'https://api.resend.com/emails'),
  1,
  'the email is queued for Resend'
);
select ok(
  (select convert_from(body, 'utf8')::jsonb from net.http_request_queue order by id desc limit 1)->>'text'
    like '%private on a photo in Alert Person’s garden%Caption: “At the lake”%Locked out%  Please help.%',
  'the email lists the photo report and the message'
);
select is(
  (select headers->>'Authorization' from net.http_request_queue order by id desc limit 1),
  'Bearer re_test_key',
  'the Resend key comes from Vault'
);
select is(
  (select count(*)::integer from public.reports where alerted_at is null)
    + (select count(*)::integer from public.support_requests where alerted_at is null),
  0,
  'sent items are stamped'
);
select is(private.send_alerts(), 'Nothing new', 'a waiting send is not repeated');

insert into net._http_response (id, status_code, content, created)
  select request_id, 500, 'Server error', now() from private.alert_sends;
select is(
  private.send_alerts(),
  'Memorial Garden: 1 report and 1 message',
  'a refused email is sent again on the next run'
);
select is(
  (select status_code from private.alert_sends order by id limit 1),
  500,
  'the refusal is kept in the send log'
);

insert into net._http_response (id, status_code, content, created)
  select request_id, 200, '{}', now() from private.alert_sends where settled_at is null;
select is(private.send_alerts(), 'Nothing new', 'an accepted email is done');
select is(
  (select count(*)::integer from private.alert_sends where settled_at is null),
  0,
  'every send is settled'
);

update private.alert_sends set created_at = now() - interval '1 hour';
insert into public.support_requests (email, category, subject, message)
  values ('other@example.com', 'other', 'Hello', 'Just saying hi.');
select private.send_alerts();
update private.alert_sends set created_at = now() - interval '1 hour' where settled_at is null;
select is(
  private.send_alerts(),
  'Memorial Garden: 1 message',
  'a send with no answer after 30 minutes is tried again'
);

update public.app_settings set value = 1 where key = 'storage_warn_bytes';
select is(private.send_alerts(), 'Memorial Garden: storage warning', 'storage nearing the limit sends a warning once');
select is(
  (select value from public.app_settings where key = 'storage_alerted_level'),
  1::bigint,
  'and remembers it was sent'
);

select * from finish();
rollback;
