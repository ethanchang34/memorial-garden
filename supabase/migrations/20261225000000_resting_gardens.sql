alter policy "Owners edit their own memorials" on public.memorials
  using (
    (select auth.uid()) = owner_id
    and status in ('draft', 'published', 'hidden')
    and not coalesce(
      (nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean,
      false
    )
  )
  with check ((select auth.uid()) = owner_id);

create function public.set_memorial_resting(memorial_id uuid, resting boolean)
returns text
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

  select * into target from public.memorials m where m.id = set_memorial_resting.memorial_id for update;
  if not found or target.owner_id is distinct from auth.uid() then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;

  if set_memorial_resting.resting and target.status = 'published' then
    update public.memorials m set status = 'hidden' where m.id = target.id;
    return 'hidden';
  end if;
  if not set_memorial_resting.resting and target.status = 'hidden' then
    update public.memorials m set status = 'published' where m.id = target.id;
    return 'published';
  end if;
  if target.status = (case when set_memorial_resting.resting then 'hidden' else 'published' end) then
    return target.status;
  end if;
  raise exception 'Only shared gardens can rest' using errcode = '22023', hint = 'not_shared';
end;
$$;

create function public.memorial_is_resting(slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memorials m where m.slug = memorial_is_resting.slug and m.status = 'hidden'
  );
$$;

CREATE OR REPLACE FUNCTION public.candle_state(target_memorial uuid)
 RETURNS TABLE(lit_count integer, lit_until timestamp with time zone, lit_today boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select s.*
  from private.candle_state(target_memorial, auth.uid()) as s
  where exists (
    select 1 from public.memorials m
    where m.id = target_memorial
      and (m.status = 'published' or (m.owner_id = auth.uid() and m.status in ('draft', 'hidden')))
  );
$function$;

CREATE OR REPLACE FUNCTION public.flower_credits(target_memorial uuid)
 RETURNS TABLE(stem integer, flower_id uuid, flower_type text, giver_name text, placed_at timestamp with time zone, message text, message_hidden boolean, mine boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with target as (
    select m.id, m.owner_id
    from public.memorials m
    where m.id = target_memorial
      and (m.status = 'published' or (m.owner_id = auth.uid() and m.status in ('draft', 'hidden')))
  ),
  blooming as (
    select f.*
    from public.flowers f
    where f.memorial_id = target_memorial
      and f.placed_at > now() - interval '14 days'
    order by f.placed_at desc, f.id desc
    limit 100
  ),
  bouquet as (
    select b.*, row_number() over (order by b.placed_at, b.id)::integer as stem
    from blooming b
  )
  select
    b.stem,
    b.id,
    b.flower_type,
    case when p.status = 'active' and not coalesce(u.is_anonymous, false) then p.display_name end,
    b.placed_at,
    case
      when p.status is distinct from 'active' then null
      when b.message_hidden and target.owner_id is distinct from auth.uid() then null
      else b.message
    end,
    coalesce(b.message_hidden and target.owner_id = auth.uid(), false),
    coalesce(b.placed_by = auth.uid(), false)
  from bouquet b
  cross join target
  left join public.profiles p on p.id = b.placed_by
  left join auth.users u on u.id = b.placed_by
  order by b.stem;
$function$;

CREATE OR REPLACE FUNCTION public.flower_state(target_memorial uuid)
 RETURNS TABLE(flower_types text[], bloom_until timestamp with time zone, placed_today boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select s.*
  from private.flower_state(target_memorial, auth.uid()) as s
  where exists (
    select 1 from public.memorials m
    where m.id = target_memorial
      and (m.status = 'published' or (m.owner_id = auth.uid() and m.status in ('draft', 'hidden')))
  );
$function$;

CREATE OR REPLACE FUNCTION public.incense_state(target_memorial uuid)
 RETURNS TABLE(lit_count integer, lit_until timestamp with time zone, lit_today boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select s.*
  from private.incense_state(target_memorial, auth.uid()) as s
  where exists (
    select 1 from public.memorials m
    where m.id = target_memorial
      and (m.status = 'published' or (m.owner_id = auth.uid() and m.status in ('draft', 'hidden')))
  );
$function$;

CREATE OR REPLACE FUNCTION public.my_notifications()
 RETURNS TABLE(id uuid, kind text, memorial_slug text, memorial_name text, actor_name text, counts jsonb, created_at timestamp with time zone, read_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select n.id, n.kind, m.slug, m.full_name, a.display_name, n.counts, n.created_at, n.read_at
  from public.notifications n
  join public.memorials m on m.id = n.memorial_id and m.status in ('draft', 'published', 'hidden')
  left join public.profiles a on a.id = n.actor_id
  where n.recipient_id = (select auth.uid())
    and case n.kind
      when 'note' then exists (
        select 1 from public.notes x where x.id = n.target_id and x.status <> 'removed')
      when 'voice_memo' then exists (
        select 1 from public.voice_memos x where x.id = n.target_id and x.status in ('visible', 'hidden_by_owner'))
      when 'flower_message' then exists (
        select 1 from public.flowers x where x.id = n.target_id)
      else true
    end
  order by n.created_at desc
  limit 50;
$function$;

CREATE OR REPLACE FUNCTION private.notes_before_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  author public.profiles%rowtype;
begin
  if new.author_id is distinct from auth.uid() or private.is_anonymous() then
    raise exception 'Notes are written by signed-in members' using errcode = '42501';
  end if;

  select * into author from public.profiles where id = new.author_id;
  if not found or author.status <> 'active' then
    raise exception 'Member not allowed' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.memorials m
    where m.id = new.memorial_id
      and (m.status = 'published' or (m.status in ('draft', 'hidden') and m.owner_id = new.author_id))
  ) then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('notes:' || new.author_id::text, 0));

  if author.created_at > now() - interval '24 hours'
    and (select count(*) from public.notes where author_id = new.author_id) >= 5 then
    raise exception 'New accounts can write 5 notes in their first day' using errcode = 'P0001', hint = 'note_new_account_limit';
  end if;

  if (select count(*) from public.notes where author_id = new.author_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'At most 10 notes an hour' using errcode = 'P0001', hint = 'note_rate_limit';
  end if;

  new.status := 'visible';
  new.created_at := now();
  new.edited_at := null;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.record_share_dispute(event_id text, dispute_id text, payment_intent text, amount_cents integer, currency text, livemode boolean)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    where m.id = bought.memorial_id and m.status in ('published', 'hidden');
  return 'unpublished';
end;
$function$;

CREATE OR REPLACE FUNCTION public.reserve_memo_upload(target_memorial uuid, memo_bytes integer, memo_duration_ms integer, memo_type text)
 RETURNS TABLE(memo_id uuid, storage_key text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  me uuid := auth.uid();
  new_id uuid := gen_random_uuid();
  new_key text;
  cap bigint := (select value from public.app_settings where key = 'storage_cap_bytes');
begin
  if me is null or coalesce(
    (nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean,
    false
  ) then
    raise exception 'Sign in to record a memo' using errcode = '42501', hint = 'memo_needs_account';
  end if;

  if not exists (select 1 from public.profiles p where p.id = me and p.status = 'active') then
    raise exception 'Not allowed' using errcode = '42501', hint = 'memo_needs_account';
  end if;

  if not exists (
    select 1 from public.memorials m
    where m.id = target_memorial
      and (m.status = 'published' or (m.status in ('draft', 'hidden') and m.owner_id = me))
  ) then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;

  if memo_type is null or memo_type not in ('audio/webm', 'audio/mp4') then
    raise exception 'Unsupported recording' using errcode = '22023', hint = 'memo_invalid';
  end if;
  if memo_bytes is null or memo_bytes < 1 or memo_bytes > 2097152 then
    raise exception 'Memo too large' using errcode = '22023', hint = 'memo_too_large';
  end if;
  if memo_duration_ms is null or memo_duration_ms < 500 or memo_duration_ms > 61000 then
    raise exception 'Memos are up to 60 seconds' using errcode = '22023', hint = 'memo_too_long';
  end if;

  if (
    select count(*) from public.voice_memos v
    where v.memorial_id = target_memorial and v.author_id = me and v.status <> 'removed'
  ) >= 3 then
    raise exception 'Memo limit reached' using errcode = 'P0001', hint = 'memo_limit';
  end if;

  if (
    select count(*) from public.voice_memos v
    where v.memorial_id = target_memorial and v.status <> 'removed'
  ) >= 100 then
    raise exception 'This garden is full of memos' using errcode = 'P0001', hint = 'memo_memorial_limit';
  end if;

  if (
    select count(*) from public.voice_memos v
    where v.author_id = me and v.created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'Daily memo limit reached' using errcode = 'P0001', hint = 'memo_daily_limit';
  end if;

  perform pg_advisory_xact_lock(hashtext('storage_cap'));
  if public.storage_used_bytes() + memo_bytes > cap then
    raise exception 'Storage is full' using errcode = 'P0001', hint = 'storage_full';
  end if;

  new_key := 'memos/' || new_id::text || case when memo_type = 'audio/mp4' then '.m4a' else '.webm' end;
  insert into public.voice_memos (id, memorial_id, author_id, storage_key, content_type, bytes, duration_ms)
  values (new_id, target_memorial, me, new_key, memo_type, memo_bytes, memo_duration_ms);

  return query select new_id, new_key;
end;
$function$;

CREATE OR REPLACE FUNCTION public.reserve_photo_upload(target_memorial uuid, photo_bytes integer, photo_width integer, photo_height integer, photo_caption text DEFAULT NULL::text)
 RETURNS TABLE(photo_id uuid, storage_key text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  me uuid := auth.uid();
  clean_caption text := nullif(btrim(photo_caption), '');
  new_id uuid := gen_random_uuid();
  new_key text := 'photos/' || new_id::text || '.jpg';
  cap bigint := (select value from public.app_settings where key = 'storage_cap_bytes');
begin
  if me is null or coalesce(
    (nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean,
    false
  ) then
    raise exception 'Sign in to add photos' using errcode = '42501', hint = 'photo_needs_account';
  end if;

  if not exists (
    select 1 from public.memorials m
    join public.profiles p on p.id = me and p.status = 'active'
    where m.id = target_memorial and m.owner_id = me and m.status in ('draft', 'published', 'hidden')
  ) then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;

  if photo_bytes is null or photo_bytes < 1 or photo_bytes > 3145728 then
    raise exception 'Photo too large' using errcode = '22023', hint = 'photo_too_large';
  end if;

  if (
    select count(*) from public.memorial_photos ph
    where ph.memorial_id = target_memorial and ph.status <> 'removed'
  ) >= 60 then
    raise exception 'Photo limit reached' using errcode = 'P0001', hint = 'photo_memorial_limit';
  end if;

  if (
    select count(*) from public.memorial_photos ph
    where ph.uploader_id = me and ph.created_at > now() - interval '1 day'
  ) >= 30 then
    raise exception 'Daily photo limit reached' using errcode = 'P0001', hint = 'photo_daily_limit';
  end if;

  perform pg_advisory_xact_lock(hashtext('storage_cap'));
  if public.storage_used_bytes() + photo_bytes > cap then
    raise exception 'Storage is full' using errcode = 'P0001', hint = 'storage_full';
  end if;

  begin
    insert into public.memorial_photos (id, memorial_id, uploader_id, storage_key, bytes, width, height, caption)
    values (new_id, target_memorial, me, new_key, photo_bytes, photo_width, photo_height, clean_caption);
  exception when check_violation then
    raise exception 'Invalid photo' using errcode = '22023', hint = 'photo_invalid';
  end;

  return query select new_id, new_key;
end;
$function$;

CREATE OR REPLACE FUNCTION public.set_stone_photo(target_memorial uuid, photo uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if photo is not null and not exists (
    select 1 from public.memorial_photos ph
    where ph.id = photo and ph.memorial_id = target_memorial and ph.status = 'visible'
  ) then
    raise exception 'Photo not found' using errcode = 'P0002';
  end if;
  update public.memorials
  set stone_photo_id = photo
  where id = target_memorial
    and owner_id = (select auth.uid())
    and status in ('draft', 'published', 'hidden');
  if not found then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.stone_state(target_memorial uuid)
 RETURNS TABLE(dirty_since timestamp with time zone, cleaned_today boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select s.*
  from private.stone_state(target_memorial, auth.uid()) as s
  where exists (
    select 1 from public.memorials m
    where m.id = target_memorial
      and (m.status = 'published' or (m.owner_id = auth.uid() and m.status in ('draft', 'hidden')))
  );
$function$;

revoke all on function public.set_memorial_resting(uuid, boolean) from public, anon, authenticated;
grant execute on function public.set_memorial_resting(uuid, boolean) to authenticated;
revoke all on function public.memorial_is_resting(text) from public, anon, authenticated;
grant execute on function public.memorial_is_resting(text) to anon, authenticated;
