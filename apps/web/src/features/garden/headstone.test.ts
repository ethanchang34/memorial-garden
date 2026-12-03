import { describe, expect, it } from 'vitest';
import { flattenPath, HEADSTONE, mossClumps, mossSpecks } from './headstone';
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
