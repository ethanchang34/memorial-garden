import { describe, expect, it } from 'vitest';
import { COMPANIONS, COMPANION_ANIMALS, companionAnimal } from './memorial';

describe('companions', () => {
  it('lists every coat once, grouped by animal', () => {
    expect(new Set(COMPANIONS).size).toBe(COMPANIONS.length);
    expect(COMPANIONS).toHaveLength(Object.values(COMPANION_ANIMALS).flat().length);
  });

  it('knows which animal each coat belongs to', () => {
    expect(companionAnimal('cat_tuxedo')).toBe('cat');
    expect(companionAnimal('dog_corgi_tricolor')).toBe('corgi');
    expect(companionAnimal('rabbit_brown')).toBe('rabbit');
    expect(companionAnimal('bird_robin')).toBe('bird');
    expect(companionAnimal('none')).toBe('none');
  });
});
