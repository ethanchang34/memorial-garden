begin;
select plan(9);

select has_index('public', 'admin_actions', 'admin_actions_admin_id_idx', array['admin_id']);
select has_index('public', 'candles', 'candles_lit_by_idx', array['lit_by']);
select has_index('public', 'cleanings', 'cleanings_cleaned_by_idx', array['cleaned_by']);
select has_index('public', 'flowers', 'flowers_placed_by_idx', array['placed_by']);
select has_index('public', 'incense_sticks', 'incense_sticks_lit_by_idx', array['lit_by']);
select has_index('public', 'reports', 'reports_resolved_by_idx', array['resolved_by']);

select is(
  (
    select count(*)::int
    from pg_policies
    where schemaname = 'public'
      and tablename in ('memorials', 'notes', 'reports')
      and cmd = 'SELECT'
  ),
  3,
  'memorials, notes and reports each have a single read policy'
);

select is(
  (
    select count(*)::int
    from pg_policies
    where schemaname = 'public'
      and (
        coalesce(qual, '') ~ 'auth\.uid\(\)' and coalesce(qual, '') !~ '\( SELECT auth\.uid\(\)'
        or coalesce(with_check, '') ~ 'auth\.uid\(\)'
          and coalesce(with_check, '') !~ '\( SELECT auth\.uid\(\)'
      )
  ),
  0,
  'policies read auth.uid() once per query'
);

select is(
  (
    select count(*)::int
    from pg_policies
    where schemaname = 'public'
      and (
        coalesce(qual, '') ~ 'NULLIF\(current_setting'
        or coalesce(with_check, '') ~ 'NULLIF\(current_setting'
      )
  ),
  0,
  'policies read the JWT claims once per query'
);

select * from finish();
rollback;
