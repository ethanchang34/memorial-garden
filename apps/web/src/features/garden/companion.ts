import type { View } from './view';

export type CompanionSpot = 'basket' | 'stone';

export const COMPANION_SPOTS: Record<CompanionSpot, { x: number; base: number }> = {
  basket: { x: 620, base: 446 },
  stone: { x: 404, base: 194 },
};

export const COMPANION_AREA: Record<CompanionSpot, { dx: number; top: number; width: number }> = {
  basket: { dx: -34, top: 40, width: 68 },
  stone: { dx: -26, top: 36, width: 62 },
};

export function companionSpot(view: View): CompanionSpot {
  return view.x + view.width >= COMPANION_SPOTS.basket.x + 40 ? 'basket' : 'stone';
}

export function companionBox(view: View) {
  const spot = companionSpot(view);
  const { x, base } = COMPANION_SPOTS[spot];
  const area = COMPANION_AREA[spot];
  return { x: x + area.dx, y: base - area.top, width: area.width, height: area.top + 4 };
}
