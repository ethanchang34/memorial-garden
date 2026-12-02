create or replace function private.flower_state(target_memorial uuid, viewer uuid)
returns table (flower_types text[], bloom_until timestamptz, placed_today boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with blooming as (
    select f.flower_type, f.placed_at, f.id
    from public.flowers f
    where f.memorial_id = target_memorial
      and f.placed_at > now() - interval '14 days'
    order by f.placed_at desc, f.id desc
    limit 15
  )
  select
    coalesce((select array_agg(b.flower_type order by b.placed_at, b.id) from blooming b), '{}'),
    (select max(b.placed_at) + interval '14 days' from blooming b),
    viewer is not null and exists (
      select 1
      from public.flowers f
      join public.profiles p on p.id = viewer
      where f.memorial_id = target_memorial
        and f.placed_by = viewer
        and f.placed_on = (now() at time zone p.time_zone)::date
    );
$$;

create or replace function public.flower_credits(target_memorial uuid)
returns table (
  stem integer,
  flower_id uuid,
  flower_type text,
  giver_name text,
  placed_at timestamptz,
  message text,
  message_hidden boolean,
  mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with target as (
    select m.id, m.owner_id
    from public.memorials m
    where m.id = target_memorial
      and (m.status = 'published' or (m.owner_id = auth.uid() and m.status = 'draft'))
  ),
  blooming as (
    select f.*
    from public.flowers f
    where f.memorial_id = target_memorial
      and f.placed_at > now() - interval '14 days'
    order by f.placed_at desc, f.id desc
    limit 15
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
$$;

create or replace function public.place_flower(target_memorial uuid, chosen_type text, note text default null)
returns table (flower_types text[], bloom_until timestamptz, placed_today boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  visitor uuid := auth.uid();
  today date;
  message text := nullif(btrim(note), '');
begin
  if visitor is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  if chosen_type is null or chosen_type not in ('rose', 'tulip', 'daisy', 'poppy') then
    raise exception 'Unknown flower type' using errcode = '22023';
  end if;

  if message is not null and coalesce(
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'is_anonymous')::boolean,
    false
  ) then
    raise exception 'Sign in to add a message' using errcode = '42501', hint = 'flower_message_needs_account';
  end if;

  if message is not null and (char_length(message) > 140 or message ~ '[\u0001-\u001F\u007F]') then
    raise exception 'Messages can be up to 140 characters' using errcode = '22023', hint = 'flower_message_invalid';
  end if;

  if not exists (select 1 from public.memorials m where m.id = target_memorial and m.status = 'published') then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;

  select (now() at time zone p.time_zone)::date into today
  from public.profiles p
  where p.id = visitor and p.status = 'active';

  if today is null then
    raise exception 'Visitor not allowed' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('flowers:' || target_memorial::text, 0));

  begin
    insert into public.flowers (memorial_id, placed_by, flower_type, placed_on, message)
    values (target_memorial, visitor, chosen_type, today, message);
  exception when unique_violation then
    raise exception 'Already placed a flower here today' using errcode = 'P0001', hint = 'flower_daily_limit';
  end;

  return query select * from private.flower_state(target_memorial, visitor);
end;
$$;

revoke all on function private.flower_state(uuid, uuid) from public, anon, authenticated;
revoke all on function public.flower_credits(uuid) from public, anon, authenticated;
revoke all on function public.place_flower(uuid, text, text) from public, anon, authenticated;
grant execute on function public.flower_credits(uuid) to anon, authenticated;
grant execute on function public.place_flower(uuid, text, text) to authenticated;
