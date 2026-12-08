alter table public.reports add column alerted_at timestamptz;
alter table public.support_requests add column alerted_at timestamptz;

create index reports_unalerted_idx on public.reports (created_at) where alerted_at is null;
create index support_requests_unalerted_idx on public.support_requests (created_at)
  where alerted_at is null;

update public.reports set alerted_at = created_at where alerted_at is null;
update public.support_requests set alerted_at = created_at where alerted_at is null;
