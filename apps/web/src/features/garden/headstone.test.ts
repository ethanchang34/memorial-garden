import { describe, expect, it } from 'vitest';
import { FULL_DAYS, GROWTH_EASE, grimeLevel } from '@/core/weathering';
import {
  baseLine,
  castShadow,
  depthFaces,
  flattenPath,
  HEADSTONE,
  MOSS_START_DAYS,
  mossClumps,
  mossGrowth,
  mossSpecks,
} from './headstone';
import { STONE } from './moss';

describe('headstone moss', () => {
  it('is the same for the same seed and differs between seeds', () => {
    expect(mossClumps(HEADSTONE.crown, 0.6, 5, 7)).toEqual(mossClumps(HEADSTONE.crown, 0.6, 5, 7));
    expect(mossClumps(HEADSTONE.crown, 0.6, 5, 7)).not.toEqual(
      mossClumps(HEADSTONE.crown, 0.6, 6, 7),
    );
  });

  it('is absent on a clean stone and grows with the level', () => {
    expect(mossClumps(HEADSTONE.crown, 0, 5, 7)).toEqual([]);
    expect(mossSpecks([HEADSTONE.crown], 0, 5)).toEqual([]);
    const count = (level: number) => mossClumps(HEADSTONE.crown, level, 5, 7).length;
    expect(count(0.3)).toBeLessThan(count(0.6));
    expect(count(0.6)).toBeLessThan(count(1));
  });

  it('clings to the stone edge it grows from', () => {
    for (const clump of mossClumps(HEADSTONE.crown, 1, 5, 7)) {
      expect(clump.x).toBeGreaterThan(STONE.left - 12);
      expect(clump.x).toBeLessThan(STONE.right + 12);
      expect(clump.y).toBeGreaterThan(STONE.top - 12);
    }
  });
});

describe('flattenPath', () => {
  it('follows straight and curved segments', () => {
    const [run] = flattenPath('M0 0 L10 0 Q20 0 20 10');
    expect(run![0]).toEqual({ x: 0, y: 0 });
    expect(run!.at(-1)).toEqual({ x: 20, y: 10 });
    expect(run!.length).toBe(14);
  });
});

describe('mossGrowth', () => {
  const start = (MOSS_START_DAYS / FULL_DAYS) ** GROWTH_EASE;
  const now = new Date('2026-12-03T12:00:00Z');
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

  it('leaves a stone cleaned in the last few days bare', () => {
    for (const days of [0, 0.2, 1, 4.9]) {
      const g = mossGrowth(grimeLevel(daysAgo(days), now), start);
      expect(g).toBe(0);
      expect(mossClumps(HEADSTONE.crown, Math.min(1, g * 1.15), 5, 7)).toEqual([]);
      expect(mossSpecks([HEADSTONE.crown, HEADSTONE.foot], g, 5)).toEqual([]);
    }
  });

  it('starts growing after about a week and reaches full at 60 days', () => {
    expect(mossGrowth(grimeLevel(daysAgo(8), now), start)).toBeGreaterThan(0);
    expect(mossGrowth(grimeLevel(daysAgo(60), now), start)).toBe(1);
  });
});

describe('depthFaces', () => {
  it('gives a square slab a lit top and a shaded right side, and nothing on the left or bottom', () => {
    const faces = depthFaces('M0 10 L0 0 L10 0 L10 10Z', { x: 6, y: -5 });
    expect(faces.map((face) => face.light)).toEqual([0, 1]);
    expect(faces[1]!.d).toBe('M0 0 L10 0 L16 -5 L6 -5Z');
    expect(faces[0]!.d).toBe('M10 0 L10 10 L16 5 L16 -5Z');
  });

  it('works the same whichever way the outline is drawn', () => {
    const one = depthFaces('M0 10 L0 0 L10 0 L10 10Z', { x: 6, y: -5 });
    const other = depthFaces('M0 10 L10 10 L10 0 L0 0Z', { x: 6, y: -5 });
    expect(other.map((face) => face.light)).toEqual(one.map((face) => face.light));
  });

  it('follows arcs, so a ring gets edges too', () => {
    const [run] = flattenPath('M0 0 A10 10 0 0 1 20 0');
    expect(run!.length).toBeGreaterThan(4);
    expect(Math.min(...run!.map((pt) => pt.y))).toBeCloseTo(-10, 0);
  });

  it('draws the base line along the bottom and up the side', () => {
    expect(baseLine('M0 10 L0 0 L10 0 L10 10Z', { x: 6, y: -5 })).toBe('M0 10 L10 10 L16 5');
  });
});

describe('castShadow', () => {
  it('starts exactly at the bottom corners of the stone', () => {
    expect(castShadow(HEADSTONE.face)).toBe('M332 392 L468 392 L452 399.5 L306 399.5Z');
    expect(castShadow('M342 392 L342 218 L458 218 L458 392Z')).toBe(
      'M342 392 L458 392 L442 399.5 L316 399.5Z',
    );
  });
});
