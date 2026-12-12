alter table public.memorials
  drop constraint memorials_companion_check,
  add constraint memorials_companion_check
    check (companion in (
      'none',
      'cat_calico', 'cat_tabby', 'cat_ginger', 'cat_black', 'cat_tuxedo', 'cat_grey',
      'bird_sparrow', 'bird_robin', 'bird_bluebird',
      'dog_corgi', 'dog_corgi_tricolor',
      'dog_golden', 'dog_lab_yellow', 'dog_lab_black', 'dog_lab_chocolate', 'dog_shepherd',
      'dog_beagle', 'dog_dachshund', 'dog_pug', 'dog_husky', 'dog_collie', 'dog_mixed',
      'rabbit_brown', 'rabbit_white', 'rabbit_grey', 'rabbit_black', 'rabbit_dutch'
    ));
