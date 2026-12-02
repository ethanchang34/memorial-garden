create function public.delete_draft(memorial_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.memorials%rowtype;
begin
  if auth.uid() is null
    or coalesce((nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'is_anonymous')::boolean, false) then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  select * into target from public.memorials where id = memorial_id for update;
  if not found or target.owner_id is distinct from auth.uid() then
    raise exception 'Memorial not found' using errcode = 'P0002';
  end if;

  if target.status <> 'draft' then
    raise exception 'Only drafts can be deleted' using errcode = '42501', hint = 'not_a_draft';
  end if;

  delete from public.memorials where id = memorial_id;
end;
$$;

revoke all on function public.delete_draft(uuid) from public, anon, authenticated;
grant execute on function public.delete_draft(uuid) to authenticated;
