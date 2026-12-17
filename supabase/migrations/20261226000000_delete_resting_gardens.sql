alter table public.memorials drop constraint memorials_status_check;
alter table public.memorials add constraint memorials_status_check
  check (status in ('draft', 'published', 'hidden', 'removed', 'deleted'));
alter table public.memorials add column deleted_at timestamptz;
alter table public.memorials add constraint memorials_deleted_at_check
  check ((status = 'deleted') = (deleted_at is not null));

create function public.delete_resting_garden(memorial_id uuid, confirm_name text)
returns timestamptz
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

  select * into target from public.memorials m where m.id = delete_resting_garden.memorial_id for update;
  if not found or target.owner_id is distinct from auth.uid() then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;
  if target.status <> 'hidden' then
    raise exception 'Only resting gardens can be deleted' using errcode = '22023', hint = 'not_resting';
  end if;
  if btrim(coalesce(delete_resting_garden.confirm_name, '')) <> target.full_name then
    raise exception 'The name does not match' using errcode = '22023', hint = 'name_mismatch';
  end if;

  update public.memorials m set status = 'deleted', deleted_at = now() where m.id = target.id;
  return now() + interval '30 days';
end;
$$;

create function public.restore_deleted_garden(memorial_id uuid)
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

  select * into target from public.memorials m where m.id = restore_deleted_garden.memorial_id for update;
  if not found or target.owner_id is distinct from auth.uid() then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;
  if target.status <> 'deleted' then
    raise exception 'Only deleted gardens can be restored' using errcode = '22023', hint = 'not_deleted';
  end if;

  update public.memorials m set status = 'hidden', deleted_at = null where m.id = target.id;
  return 'hidden';
end;
$$;

create function private.purge_deleted_gardens()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  purged integer;
begin
  with gone as (
    delete from public.memorials m
    where m.status = 'deleted' and m.deleted_at < now() - interval '30 days'
    returning 1
  )
  select count(*)::integer into purged from gone;
  return purged;
end;
$$;

revoke all on function public.delete_resting_garden(uuid, text) from public, anon, authenticated;
grant execute on function public.delete_resting_garden(uuid, text) to authenticated;
revoke all on function public.restore_deleted_garden(uuid) from public, anon, authenticated;
grant execute on function public.restore_deleted_garden(uuid) to authenticated;
revoke all on function private.purge_deleted_gardens() from public, anon, authenticated;

select cron.schedule('purge-deleted-gardens', '41 3 * * *', 'select private.purge_deleted_gardens()');
