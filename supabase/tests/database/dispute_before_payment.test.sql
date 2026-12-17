begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(7);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f1', '{"full_name": "Owen Owner"}');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000f1", "role": "authenticated", "is_anonymous": false}';
insert into public.memorials (owner_id, full_name, died_date, died_precision)
  values ('00000000-0000-0000-0000-0000000000f1', 'Early Dispute', '2024-01-01', 'year'),
         ('00000000-0000-0000-0000-0000000000f1', 'Fine Garden', '2023-01-01', 'year');
reset role;

create temporary table ids as
  select
    (select id from public.memorials where full_name = 'Early Dispute') as early,
    (select id from public.memorials where full_name = 'Fine Garden') as fine;
grant select on ids to service_role;

select has_index('public', 'payments', 'payments_stripe_payment_intent_idx', array['stripe_payment_intent']);

set local role service_role;
select is(
  public.record_share_dispute('evt_d1', 'dp_early', 'pi_early', 2000, 'usd', false),
  'waiting_for_payment',
  'a chargeback that arrives before its payment is kept'
);
select is(
  public.record_share_payment('evt_p1', 'cs_early', 'pi_early', (select early from ids),
    '00000000-0000-0000-0000-0000000000f1', 2000, 'usd', false),
  'disputed',
  'the later payment sees the chargeback'
);
select is(
  public.record_share_payment('evt_p2', 'cs_fine', 'pi_fine', (select fine from ids),
    '00000000-0000-0000-0000-0000000000f1', 2000, 'usd', false),
  'published',
  'a payment without a chargeback still shares the garden'
);
reset role;

select is(
  (select status from public.memorials where id = (select early from ids)),
  'draft',
  'the disputed garden stays a draft'
);
select isnt(
  (select disputed_at from public.memorial_purchases where stripe_session_id = 'cs_early'),
  null,
  'the purchase is marked disputed'
);
select is(
  (select count(*)::int from public.payments where stripe_payment_intent = 'pi_early'),
  2,
  'the chargeback and the payment are both in the ledger'
);

select * from finish();
rollback;
