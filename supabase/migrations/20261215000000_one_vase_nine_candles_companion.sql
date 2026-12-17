create or replace function private.candle_state(target_memorial uuid, viewer uuid)
returns table (lit_count integer, lit_until timestamptz, lit_today boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select
    case
      when t.expires_at > now() then least(
        9,
        (select count(*) from public.candles c where c.memorial_id = target_memorial and c.lit_at >= t.started_at)
      )::integer
      else 0
    end,
    case when t.expires_at > now() then t.expires_at end,
    viewer is not null and exists (
      select 1
      from public.candles c
      join public.profiles p on p.id = viewer
      where c.memorial_id = target_memorial
        and c.lit_by = viewer
        and c.lit_on = (now() at time zone p.time_zone)::date
    )
  from (select 1) as one
  left join public.gesture_timers t on t.memorial_id = target_memorial and t.kind = 'candle';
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
$$;

alter table public.memorials
  add column companion text not null default 'cat_calico'
    check (companion in ('none', 'cat_calico'));

grant update (companion) on public.memorials to authenticated;
