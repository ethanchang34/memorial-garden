create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

create function public.memorial_name_key(name text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(name, '')));
$$;

create index memorials_name_search_idx on public.memorials
  using gin (public.memorial_name_key(full_name) extensions.gin_trgm_ops)
  where status = 'published';

create index memorials_published_at_idx on public.memorials (published_at desc)
  where status = 'published';

create function public.search_memorials(query text)
returns setof public.memorials
language sql
stable
security invoker
set search_path = ''
as $$
  with q as (
    select public.memorial_name_key(btrim(query)) as key
  )
  select m.*
  from public.memorials m, q
  where m.status = 'published'
    and char_length(q.key) between 2 and 100
    and (
      public.memorial_name_key(m.full_name) like
        '%' || replace(replace(replace(q.key, '\', '\\'), '%', '\%'), '_', '\_') || '%'
      or extensions.word_similarity(q.key, public.memorial_name_key(m.full_name)) >= 0.5
    )
  order by
    extensions.word_similarity(q.key, public.memorial_name_key(m.full_name)) desc,
    m.published_at desc nulls last
  limit 20;
$$;

revoke all on function public.memorial_name_key(text) from public, anon, authenticated;
grant execute on function public.memorial_name_key(text) to anon, authenticated;
revoke all on function public.search_memorials(text) from public, anon, authenticated;
grant execute on function public.search_memorials(text) to anon, authenticated;
