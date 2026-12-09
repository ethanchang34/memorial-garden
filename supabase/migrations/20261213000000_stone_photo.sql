alter table public.memorials
  add column stone_photo_id uuid references public.memorial_photos (id) on delete set null;

create index memorials_stone_photo_idx on public.memorials (stone_photo_id)
  where stone_photo_id is not null;

create function public.set_stone_photo(target_memorial uuid, photo uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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
    and status in ('draft', 'published');
  if not found then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.set_stone_photo(uuid, uuid) from public, anon, authenticated;
grant execute on function public.set_stone_photo(uuid, uuid) to authenticated;
