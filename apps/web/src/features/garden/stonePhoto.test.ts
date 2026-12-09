import { describe, expect, it } from 'vitest';
import { cardSize, deckledRect, STONE_PHOTO } from './stonePhoto';

describe('stone photo card', () => {
  it('fits landscape and portrait photos inside the card limits', () => {
    const wide = cardSize(2048, 1365);
    expect(wide.photoWidth).toBeCloseTo(STONE_PHOTO.maxWidth, 0);
    expect(wide.photoHeight).toBeLessThan(STONE_PHOTO.maxHeight);
    const tall = cardSize(1365, 2048);
    expect(tall.photoHeight).toBeCloseTo(STONE_PHOTO.maxHeight, 0);
    expect(tall.width).toBe(tall.photoWidth + STONE_PHOTO.border * 2);
  });

  it('draws a closed rippled edge with many small curves', () => {
    const d = deckledRect(37, 30);
    expect(d.startsWith('M-18.5 -30')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    expect((d.match(/Q/g) ?? []).length).toBeGreaterThan(50);
  });
});
