alter table public.memorials
  add column stone_shape text not null default 'arch'
    constraint memorials_stone_shape_check
    check (stone_shape in (
      'arch', 'slab', 'tablet', 'serpentine', 'gothic', 'cross', 'celtic', 'pillar', 'stele'
    )),
  add column stone_carving text not null default 'wreath'
    constraint memorials_stone_carving_check
    check (stone_carving in (
      'wreath', 'none', 'cross', 'star_of_david', 'crescent', 'lotus', 'dharma_wheel', 'om'
    ));

grant update (stone_shape, stone_carving) on public.memorials to authenticated;
