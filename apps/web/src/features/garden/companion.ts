import type { Companion } from '@/core/memorial';
import type { View } from './view';

export type CompanionSpot = 'basket' | 'stone';

export const COMPANION_SPOTS: Record<CompanionSpot, { x: number; base: number }> = {
  basket: { x: 620, base: 446 },
  stone: { x: 404, base: 194 },
};

type Area = { dx: number; top: number; width: number };

const CAT_AREA: Record<CompanionSpot, Area> = {
  basket: { dx: -34, top: 40, width: 68 },
  stone: { dx: -26, top: 36, width: 62 },
};

const DOG_AREA: Record<CompanionSpot, Area> = {
  basket: { dx: -38, top: 42, width: 76 },
  stone: { dx: -37, top: 36, width: 68 },
};

const BIRD_AREA: Record<CompanionSpot, Area> = {
  basket: { dx: -28, top: 78, width: 62 },
  stone: { dx: -28, top: 30, width: 52 },
};

export function companionSpot(view: View): CompanionSpot {
  return view.x + view.width >= COMPANION_SPOTS.basket.x + 40 ? 'basket' : 'stone';
}

export function companionBox(view: View, companion: Companion = 'cat_calico') {
  const spot = companionSpot(view);
  const { x, base } = COMPANION_SPOTS[spot];
  const area = (
    companion === 'bird_sparrow' ? BIRD_AREA : companion === 'dog_corgi' ? DOG_AREA : CAT_AREA
  )[spot];
  return { x: x + area.dx, y: base - area.top, width: area.width, height: area.top + 4 };
}
