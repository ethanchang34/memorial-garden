create table public.memorial_purchases (
  id uuid primary key default gen_random_uuid(),
  memorial_id uuid references public.memorials (id) on delete set null,
  payer_id uuid references public.profiles (id) on delete set null,
  stripe_session_id text not null unique,
  stripe_payment_intent text unique,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null check (currency ~ '^[a-z]{3}$'),
  livemode boolean not null,
  refunded_at timestamptz,
  disputed_at timestamptz,
  created_at timestamptz not null default now()
);

create index memorial_purchases_memorial_id_idx on public.memorial_purchases (memorial_id);
create index memorial_purchases_payer_id_idx on public.memorial_purchases (payer_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('memorial_share', 'donation')),
  entry text not null check (entry in ('payment', 'refund', 'dispute')),
  stripe_event_id text not null unique,
  stripe_object_id text not null,
  purchase_id uuid references public.memorial_purchases (id) on delete set null,
  amount_cents integer not null,
  currency text not null check (currency ~ '^[a-z]{3}$'),
  livemode boolean not null,
  created_at timestamptz not null default now()
);

create index payments_purchase_id_idx on public.payments (purchase_id);

create function private.payments_append_only()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Payment rows are append-only' using errcode = '42501';
end;
$$;

create trigger payments_append_only
  before update or delete on public.payments
  for each row execute function private.payments_append_only();

alter table public.memorial_purchases enable row level security;
alter table public.payments enable row level security;

revoke all on public.memorial_purchases from public, anon, authenticated;
revoke all on public.payments from public, anon, authenticated;
grant select, insert, update on public.memorial_purchases to service_role;
grant select, insert on public.payments to service_role;

create function public.begin_share_checkout(memorial_id uuid)
returns table (slug text, owner_id uuid, is_admin boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.memorials%rowtype;
begin
  if auth.uid() is null
    or coalesce((nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'is_anonymous')::boolean, false)
  then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  select * into target from public.memorials m where m.id = begin_share_checkout.memorial_id;
  if not found or target.owner_id is distinct from auth.uid() then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;

  if target.status <> 'draft' then
    raise exception 'Only drafts can be shared' using errcode = '22023', hint = 'not_a_draft';
  end if;

  return query
    select target.slug, target.owner_id, coalesce(p.is_admin, false)
    from (select 1) as one
    left join public.profiles p on p.id = auth.uid();
end;
$$;

create function public.record_share_payment(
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
    (kind, entry, stripe_event_id, stripe_object_id, purchase_id, amount_cents, currency, livemode)
  values (
    'memorial_share', 'payment', record_share_payment.event_id, record_share_payment.session_id,
    purchase, record_share_payment.amount_cents, lower(record_share_payment.currency),
    record_share_payment.livemode
  )
  on conflict (stripe_event_id) do nothing;

  if target.id is null then
    return 'memorial_missing';
  end if;
  if target.status = 'draft' then
    update public.memorials m set status = 'published', published_at = now() where m.id = target.id;
    return 'published';
  end if;
  return target.status;
end;
$$;

create function public.record_share_refund(
  event_id text,
  charge_id text,
  payment_intent text,
  refunded_cents integer,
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
  already integer;
begin
  if exists (select 1 from public.payments p where p.stripe_event_id = record_share_refund.event_id) then
    return 'duplicate';
  end if;

  select * into bought from public.memorial_purchases mp
    where mp.stripe_payment_intent = record_share_refund.payment_intent for update;
  if not found then
    return 'unknown';
  end if;

  select coalesce(-sum(p.amount_cents), 0) into already from public.payments p
    where p.purchase_id = bought.id and p.entry = 'refund';

  if record_share_refund.refunded_cents <= already then
    return 'no_change';
  end if;

  insert into public.payments
    (kind, entry, stripe_event_id, stripe_object_id, purchase_id, amount_cents, currency, livemode)
  values (
    'memorial_share', 'refund', record_share_refund.event_id, record_share_refund.charge_id, bought.id,
    -(record_share_refund.refunded_cents - already), lower(record_share_refund.currency),
    record_share_refund.livemode
  );

  if record_share_refund.refunded_cents >= bought.amount_cents and bought.refunded_at is null then
    update public.memorial_purchases mp set refunded_at = now() where mp.id = bought.id;
  end if;
  return 'refunded';
end;
$$;

create function public.record_share_dispute(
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

  select * into bought from public.memorial_purchases mp
    where mp.stripe_payment_intent = record_share_dispute.payment_intent for update;
  if not found then
    return 'unknown';
  end if;

  insert into public.payments
    (kind, entry, stripe_event_id, stripe_object_id, purchase_id, amount_cents, currency, livemode)
  values (
    'memorial_share', 'dispute', record_share_dispute.event_id, record_share_dispute.dispute_id,
    bought.id, -record_share_dispute.amount_cents, lower(record_share_dispute.currency),
    record_share_dispute.livemode
  );

  update public.memorial_purchases mp set disputed_at = coalesce(mp.disputed_at, now())
    where mp.id = bought.id;
  update public.memorials m set status = 'draft', published_at = null
    where m.id = bought.memorial_id and m.status = 'published';
  return 'unpublished';
end;
$$;

revoke all on function private.payments_append_only() from public, anon, authenticated;
revoke all on function public.begin_share_checkout(uuid) from public, anon, authenticated;
grant execute on function public.begin_share_checkout(uuid) to authenticated;
revoke all on function public.record_share_payment(text, text, text, uuid, uuid, integer, text, boolean)
  from public, anon, authenticated;
grant execute on function public.record_share_payment(text, text, text, uuid, uuid, integer, text, boolean)
  to service_role;
revoke all on function public.record_share_refund(text, text, text, integer, text, boolean)
  from public, anon, authenticated;
grant execute on function public.record_share_refund(text, text, text, integer, text, boolean)
  to service_role;
revoke all on function public.record_share_dispute(text, text, text, integer, text, boolean)
  from public, anon, authenticated;
grant execute on function public.record_share_dispute(text, text, text, integer, text, boolean)
  to service_role;
