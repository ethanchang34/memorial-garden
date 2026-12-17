import { describe, expect, it } from 'vitest';
import { COMPANIONS, COMPANION_ANIMALS, companionAnimal, knownCompanion } from './memorial';

describe('companions', () => {
  it('lists every coat once, grouped by animal', () => {
    expect(new Set(COMPANIONS).size).toBe(COMPANIONS.length);
    expect(COMPANIONS).toHaveLength(Object.values(COMPANION_ANIMALS).flat().length);
  });

  it('shows a known companion even when a newer one was saved', () => {
    expect(knownCompanion('dog_husky')).toBe('dog_husky');
    expect(knownCompanion('dog_greyhound')).toBe('dog_mixed');
    expect(knownCompanion('cat_siamese')).toBe('cat_calico');
    expect(knownCompanion('bird_wren')).toBe('bird_sparrow');
    expect(knownCompanion('rabbit_lop')).toBe('rabbit_brown');
    expect(knownCompanion('turtle_box')).toBe('none');
  });

  it('knows which animal each coat belongs to', () => {
    expect(companionAnimal('cat_tuxedo')).toBe('cat');
    expect(companionAnimal('dog_corgi_tricolor')).toBe('dog');
    expect(companionAnimal('rabbit_brown')).toBe('rabbit');
    expect(companionAnimal('bird_robin')).toBe('bird');
    expect(companionAnimal('none')).toBe('none');
  });
});
