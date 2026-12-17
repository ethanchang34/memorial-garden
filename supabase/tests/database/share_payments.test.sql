begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(34);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', '{"full_name": "Owen Owner"}'),
  ('00000000-0000-0000-0000-0000000000e2', '{"full_name": "Other Person"}'),
  ('00000000-0000-0000-0000-0000000000e3', '{}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000e1', 'Paid Person', '2024-01-01', 'year'),
         ('00000000-0000-0000-0000-0000000000e1', 'Other Draft', '2023-01-01', 'year');
reset role;

create temporary table ids as
  select
    (select id from public.memorials where full_name = 'Paid Person') as paid,
    (select id from public.memorials where full_name = 'Other Draft') as other;
grant select on ids to anon, authenticated, service_role;

select ok(
  not has_table_privilege('anon', 'public.payments', 'select')
    and not has_table_privilege('authenticated', 'public.payments', 'select')
    and not has_table_privilege('authenticated', 'public.payments', 'insert'),
  'visitors and members cannot read or write payments'
);
select ok(
  not has_table_privilege('anon', 'public.memorial_purchases', 'select')
    and not has_table_privilege('authenticated', 'public.memorial_purchases', 'select')
    and not has_table_privilege('authenticated', 'public.memorial_purchases', 'insert'),
  'visitors and members cannot read or write purchases'
);
select ok(
  has_table_privilege('service_role', 'public.payments', 'insert')
    and has_table_privilege('service_role', 'public.memorial_purchases', 'insert'),
  'the server can record payments'
);
select ok(
  has_function_privilege('authenticated', 'public.begin_share_checkout(uuid)', 'execute')
    and not has_function_privilege('anon', 'public.begin_share_checkout(uuid)', 'execute'),
  'only signed-in users can start a checkout'
);
select ok(
  not has_function_privilege('authenticated', 'public.record_share_payment(text, text, text, uuid, uuid, integer, text, boolean)', 'execute')
    and not has_function_privilege('anon', 'public.record_share_payment(text, text, text, uuid, uuid, integer, text, boolean)', 'execute')
    and has_function_privilege('service_role', 'public.record_share_payment(text, text, text, uuid, uuid, integer, text, boolean)', 'execute'),
  'only the server can record a payment'
);
select ok(
  not has_function_privilege('authenticated', 'public.record_share_refund(text, text, text, integer, text, boolean)', 'execute')
    and has_function_privilege('service_role', 'public.record_share_refund(text, text, text, integer, text, boolean)', 'execute'),
  'only the server can record a refund'
);
select ok(
  not has_function_privilege('authenticated', 'public.record_share_dispute(text, text, text, integer, text, boolean)', 'execute')
    and has_function_privilege('service_role', 'public.record_share_dispute(text, text, text, integer, text, boolean)', 'execute'),
  'only the server can record a dispute'
);
select has_index('public', 'memorial_purchases', 'memorial_purchases_memorial_id_idx', array['memorial_id']);
select has_index('public', 'memorial_purchases', 'memorial_purchases_payer_id_idx', array['payer_id']);
select has_index('public', 'payments', 'payments_purchase_id_idx', array['purchase_id']);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "is_anonymous": false}';
select is(
  (select owner_id from public.begin_share_checkout((select paid from ids))),
  '00000000-0000-0000-0000-0000000000e1'::uuid,
  'the owner can start a checkout for their draft'
);
select is(
  (select is_admin from public.begin_share_checkout((select paid from ids))),
  false,
  'the checkout check says whether the owner is an admin'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select * from public.begin_share_checkout((select paid from ids)) $$,
  'P0002',
  'Memorial not found',
  'someone else cannot start a checkout for your draft'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e3';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e3", "role": "authenticated", "is_anonymous": true}';
select throws_ok(
  $$ select * from public.begin_share_checkout((select paid from ids)) $$,
  '42501',
  'Not signed in',
  'anonymous visitors cannot start a checkout'
);
reset role;

set local role service_role;
select is(
  public.record_share_payment('evt_1', 'cs_1', 'pi_1', (select paid from ids),
    '00000000-0000-0000-0000-0000000000e1', 2000, 'USD', false),
  'published',
  'a paid checkout publishes the draft'
);
select is(
  public.record_share_payment('evt_1', 'cs_1', 'pi_1', (select paid from ids),
    '00000000-0000-0000-0000-0000000000e1', 2000, 'usd', false),
  'duplicate',
  'the same event delivered twice is recorded once'
);
select is(
  public.record_share_payment('evt_1b', 'cs_1', 'pi_1', (select paid from ids),
    '00000000-0000-0000-0000-0000000000e1', 2000, 'usd', false),
  'published',
  'a second event for the same session keeps one purchase'
);
reset role;

select is(
  (select status from public.memorials where id = (select paid from ids)),
  'published',
  'the memorial is shared'
);
select is(
  (select count(*)::int from public.memorial_purchases where stripe_session_id = 'cs_1'),
  1,
  'one purchase per checkout session'
);
select is(
  (select currency from public.memorial_purchases where stripe_session_id = 'cs_1'),
  'usd',
  'currency is stored in lower case'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "is_anonymous": false}';
select throws_ok(
  $$ select * from public.begin_share_checkout((select paid from ids)) $$,
  '22023',
  'Only drafts can be shared',
  'a shared memorial cannot be paid for again'
);
reset role;

set local role service_role;
select is(
  public.record_share_refund('evt_2', 'ch_1', 'pi_1', 500, 'usd', false),
  'refunded',
  'a partial refund is recorded'
);
select is(
  public.record_share_refund('evt_3', 'ch_1', 'pi_1', 2000, 'usd', false),
  'refunded',
  'the rest of the refund is recorded'
);
select is(
  public.record_share_refund('evt_3', 'ch_1', 'pi_1', 2000, 'usd', false),
  'duplicate',
  'a repeated refund event is ignored'
);
select is(
  public.record_share_refund('evt_4', 'ch_x', 'pi_unknown', 2000, 'usd', false),
  'unknown',
  'a refund for another payment is ignored'
);
reset role;

select is(
  (select array_agg(amount_cents order by created_at, amount_cents desc) from public.payments
    where purchase_id = (select id from public.memorial_purchases where stripe_session_id = 'cs_1')
      and entry = 'refund'),
  array[-500, -1500],
  'refund rows hold each refund''s own amount'
);
select isnt(
  (select refunded_at from public.memorial_purchases where stripe_session_id = 'cs_1'),
  null,
  'a full refund marks the purchase refunded'
);
select is(
  (select status from public.memorials where id = (select paid from ids)),
  'published',
  'a refund leaves the garden shared'
);

set local role service_role;
select is(
  public.record_share_dispute('evt_5', 'dp_1', 'pi_1', 2000, 'usd', false),
  'unpublished',
  'a chargeback is recorded'
);
reset role;

select is(
  (select status from public.memorials where id = (select paid from ids)),
  'draft',
  'a chargeback returns the garden to a draft'
);
select isnt(
  (select disputed_at from public.memorial_purchases where stripe_session_id = 'cs_1'),
  null,
  'the purchase is marked disputed'
);

select throws_ok(
  $$ update public.payments set amount_cents = 0 where stripe_event_id = 'evt_1' $$,
  '42501',
  'Payment rows are append-only',
  'payment rows cannot be changed'
);
select throws_ok(
  $$ delete from public.payments where stripe_event_id = 'evt_1' $$,
  '42501',
  'Payment rows are append-only',
  'payment rows cannot be deleted'
);

set local role service_role;
select is(
  public.record_share_payment('evt_6', 'cs_2', 'pi_2', '00000000-0000-0000-0000-00000000dead',
    '00000000-0000-0000-0000-0000000000e1', 2000, 'usd', false),
  'memorial_missing',
  'a payment for a deleted memorial is still recorded'
);
reset role;

select * from finish();
rollback;
