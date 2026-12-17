alter table public.payments add column stripe_payment_intent text;
create index payments_stripe_payment_intent_idx on public.payments (stripe_payment_intent);

create or replace function public.record_share_payment(
  event_id text,
  session_id text,
  payment_intent text,
  memorial_id uuid,
  payer_id uuid,
  amount_cents integer,
  currency text,
  livemode boolean
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  purchase uuid;
  target public.memorials%rowtype;
begin
  if exists (select 1 from public.payments p where p.stripe_event_id = record_share_payment.event_id) then
    return 'duplicate';
  end if;

  if record_share_payment.payment_intent is not null then
    perform pg_advisory_xact_lock(hashtextextended(record_share_payment.payment_intent, 0));
  end if;

  select * into target from public.memorials m where m.id = record_share_payment.memorial_id for update;

  insert into public.memorial_purchases
    (memorial_id, payer_id, stripe_session_id, stripe_payment_intent, amount_cents, currency, livemode)
  values (
    target.id,
    (select pr.id from public.profiles pr where pr.id = record_share_payment.payer_id),
    record_share_payment.session_id,
    record_share_payment.payment_intent,
    record_share_payment.amount_cents,
    lower(record_share_payment.currency),
    record_share_payment.livemode
  )
  on conflict (stripe_session_id) do nothing
  returning id into purchase;

  if purchase is null then
    select mp.id into purchase from public.memorial_purchases mp
      where mp.stripe_session_id = record_share_payment.session_id;
  end if;

  insert into public.payments
    (kind, entry, stripe_event_id, stripe_object_id, stripe_payment_intent, purchase_id,
     amount_cents, currency, livemode)
  values (
    'memorial_share', 'payment', record_share_payment.event_id, record_share_payment.session_id,
    record_share_payment.payment_intent, purchase, record_share_payment.amount_cents,
    lower(record_share_payment.currency), record_share_payment.livemode
  )
  on conflict (stripe_event_id) do nothing;

  if target.id is null then
    return 'memorial_missing';
  end if;
  if record_share_payment.payment_intent is not null and exists (
    select 1 from public.payments p
    where p.stripe_payment_intent = record_share_payment.payment_intent and p.entry = 'dispute'
  ) then
    update public.memorial_purchases mp set disputed_at = coalesce(mp.disputed_at, now())
      where mp.id = purchase;
    return 'disputed';
  end if;
  if target.status = 'draft' then
    update public.memorials m set status = 'published', published_at = now() where m.id = target.id;
    return 'published';
  end if;
  return target.status;
end;
$$;

create or replace function public.record_share_dispute(
  event_id text,
  dispute_id text,
  payment_intent text,
  amount_cents integer,
  currency text,
  livemode boolean
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  bought public.memorial_purchases%rowtype;
begin
  if exists (select 1 from public.payments p where p.stripe_event_id = record_share_dispute.event_id) then
    return 'duplicate';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(record_share_dispute.payment_intent, 0));

  select * into bought from public.memorial_purchases mp
    where mp.stripe_payment_intent = record_share_dispute.payment_intent for update;
  insert into public.payments
    (kind, entry, stripe_event_id, stripe_object_id, stripe_payment_intent, purchase_id,
     amount_cents, currency, livemode)
  values (
    'memorial_share', 'dispute', record_share_dispute.event_id, record_share_dispute.dispute_id,
    record_share_dispute.payment_intent, bought.id, -record_share_dispute.amount_cents,
    lower(record_share_dispute.currency), record_share_dispute.livemode
  );

  if bought.id is null then
    return 'waiting_for_payment';
  end if;

  update public.memorial_purchases mp set disputed_at = coalesce(mp.disputed_at, now())
    where mp.id = bought.id;
  update public.memorials m set status = 'draft', published_at = null
    where m.id = bought.memorial_id and m.status = 'published';
  return 'unpublished';
end;
$$;
