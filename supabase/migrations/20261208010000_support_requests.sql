create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid references public.profiles (id) on delete set null,
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  category text not null check (category in ('help', 'memorial', 'ownership', 'privacy', 'payment', 'other')),
  subject text not null check (
    char_length(subject) between 1 and 120
    and subject = btrim(subject)
    and subject !~ '[\u0001-\u001F\u007F]'
  ),
  message text not null check (
    char_length(message) between 1 and 4000
    and message = btrim(message)
    and message !~ '[\u0001-\u0009\u000B-\u001F\u007F]'
  ),
  memorial_link text check (char_length(memorial_link) <= 300 and memorial_link = btrim(memorial_link)),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default clock_timestamp()
);

create index support_requests_requester_idx on public.support_requests (requester_id, created_at);
create index support_requests_open_idx on public.support_requests (created_at) where status = 'open';

alter table public.support_requests enable row level security;

revoke all on public.support_requests from public, anon, authenticated;
grant select on public.support_requests to authenticated;

create policy "Admins read support requests"
  on public.support_requests for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin));

create function public.submit_support_request(
  email text,
  category text,
  subject text,
  message text,
  memorial_link text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  requester uuid := auth.uid();
  clean_email text := lower(btrim(email));
  clean_subject text := btrim(subject);
  clean_message text := btrim(message);
  clean_link text := nullif(btrim(memorial_link), '');
  request_id uuid;
begin
  if requester is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  if (
    select count(*) from public.support_requests r
    where r.requester_id = requester and r.created_at > now() - interval '1 hour'
  ) >= 3 then
    raise exception 'Too many messages' using errcode = 'P0001', hint = 'support_rate_limit';
  end if;

  begin
    insert into public.support_requests (requester_id, email, category, subject, message, memorial_link)
    values (requester, clean_email, category, clean_subject, clean_message, clean_link)
    returning id into request_id;
  exception when check_violation then
    raise exception 'Invalid message' using errcode = '22023', hint = 'support_invalid';
  end;

  return request_id;
end;
$$;

revoke all on function public.submit_support_request(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_support_request(text, text, text, text, text) to authenticated;
