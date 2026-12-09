create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  memorial_id uuid not null references public.memorials (id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key (user_id, memorial_id)
);

create index favorites_memorial_idx on public.favorites (memorial_id);

alter table public.favorites enable row level security;
revoke all on public.favorites from public, anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;

create policy "People see their own favorites"
  on public.favorites for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Signed-in people favorite shared gardens"
  on public.favorites for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and not coalesce((nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean, false)
    and exists (
      select 1 from public.memorials m
      where m.id = memorial_id and m.status = 'published'
    )
  );

create policy "People remove their own favorites"
  on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()));

create function private.limit_favorites()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.favorites where user_id = new.user_id) >= 500 then
    raise exception 'Favorite limit reached' using errcode = 'P0001', hint = 'favorite_limit';
  end if;
  return new;
end;
$$;

revoke all on function private.limit_favorites() from public, anon, authenticated;

create trigger favorites_limit
  before insert on public.favorites
  for each row execute function private.limit_favorites();

create function public.my_favorites()
returns setof public.memorials
language sql
stable
security invoker
set search_path = ''
as $$
  select m.*
  from public.favorites f
  join public.memorials m on m.id = f.memorial_id and m.status = 'published'
  where f.user_id = (select auth.uid())
  order by f.created_at desc
  limit 50;
$$;

revoke all on function public.my_favorites() from public, anon, authenticated;
grant execute on function public.my_favorites() to authenticated;

create function public.gardens_needing_love(max_items integer default 10)
returns setof public.memorials
language sql
stable
security definer
set search_path = ''
as $$
  with since as (select now() - interval '30 days' as t),
  quiet as (
    select m.id,
      greatest(
        m.published_at,
        (select max(lit_at) from public.candles where memorial_id = m.id),
        (select max(placed_at) from public.flowers where memorial_id = m.id),
        (select max(lit_at) from public.incense_sticks where memorial_id = m.id),
        (select max(cleaned_at) from public.cleanings where memorial_id = m.id),
        (select max(created_at) from public.notes where memorial_id = m.id and status = 'visible'),
        (select max(created_at) from public.voice_memos where memorial_id = m.id and status = 'visible'),
        (select max(created_at) from public.memorial_photos where memorial_id = m.id and status = 'visible')
      ) as last_tended
    from public.memorials m, since
    where m.status = 'published' and m.published_at < since.t
  )
  select m.*
  from quiet
  join public.memorials m on m.id = quiet.id
  where quiet.last_tended < (select t from since)
  order by quiet.last_tended, m.id
  limit least(greatest(coalesce(max_items, 10), 1), 10);
$$;

revoke all on function public.gardens_needing_love(integer) from public, anon, authenticated;
grant execute on function public.gardens_needing_love(integer) to anon, authenticated;
