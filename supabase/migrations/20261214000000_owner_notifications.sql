alter table public.profiles
  add column notify_notes boolean not null default true,
  add column notify_voice_memos boolean not null default true,
  add column notify_flower_messages boolean not null default true,
  add column notify_daily_summary boolean not null default false,
  add column summary_sent_on date;

grant update (notify_notes, notify_voice_memos, notify_flower_messages, notify_daily_summary)
  on public.profiles to authenticated;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  memorial_id uuid not null references public.memorials (id) on delete cascade,
  kind text not null check (kind in ('note', 'voice_memo', 'flower_message', 'daily_summary')),
  actor_id uuid references public.profiles (id) on delete set null,
  target_id uuid,
  counts jsonb,
  created_at timestamptz not null default clock_timestamp(),
  read_at timestamptz
);

create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
create index notifications_memorial_idx on public.notifications (memorial_id);
create index notifications_actor_idx on public.notifications (actor_id);

alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant select on public.notifications to authenticated;

create policy "People read their own notifications"
  on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()));

create function private.notify_owner(
  target_memorial uuid, notice_kind text, actor uuid, target uuid
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid;
  wants boolean;
begin
  select m.owner_id,
         case notice_kind
           when 'note' then p.notify_notes
           when 'voice_memo' then p.notify_voice_memos
           when 'flower_message' then p.notify_flower_messages
         end
    into owner, wants
  from public.memorials m
  join public.profiles p on p.id = m.owner_id
  where m.id = target_memorial and m.status = 'published';
  if owner is null or owner = actor or not coalesce(wants, false) then
    return;
  end if;
  insert into public.notifications (recipient_id, memorial_id, kind, actor_id, target_id)
  values (owner, target_memorial, notice_kind, actor, target);
end;
$$;

create function private.notes_notify()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify_owner(new.memorial_id, 'note', new.author_id, new.id);
  return new;
end;
$$;

create function private.voice_memos_notify()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'visible' and (tg_op = 'INSERT' or old.status = 'pending') then
    perform private.notify_owner(new.memorial_id, 'voice_memo', new.author_id, new.id);
  end if;
  return new;
end;
$$;

create function private.flowers_notify()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.message is not null then
    perform private.notify_owner(new.memorial_id, 'flower_message', new.placed_by, new.id);
  end if;
  return new;
end;
$$;

revoke all on function private.notify_owner(uuid, text, uuid, uuid) from public, anon, authenticated;
revoke all on function private.notes_notify() from public, anon, authenticated;
revoke all on function private.voice_memos_notify() from public, anon, authenticated;
revoke all on function private.flowers_notify() from public, anon, authenticated;

create trigger notes_notify after insert on public.notes
  for each row execute function private.notes_notify();
create trigger voice_memos_notify after insert or update of status on public.voice_memos
  for each row execute function private.voice_memos_notify();
create trigger flowers_notify after insert on public.flowers
  for each row execute function private.flowers_notify();

create function private.send_daily_summaries()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  sent integer;
begin
  with due as (
    select p.id, (now() at time zone p.time_zone)::date as local_day
    from public.profiles p
    where p.notify_daily_summary
      and extract(hour from now() at time zone p.time_zone) >= 20
      and p.summary_sent_on is distinct from (now() at time zone p.time_zone)::date
  ),
  marked as (
    update public.profiles p set summary_sent_on = due.local_day
    from due where p.id = due.id
    returning p.id
  ),
  activity as (
    select m.id as memorial_id, m.owner_id,
      (select count(*) from public.candles c
        where c.memorial_id = m.id and c.lit_at > now() - interval '1 day'
          and c.lit_by is distinct from m.owner_id) as candles,
      (select count(*) from public.flowers f
        where f.memorial_id = m.id and f.placed_at > now() - interval '1 day'
          and f.placed_by is distinct from m.owner_id) as flowers,
      (select count(*) from public.incense_sticks i
        where i.memorial_id = m.id and i.lit_at > now() - interval '1 day'
          and i.lit_by is distinct from m.owner_id) as incense,
      (select count(*) from public.cleanings c
        where c.memorial_id = m.id and c.cleaned_at > now() - interval '1 day'
          and c.cleaned_by is distinct from m.owner_id) as cleanings
    from public.memorials m
    join marked on marked.id = m.owner_id
    where m.status = 'published'
  ),
  inserted as (
    insert into public.notifications (recipient_id, memorial_id, kind, counts)
    select owner_id, memorial_id, 'daily_summary',
      jsonb_build_object('candles', candles, 'flowers', flowers, 'incense', incense, 'cleanings', cleanings)
    from activity
    where candles + flowers + incense + cleanings > 0
    returning 1
  )
  select count(*) into sent from inserted;
  delete from public.notifications where created_at < now() - interval '90 days';
  return sent;
end;
$$;

revoke all on function private.send_daily_summaries() from public, anon, authenticated;

select cron.schedule('daily-summaries', '5 * * * *', 'select private.send_daily_summaries()');

create function public.my_notifications()
returns table (
  id uuid,
  kind text,
  memorial_slug text,
  memorial_name text,
  actor_name text,
  counts jsonb,
  created_at timestamptz,
  read_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select n.id, n.kind, m.slug, m.full_name, a.display_name, n.counts, n.created_at, n.read_at
  from public.notifications n
  join public.memorials m on m.id = n.memorial_id and m.status in ('draft', 'published')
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
$$;

create function public.mark_notifications_read()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications set read_at = now()
  where recipient_id = (select auth.uid()) and read_at is null;
$$;

revoke all on function public.my_notifications() from public, anon, authenticated;
revoke all on function public.mark_notifications_read() from public, anon, authenticated;
grant execute on function public.my_notifications() to authenticated;
grant execute on function public.mark_notifications_read() to authenticated;
