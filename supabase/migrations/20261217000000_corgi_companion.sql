alter table public.memorials
  drop constraint memorials_companion_check,
  add constraint memorials_companion_check
    check (companion in ('none', 'cat_calico', 'bird_sparrow', 'dog_corgi'));
