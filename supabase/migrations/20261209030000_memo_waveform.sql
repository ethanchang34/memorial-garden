alter table public.voice_memos
  add column waveform smallint[] check (
    waveform is null
    or (
      array_length(waveform, 1) between 16 and 96
      and 0 <= all (waveform)
      and 100 >= all (waveform)
    )
  );

grant select (waveform) on public.voice_memos to anon, authenticated;

create function public.set_memo_waveform(memo uuid, bars smallint[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    update public.voice_memos v
    set waveform = bars
    where v.id = memo and v.author_id = auth.uid() and v.status = 'pending';
  exception when check_violation then
    raise exception 'Invalid waveform' using errcode = '22023', hint = 'memo_invalid';
  end;
  if not found then
    raise exception 'Memo not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.set_memo_waveform(uuid, smallint[]) from public, anon, authenticated;
grant execute on function public.set_memo_waveform(uuid, smallint[]) to authenticated;
