import { companionAnimal, type Companion } from '@/core/memorial';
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

const RABBIT_AREA: Record<CompanionSpot, Area> = {
  basket: { dx: -36, top: 38, width: 74 },
  stone: { dx: -30, top: 36, width: 62 },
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
  const areas = { bird: BIRD_AREA, corgi: DOG_AREA, rabbit: RABBIT_AREA, cat: CAT_AREA };
  const animal = companionAnimal(companion);
  const area = (animal === 'none' ? CAT_AREA : areas[animal])[spot];
  return { x: x + area.dx, y: base - area.top, width: area.width, height: area.top + 4 };
}
