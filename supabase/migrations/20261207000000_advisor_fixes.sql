alter policy "Signed-in users create their own drafts" on public.memorials
  with check (
    (select auth.uid()) = owner_id
    and not coalesce(
      (nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean,
      false
    )
  );

alter policy "Owners edit their own memorials" on public.memorials
  using (
    (select auth.uid()) = owner_id
    and status in ('draft', 'published')
    and not coalesce(
      (nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean,
      false
    )
  )
  with check ((select auth.uid()) = owner_id);

alter policy "Users can update their own profile" on public.profiles
  using (
    (select auth.uid()) = id
    and not coalesce(
      (nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean,
      false
    )
  )
  with check ((select auth.uid()) = id);

alter policy "Members write their own notes" on public.notes
  with check (
    (select auth.uid()) = author_id
    and not coalesce(
      (nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean,
      false
    )
  );

alter policy "Authors edit their own notes" on public.notes
  using (
    (select auth.uid()) = author_id
    and status <> 'removed'
    and not coalesce(
      (nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean,
      false
    )
  )
  with check ((select auth.uid()) = author_id);

alter policy "Authors delete their own notes" on public.notes
  using (
    (select auth.uid()) = author_id
    and not coalesce(
      (nullif((select current_setting('request.jwt.claims', true)), '')::jsonb ->> 'is_anonymous')::boolean,
      false
    )
  );

drop policy "Anyone can read published memorials" on public.memorials;
drop policy "Owners can read their own memorials" on public.memorials;
create policy "People read shared memorials and their own" on public.memorials
  for select to anon, authenticated
  using (status = 'published' or (select auth.uid()) = owner_id);

drop policy "Anyone can read visible notes on shared memorials" on public.notes;
drop policy "Authors can read their own notes" on public.notes;
drop policy "Owners can read notes on their memorials" on public.notes;
create policy "People read shared notes, their own, and notes on their memorials" on public.notes
  for select to anon, authenticated
  using (
    (
      status = 'visible'
      and exists (
        select 1 from public.memorials m where m.id = notes.memorial_id and m.status = 'published'
      )
    )
    or ((select auth.uid()) = author_id and status <> 'removed')
    or (
      status <> 'removed'
      and exists (
        select 1 from public.memorials m
        where m.id = notes.memorial_id and m.owner_id = (select auth.uid())
      )
    )
  );

drop policy "Admins see every report" on public.reports;
drop policy "Reporters see their own reports" on public.reports;
create policy "Reporters see their own reports and admins see all" on public.reports
  for select to authenticated
  using (
    (select auth.uid()) = reporter_id
    or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin)
  );

create index admin_actions_admin_id_idx on public.admin_actions (admin_id);
create index candles_lit_by_idx on public.candles (lit_by);
create index cleanings_cleaned_by_idx on public.cleanings (cleaned_by);
create index flowers_placed_by_idx on public.flowers (placed_by);
create index incense_sticks_lit_by_idx on public.incense_sticks (lit_by);
create index reports_resolved_by_idx on public.reports (resolved_by);
