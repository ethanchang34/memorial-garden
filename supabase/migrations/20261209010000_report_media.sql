create function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_admin and p.status = 'active'
  );
$$;

revoke all on function public.is_active_admin() from public, anon, authenticated;
grant execute on function public.is_active_admin() to anon, authenticated;

alter policy "People see shared photos, and owners see all photos on their memorials"
  on public.memorial_photos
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
    or (select public.is_active_admin())
  );

alter policy "People hear shared memos, their own, and memos on their memorials"
  on public.voice_memos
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
    or (select public.is_active_admin())
  );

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

  if target_type is null or target_type not in ('note', 'photo', 'voice_memo') then
    raise exception 'Notes, photos and voice memos can be reported' using errcode = '22023';
  end if;

  if reason is null or reason not in ('hurtful', 'spam', 'private', 'not_about', 'other') then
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
    else exists (
      select 1 from public.voice_memos v
      join public.memorials m on m.id = v.memorial_id
      where v.id = report_content.target_id and v.status = 'visible' and m.status = 'published'
        and v.author_id is distinct from reporter
    )
  end;
  if not found_target then
    raise exception '%', case target_type when 'note' then 'Note not found'
                                          when 'photo' then 'Photo not found'
                                          else 'Memo not found' end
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

create function public.admin_media_report_queue()
returns table (
  target_type text,
  target_id uuid,
  status text,
  caption text,
  duration_ms integer,
  created_at timestamptz,
  author_id uuid,
  author_name text,
  author_status text,
  memorial_slug text,
  memorial_name text,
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
    with media as (
      select 'photo'::text as kind, ph.id, ph.status, ph.caption, null::integer as duration_ms,
             ph.created_at, ph.uploader_id as author_id, ph.memorial_id
      from public.memorial_photos ph
      union all
      select 'voice_memo', v.id, v.status, null, v.duration_ms, v.created_at, v.author_id, v.memorial_id
      from public.voice_memos v
    )
    select
      media.kind,
      media.id,
      media.status,
      media.caption,
      media.duration_ms,
      media.created_at,
      media.author_id,
      p.display_name,
      p.status,
      m.slug,
      m.full_name,
      count(*)::integer,
      array_agg(distinct r.reason order by r.reason),
      coalesce(array_agg(r.details order by r.created_at) filter (where r.details is not null), '{}'),
      min(r.created_at)
    from public.reports r
    join media on media.kind = r.target_type and media.id = r.target_id
    join public.memorials m on m.id = media.memorial_id
    left join public.profiles p on p.id = media.author_id
    where r.status = 'open'
    group by media.kind, media.id, media.status, media.caption, media.duration_ms, media.created_at,
             media.author_id, p.id, m.id
    order by count(*) desc, min(r.created_at);
end;
$$;

create function public.admin_resolve_media_reports(kind text, target uuid, decision text, reason text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  admin uuid := private.require_admin();
  clean text := btrim(reason);
  before_status text;
  author uuid;
  author_row public.profiles%rowtype;
  resolved integer;
begin
  if kind is null or kind not in ('photo', 'voice_memo') then
    raise exception 'Unknown kind' using errcode = '22023';
  end if;
  if decision is null or decision not in ('dismiss', 'remove', 'remove_and_suspend') then
    raise exception 'Unknown decision' using errcode = '22023';
  end if;
  if clean is null or char_length(clean) not between 1 and 500 then
    raise exception 'Give a reason' using errcode = '22023', hint = 'admin_reason_required';
  end if;

  if kind = 'photo' then
    select ph.status, ph.uploader_id into before_status, author
    from public.memorial_photos ph where ph.id = target for update;
  else
    select v.status, v.author_id into before_status, author
    from public.voice_memos v where v.id = target for update;
  end if;
  if before_status is null then
    raise exception 'Not found' using errcode = 'P0002';
  end if;

  if decision in ('remove', 'remove_and_suspend') and before_status <> 'removed' then
    if kind = 'photo' then
      update public.memorial_photos set status = 'removed' where id = target;
    else
      update public.voice_memos set status = 'removed' where id = target;
    end if;
    insert into public.admin_actions (admin_id, action, target_type, target_id, reason, before, after)
    values (admin, 'remove_' || kind, kind, target, clean,
            jsonb_build_object('status', before_status), jsonb_build_object('status', 'removed'));
  end if;

  if decision = 'remove_and_suspend' and author is not null then
    select * into author_row from public.profiles where id = author for update;
    if found and author_row.status = 'active' and not author_row.is_admin then
      update public.profiles set status = 'suspended' where id = author;
      insert into public.admin_actions (admin_id, action, target_type, target_id, reason, before, after)
      values (admin, 'suspend_user', 'profile', author, clean,
              jsonb_build_object('status', author_row.status), jsonb_build_object('status', 'suspended'));
    end if;
  end if;

  update public.reports r
  set status = case when decision = 'dismiss' then 'dismissed' else 'actioned' end,
      resolved_by = admin
  where r.target_type = kind and r.target_id = target and r.status = 'open';
  get diagnostics resolved = row_count;

  insert into public.admin_actions (admin_id, action, target_type, target_id, reason, after)
  values (admin, case when decision = 'dismiss' then 'dismiss_reports' else 'resolve_reports' end,
          kind, target, clean, jsonb_build_object('reports', resolved, 'decision', decision));

  return resolved;
end;
$$;

revoke all on function public.admin_media_report_queue() from public, anon, authenticated;
revoke all on function public.admin_resolve_media_reports(text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.admin_media_report_queue() to authenticated;
grant execute on function public.admin_resolve_media_reports(text, uuid, text, text) to authenticated;
