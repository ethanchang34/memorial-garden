create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  if exists (select 1 from public.profiles where id = me and is_admin) then
    raise exception 'Admins remove their admin role before deleting their account'
      using errcode = '42501', hint = 'admin';
  end if;

  update public.flowers set message = null where placed_by = me and message is not null;
  delete from public.memorials where owner_id = me and status = 'draft';
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;
