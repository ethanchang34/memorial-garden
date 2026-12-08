create table public.app_settings (
  key text primary key,
  value bigint not null,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value) values
  ('storage_cap_bytes', 9000000000),
  ('storage_warn_bytes', 7000000000),
  ('storage_alerted_level', 0);

alter table public.app_settings enable row level security;
revoke all on public.app_settings from public, anon, authenticated;

create table public.memorial_photos (
  id uuid primary key default gen_random_uuid(),
  memorial_id uuid not null references public.memorials (id) on delete cascade,
  uploader_id uuid references public.profiles (id) on delete set null,
  storage_key text not null unique check (storage_key ~ '^photos/[0-9a-f-]{36}\.jpg$'),
  bytes integer not null check (bytes between 1 and 3145728),
  width integer not null check (width between 1 and 4096),
  height integer not null check (height between 1 and 4096),
  caption text check (
    char_length(caption) between 1 and 200
    and caption = btrim(caption)
    and caption !~ '[\u0001-\u001F\u007F]'
  ),
  status text not null default 'pending' check (status in ('pending', 'visible', 'hidden', 'removed')),
  created_at timestamptz not null default clock_timestamp()
);

create index memorial_photos_memorial_idx on public.memorial_photos (memorial_id, created_at);
create index memorial_photos_uploader_idx on public.memorial_photos (uploader_id, created_at);

create table public.media_trash (
  storage_key text primary key,
  bytes integer not null,
  created_at timestamptz not null default now()
);

alter table public.media_trash enable row level security;
revoke all on public.media_trash from public, anon, authenticated;

create function private.memorial_photos_to_trash()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.media_trash (storage_key, bytes)
  values (old.storage_key, old.bytes)
  on conflict (storage_key) do nothing;
  return old;
end;
$$;

create trigger memorial_photos_to_trash
  after delete on public.memorial_photos
  for each row execute function private.memorial_photos_to_trash();

alter table public.memorial_photos enable row level security;
revoke all on public.memorial_photos from public, anon, authenticated;
grant select (id, memorial_id, caption, width, height, status, created_at)
  on public.memorial_photos to anon, authenticated;

create policy "People see shared photos, and owners see all photos on their memorials"
  on public.memorial_photos for select
  to anon, authenticated
  using (
    (
      status = 'visible'
      and exists (
        select 1 from public.memorials m
        where m.id = memorial_photos.memorial_id and m.status = 'published'
      )
    )
    or (
      status in ('visible', 'hidden')
      and exists (
        select 1 from public.memorials m
        where m.id = memorial_photos.memorial_id and m.owner_id = (select auth.uid())
      )
    )
  );

create function public.storage_used_bytes()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select sum(bytes) from public.memorial_photos), 0)
       + coalesce((select sum(bytes) from public.media_trash), 0);
$$;

revoke all on function public.storage_used_bytes() from public, anon, authenticated;

create function public.reserve_photo_upload(
  target_memorial uuid,
  photo_bytes integer,
  photo_width integer,
  photo_height integer,
  photo_caption text default null
)
returns table (photo_id uuid, storage_key text)
language plpgsql
security definer
set search_path = ''
as $$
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
    where m.id = target_memorial and m.owner_id = me and m.status in ('draft', 'published')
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
$$;

create function public.confirm_photo_upload(photo uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.memorial_photos ph
  set status = 'visible'
  where ph.id = photo and ph.uploader_id = auth.uid() and ph.status = 'pending';
  if not found then
    raise exception 'Photo not found' using errcode = 'P0002';
  end if;
end;
$$;

create function public.delete_photo(photo uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.memorial_photos ph
  using public.memorials m
  where ph.id = photo
    and m.id = ph.memorial_id
    and (m.owner_id = auth.uid() or (ph.uploader_id = auth.uid() and ph.status = 'pending'));
  if not found then
    raise exception 'Photo not found' using errcode = 'P0002';
  end if;
end;
$$;

create function public.set_photo_hidden(photo uuid, hidden boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.memorial_photos ph
  set status = case when hidden then 'hidden' else 'visible' end
  from public.memorials m
  where ph.id = photo
    and m.id = ph.memorial_id
    and m.owner_id = auth.uid()
    and ph.status in ('visible', 'hidden');
  if not found then
    raise exception 'Photo not found' using errcode = 'P0002';
  end if;
end;
$$;

create function public.take_media_trash(max_items integer default 20)
returns table (storage_key text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from public.memorial_photos ph
  where ph.status = 'pending' and ph.created_at < now() - interval '1 hour';
  return query
    delete from public.media_trash t
    where t.storage_key in (
      select t2.storage_key from public.media_trash t2
      order by t2.created_at
      limit least(greatest(max_items, 1), 50)
      for update skip locked
    )
    returning t.storage_key;
end;
$$;

create function public.admin_storage()
returns table (used_bytes bigint, cap_bytes bigint, warn_bytes bigint, photos bigint, trash bigint)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin and p.status = 'active'
  ) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  return query select
    public.storage_used_bytes(),
    (select value from public.app_settings where key = 'storage_cap_bytes'),
    (select value from public.app_settings where key = 'storage_warn_bytes'),
    (select count(*) from public.memorial_photos),
    (select count(*) from public.media_trash);
end;
$$;

create function public.admin_set_storage_cap(cap_gb numeric, reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  old_cap bigint := (select value from public.app_settings where key = 'storage_cap_bytes');
  new_cap bigint := round(cap_gb * 1000000000);
begin
  if not exists (
    select 1 from public.profiles p where p.id = caller and p.is_admin and p.status = 'active'
  ) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if cap_gb is null or cap_gb < 1 or cap_gb > 1000 then
    raise exception 'Cap must be between 1 and 1000 GB' using errcode = '22023', hint = 'cap_invalid';
  end if;
  if reason is null or char_length(btrim(reason)) not between 1 and 500 then
    raise exception 'A reason is required' using errcode = '22023', hint = 'reason_required';
  end if;
  update public.app_settings set value = new_cap, updated_at = now() where key = 'storage_cap_bytes';
  update public.app_settings set value = least(value, new_cap), updated_at = now() where key = 'storage_warn_bytes';
  update public.app_settings set value = 0, updated_at = now() where key = 'storage_alerted_level';
  insert into public.admin_actions (admin_id, action, target_type, target_id, reason, before, after)
  values (
    caller, 'set_storage_cap', 'setting', '00000000-0000-0000-0000-000000000000', btrim(reason),
    jsonb_build_object('cap_bytes', old_cap), jsonb_build_object('cap_bytes', new_cap)
  );
end;
$$;

revoke all on function public.reserve_photo_upload(uuid, integer, integer, integer, text) from public, anon, authenticated;
revoke all on function public.confirm_photo_upload(uuid) from public, anon, authenticated;
revoke all on function public.delete_photo(uuid) from public, anon, authenticated;
revoke all on function public.set_photo_hidden(uuid, boolean) from public, anon, authenticated;
revoke all on function public.take_media_trash(integer) from public, anon, authenticated;
revoke all on function public.admin_storage() from public, anon, authenticated;
revoke all on function public.admin_set_storage_cap(numeric, text) from public, anon, authenticated;
grant execute on function public.reserve_photo_upload(uuid, integer, integer, integer, text) to authenticated;
grant execute on function public.confirm_photo_upload(uuid) to authenticated;
grant execute on function public.delete_photo(uuid) to authenticated;
grant execute on function public.set_photo_hidden(uuid, boolean) to authenticated;
grant execute on function public.take_media_trash(integer) to authenticated;
grant execute on function public.admin_storage() to authenticated;
grant execute on function public.admin_set_storage_cap(numeric, text) to authenticated;
