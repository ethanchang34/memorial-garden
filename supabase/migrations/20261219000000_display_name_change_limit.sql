create table public.display_name_changes (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  changed_at timestamptz not null default now()
);

create index display_name_changes_profile_idx on public.display_name_changes (profile_id, changed_at);

alter table public.display_name_changes enable row level security;
revoke all on public.display_name_changes from public, anon, authenticated;

create function private.limit_display_name_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.display_name is not distinct from old.display_name
    or (select auth.uid()) is distinct from new.id then
    return new;
  end if;

  delete from public.display_name_changes c
  where c.profile_id = new.id and c.changed_at <= now() - interval '1 day';

  if (select count(*) from public.display_name_changes c where c.profile_id = new.id) >= 5 then
    raise exception 'Display name changed too often' using errcode = 'P0001', hint = 'display_name_rate_limit';
  end if;

  insert into public.display_name_changes (profile_id) values (new.id);
  return new;
end;
$$;

revoke all on function private.limit_display_name_changes() from public, anon, authenticated;

create trigger limit_display_name_changes
  before update of display_name on public.profiles
  for each row execute function private.limit_display_name_changes();
