create table public.voice_memos (
  id uuid primary key default gen_random_uuid(),
  memorial_id uuid not null references public.memorials (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  storage_key text not null unique check (storage_key ~ '^memos/[0-9a-f-]{36}\.(webm|m4a)$'),
  content_type text not null check (content_type in ('audio/webm', 'audio/mp4')),
  bytes integer not null check (bytes between 1 and 2097152),
  duration_ms integer not null check (duration_ms between 500 and 61000),
  status text not null default 'pending'
    check (status in ('pending', 'visible', 'hidden_by_owner', 'removed')),
  created_at timestamptz not null default clock_timestamp()
);

create index voice_memos_memorial_idx on public.voice_memos (memorial_id, created_at);
create index voice_memos_author_idx on public.voice_memos (author_id, created_at);

create trigger voice_memos_to_trash
  after delete on public.voice_memos
  for each row execute function private.memorial_photos_to_trash();

alter table public.voice_memos enable row level security;
revoke all on public.voice_memos from public, anon, authenticated;
grant select (id, memorial_id, author_id, content_type, duration_ms, status, created_at)
  on public.voice_memos to anon, authenticated;

create policy "People hear shared memos, their own, and memos on their memorials"
  on public.voice_memos for select
  to anon, authenticated
  using (
    (
      status = 'visible'
      and exists (
        select 1 from public.memorials m
        where m.id = voice_memos.memorial_id and m.status = 'published'
      )
    )
    or ((select auth.uid()) = author_id and status in ('visible', 'hidden_by_owner'))
    or (
      status in ('visible', 'hidden_by_owner')
      and exists (
        select 1 from public.memorials m
        where m.id = voice_memos.memorial_id and m.owner_id = (select auth.uid())
      )
    )
  );

create or replace function public.storage_used_bytes()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select sum(bytes) from public.memorial_photos), 0)
       + coalesce((select sum(bytes) from public.voice_memos), 0)
       + coalesce((select sum(bytes) from public.media_trash), 0);
$$;

create function public.reserve_memo_upload(
  target_memorial uuid,
  memo_bytes integer,
  memo_duration_ms integer,
  memo_type text
)
returns table (memo_id uuid, storage_key text)
language plpgsql
security definer
set search_path = ''
as $$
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
      and (m.status = 'published' or (m.status = 'draft' and m.owner_id = me))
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
$$;

create function public.confirm_memo_upload(memo uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.voice_memos v
  set status = 'visible'
  where v.id = memo and v.author_id = auth.uid() and v.status = 'pending';
  if not found then
    raise exception 'Memo not found' using errcode = 'P0002';
  end if;
end;
$$;

create function public.delete_memo(memo uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  key text;
begin
  delete from public.voice_memos v
  using public.memorials m
  where v.id = memo
    and m.id = v.memorial_id
    and (v.author_id = auth.uid() or m.owner_id = auth.uid())
  returning v.storage_key into key;
  if key is null then
    raise exception 'Memo not found' using errcode = 'P0002';
  end if;
  return key;
end;
$$;

create function public.set_memo_hidden(memo uuid, hidden boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.voice_memos v
  set status = case when hidden then 'hidden_by_owner' else 'visible' end
  from public.memorials m
  where v.id = memo
    and m.id = v.memorial_id
    and m.owner_id = auth.uid()
    and v.status in ('visible', 'hidden_by_owner');
  if not found then
    raise exception 'Memo not found' using errcode = 'P0002';
  end if;
end;
$$;

create function public.memo_storage_key(memo uuid)
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select case v.content_type when 'audio/mp4' then 'memos/' || v.id::text || '.m4a'
                             else 'memos/' || v.id::text || '.webm' end
  from public.voice_memos v
  where v.id = memo;
$$;

create or replace function public.take_media_trash(max_items integer default 20)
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
  delete from public.voice_memos v
  where v.status = 'pending' and v.created_at < now() - interval '1 hour';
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

drop function public.admin_storage();

create function public.admin_storage()
returns table (used_bytes bigint, cap_bytes bigint, warn_bytes bigint, photos bigint, trash bigint, memos bigint)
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
    (select count(*) from public.media_trash),
    (select count(*) from public.voice_memos);
end;
$$;

revoke all on function public.reserve_memo_upload(uuid, integer, integer, text) from public, anon, authenticated;
revoke all on function public.confirm_memo_upload(uuid) from public, anon, authenticated;
revoke all on function public.delete_memo(uuid) from public, anon, authenticated;
revoke all on function public.set_memo_hidden(uuid, boolean) from public, anon, authenticated;
revoke all on function public.memo_storage_key(uuid) from public, anon, authenticated;
revoke all on function public.admin_storage() from public, anon, authenticated;
grant execute on function public.reserve_memo_upload(uuid, integer, integer, text) to authenticated;
grant execute on function public.confirm_memo_upload(uuid) to authenticated;
grant execute on function public.delete_memo(uuid) to authenticated;
grant execute on function public.set_memo_hidden(uuid, boolean) to authenticated;
grant execute on function public.memo_storage_key(uuid) to anon, authenticated;
grant execute on function public.admin_storage() to authenticated;
