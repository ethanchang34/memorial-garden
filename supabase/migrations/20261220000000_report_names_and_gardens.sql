alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('memorial', 'note', 'voice_memo', 'photo', 'profile'));

alter table public.reports drop constraint reports_reason_check;
alter table public.reports add constraint reports_reason_check
  check (reason in ('hurtful', 'spam', 'private', 'not_about', 'fake', 'other'));

create or replace function public.report_content(target_type text, target_id uuid, reason text, details text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  reporter uuid := auth.uid();
  clean text := nullif(btrim(details), '');
  report_id uuid;
  found_target boolean;
begin
  if reporter is null or coalesce(
    (nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean,
    false
  ) then
    raise exception 'Sign in to report' using errcode = '42501', hint = 'report_needs_account';
  end if;

  if not exists (select 1 from public.profiles p where p.id = reporter and p.status = 'active') then
    raise exception 'Reporter not allowed' using errcode = '42501';
  end if;

  if target_type is null or target_type not in ('note', 'photo', 'voice_memo', 'memorial', 'profile') then
    raise exception 'Unknown report target' using errcode = '22023';
  end if;

  if reason is null
    or reason not in ('hurtful', 'spam', 'private', 'not_about', 'fake', 'other')
    or (reason = 'fake' and target_type <> 'memorial')
    or (reason = 'not_about' and target_type in ('memorial', 'profile')) then
    raise exception 'Unknown reason' using errcode = '22023';
  end if;

  if clean is not null and (char_length(clean) > 500 or clean ~ '[\u0001-\u0009\u000B-\u001F\u007F]') then
    raise exception 'Details can be up to 500 characters' using errcode = '22023', hint = 'report_details_invalid';
  end if;

  found_target := case target_type
    when 'note' then exists (
      select 1 from public.notes n
      join public.memorials m on m.id = n.memorial_id
      where n.id = report_content.target_id and n.status = 'visible' and m.status = 'published'
        and n.author_id is distinct from reporter
    )
    when 'photo' then exists (
      select 1 from public.memorial_photos ph
      join public.memorials m on m.id = ph.memorial_id
      where ph.id = report_content.target_id and ph.status = 'visible' and m.status = 'published'
        and ph.uploader_id is distinct from reporter
    )
    when 'voice_memo' then exists (
      select 1 from public.voice_memos v
      join public.memorials m on m.id = v.memorial_id
      where v.id = report_content.target_id and v.status = 'visible' and m.status = 'published'
        and v.author_id is distinct from reporter
    )
    when 'memorial' then exists (
      select 1 from public.memorials m
      where m.id = report_content.target_id and m.status = 'published'
        and m.owner_id is distinct from reporter
    )
    else report_content.target_id is distinct from reporter and exists (
      select 1 from public.profiles p
      where p.id = report_content.target_id and p.status = 'active'
        and (
          exists (
            select 1 from public.notes n
            join public.memorials m on m.id = n.memorial_id
            where n.author_id = p.id and n.status = 'visible' and m.status = 'published'
          )
          or exists (
            select 1 from public.voice_memos v
            join public.memorials m on m.id = v.memorial_id
            where v.author_id = p.id and v.status = 'visible' and m.status = 'published'
          )
        )
    )
  end;
  if not found_target then
    raise exception '%', case target_type when 'note' then 'Note not found'
                                          when 'photo' then 'Photo not found'
                                          when 'voice_memo' then 'Memo not found'
                                          when 'memorial' then 'Memorial not found'
                                          else 'Name not found' end
      using errcode = 'P0002';
  end if;

  if (
    select count(*) from public.reports r
    where r.reporter_id = reporter and r.created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'Report limit reached' using errcode = 'P0001', hint = 'report_rate_limit';
  end if;

  begin
    insert into public.reports (reporter_id, target_type, target_id, reason, details)
    values (reporter, report_content.target_type, report_content.target_id, reason, clean)
    returning id into report_id;
  exception when unique_violation then
    raise exception 'Already reported' using errcode = 'P0001', hint = 'already_reported';
  end;

  return report_id;
end;
$$;

create function public.admin_memorial_report_queue()
returns table (
  memorial_id uuid,
  memorial_slug text,
  memorial_name text,
  epitaph text,
  status text,
  created_at timestamptz,
  owner_id uuid,
  owner_name text,
  owner_status text,
  report_count integer,
  reasons text[],
  details text[],
  first_reported_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();

  return query
    select
      m.id,
      m.slug,
      m.full_name,
      m.epitaph,
      m.status,
      m.created_at,
      m.owner_id,
      p.display_name,
      p.status,
      count(*)::integer,
      array_agg(distinct r.reason order by r.reason),
      coalesce(array_agg(r.details order by r.created_at) filter (where r.details is not null), '{}'),
      min(r.created_at)
    from public.reports r
    join public.memorials m on m.id = r.target_id
    left join public.profiles p on p.id = m.owner_id
    where r.target_type = 'memorial' and r.status = 'open'
    group by m.id, p.id
    order by count(*) desc, min(r.created_at);
end;
$$;

create function public.admin_resolve_memorial_reports(target uuid, decision text, reason text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  admin uuid := private.require_admin();
  clean text := btrim(reason);
  garden public.memorials%rowtype;
  owner_row public.profiles%rowtype;
  resolved integer;
begin
  if decision is null or decision not in ('dismiss', 'remove', 'remove_and_suspend') then
    raise exception 'Unknown decision' using errcode = '22023';
  end if;
  if clean is null or char_length(clean) not between 1 and 500 then
    raise exception 'Give a reason' using errcode = '22023', hint = 'admin_reason_required';
  end if;

  select * into garden from public.memorials where id = target for update;
  if not found then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;

  if decision in ('remove', 'remove_and_suspend') and garden.status <> 'removed' then
    update public.memorials set status = 'removed' where id = garden.id;
    insert into public.admin_actions (admin_id, action, target_type, target_id, reason, before, after)
    values (admin, 'remove_memorial', 'memorial', garden.id, clean,
            jsonb_build_object('status', garden.status), jsonb_build_object('status', 'removed'));
  end if;

  if decision = 'remove_and_suspend' and garden.owner_id is not null then
    select * into owner_row from public.profiles where id = garden.owner_id for update;
    if found and owner_row.status = 'active' and not owner_row.is_admin then
      update public.profiles set status = 'suspended' where id = owner_row.id;
      insert into public.admin_actions (admin_id, action, target_type, target_id, reason, before, after)
      values (admin, 'suspend_user', 'profile', owner_row.id, clean,
              jsonb_build_object('status', owner_row.status), jsonb_build_object('status', 'suspended'));
    end if;
  end if;

  update public.reports r
  set status = case when decision = 'dismiss' then 'dismissed' else 'actioned' end,
      resolved_by = admin
  where r.target_type = 'memorial' and r.target_id = garden.id and r.status = 'open';
  get diagnostics resolved = row_count;

  insert into public.admin_actions (admin_id, action, target_type, target_id, reason, after)
  values (admin, case when decision = 'dismiss' then 'dismiss_reports' else 'resolve_reports' end,
          'memorial', garden.id, clean, jsonb_build_object('reports', resolved, 'decision', decision));

  return resolved;
end;
$$;

create function public.admin_name_report_queue()
returns table (
  profile_id uuid,
  display_name text,
  status text,
  report_count integer,
  reasons text[],
  details text[],
  first_reported_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();

  return query
    select
      p.id,
      p.display_name,
      p.status,
      count(*)::integer,
      array_agg(distinct r.reason order by r.reason),
      coalesce(array_agg(r.details order by r.created_at) filter (where r.details is not null), '{}'),
      min(r.created_at)
    from public.reports r
    join public.profiles p on p.id = r.target_id
    where r.target_type = 'profile' and r.status = 'open'
    group by p.id
    order by count(*) desc, min(r.created_at);
end;
$$;

create function public.admin_resolve_name_reports(target uuid, decision text, reason text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  admin uuid := private.require_admin();
  clean text := btrim(reason);
  person public.profiles%rowtype;
  resolved integer;
begin
  if decision is null or decision not in ('dismiss', 'remove', 'remove_and_suspend') then
    raise exception 'Unknown decision' using errcode = '22023';
  end if;
  if clean is null or char_length(clean) not between 1 and 500 then
    raise exception 'Give a reason' using errcode = '22023', hint = 'admin_reason_required';
  end if;

  select * into person from public.profiles where id = target for update;
  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  if decision in ('remove', 'remove_and_suspend') and person.display_name <> 'Member' then
    update public.profiles set display_name = 'Member' where id = person.id;
    insert into public.admin_actions (admin_id, action, target_type, target_id, reason, before, after)
    values (admin, 'reset_display_name', 'profile', person.id, clean,
            jsonb_build_object('display_name', person.display_name),
            jsonb_build_object('display_name', 'Member'));
  end if;

  if decision = 'remove_and_suspend' and person.status = 'active' and not person.is_admin then
    update public.profiles set status = 'suspended' where id = person.id;
    insert into public.admin_actions (admin_id, action, target_type, target_id, reason, before, after)
    values (admin, 'suspend_user', 'profile', person.id, clean,
            jsonb_build_object('status', person.status), jsonb_build_object('status', 'suspended'));
  end if;

  update public.reports r
  set status = case when decision = 'dismiss' then 'dismissed' else 'actioned' end,
      resolved_by = admin
  where r.target_type = 'profile' and r.target_id = person.id and r.status = 'open';
  get diagnostics resolved = row_count;

  insert into public.admin_actions (admin_id, action, target_type, target_id, reason, after)
  values (admin, case when decision = 'dismiss' then 'dismiss_reports' else 'resolve_reports' end,
          'profile', person.id, clean, jsonb_build_object('reports', resolved, 'decision', decision));

  return resolved;
end;
$$;

revoke all on function public.admin_memorial_report_queue() from public, anon, authenticated;
revoke all on function public.admin_resolve_memorial_reports(uuid, text, text) from public, anon, authenticated;
revoke all on function public.admin_name_report_queue() from public, anon, authenticated;
revoke all on function public.admin_resolve_name_reports(uuid, text, text) from public, anon, authenticated;
grant execute on function public.admin_memorial_report_queue() to authenticated;
grant execute on function public.admin_resolve_memorial_reports(uuid, text, text) to authenticated;
grant execute on function public.admin_name_report_queue() to authenticated;
grant execute on function public.admin_resolve_name_reports(uuid, text, text) to authenticated;
