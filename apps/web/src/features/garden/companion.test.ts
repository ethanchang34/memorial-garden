import { describe, expect, it } from 'vitest';
import { companionBox, companionSpot } from './companion';
import { fitView } from './view';

describe('companion spot', () => {
  it('sleeps in the basket on wide screens and on the stone on phones', () => {
    expect(companionSpot(fitView(1.6))).toBe('basket');
    expect(companionSpot(fitView(0.46))).toBe('stone');
  });

  it('stays inside the visible scene', () => {
    for (const aspect of [0.4, 0.46, 0.75, 1, 1.6, 2.4]) {
      const view = fitView(aspect);
      for (const companion of [
        'cat_calico',
        'bird_sparrow',
        'dog_corgi',
        'dog_dachshund',
        'rabbit_brown',
      ] as const) {
        const box = companionBox(view, companion);
        expect(box.x).toBeGreaterThanOrEqual(view.x);
        expect(box.x + box.width).toBeLessThanOrEqual(view.x + view.width);
        expect(box.y).toBeGreaterThanOrEqual(view.y);
      }
    }
  });
});
