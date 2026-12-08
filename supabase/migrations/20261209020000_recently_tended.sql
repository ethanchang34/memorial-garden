create function public.recently_tended(max_items integer default 6)
returns setof public.memorials
language sql
volatile
security definer
set search_path = ''
as $$
  with since as (select now() - interval '7 days' as t),
  activity as (
    select memorial_id from public.candles, since where lit_at > since.t
    union all select memorial_id from public.flowers, since where placed_at > since.t
    union all select memorial_id from public.incense_sticks, since where lit_at > since.t
    union all select memorial_id from public.cleanings, since where cleaned_at > since.t
    union all select memorial_id from public.notes, since where created_at > since.t and status = 'visible'
    union all select memorial_id from public.voice_memos, since where created_at > since.t and status = 'visible'
    union all select memorial_id from public.memorial_photos, since where created_at > since.t and status = 'visible'
  ),
  scored as (
    select memorial_id, count(*) as score from activity group by memorial_id
  )
  select m.*
  from scored
  join public.memorials m on m.id = scored.memorial_id and m.status = 'published'
  order by ln(1 + scored.score) * (0.6 + random() * 0.8) desc
  limit least(greatest(coalesce(max_items, 6), 1), 12);
$$;

revoke all on function public.recently_tended(integer) from public, anon, authenticated;
grant execute on function public.recently_tended(integer) to anon, authenticated;
