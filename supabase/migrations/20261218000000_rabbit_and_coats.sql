alter table public.memorials
  drop constraint memorials_companion_check,
  add constraint memorials_companion_check
    check (companion in (
      'none',
      'cat_calico', 'cat_tabby', 'cat_ginger', 'cat_black', 'cat_tuxedo', 'cat_grey',
      'bird_sparrow', 'bird_robin', 'bird_bluebird',
      'dog_corgi', 'dog_corgi_tricolor',
      'rabbit_brown', 'rabbit_white', 'rabbit_grey', 'rabbit_black', 'rabbit_dutch'
    ));
