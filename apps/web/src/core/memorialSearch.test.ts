import { describe, expect, it } from 'vitest';
import { searchQuery } from './memorial';

describe('searchQuery', () => {
  it('trims and collapses spaces', () => {
    expect(searchQuery('  Rosa   Martínez ')).toBe('Rosa Martínez');
  });

  it('needs at least two characters and at most 100', () => {
    expect(searchQuery(' r ')).toBeNull();
    expect(searchQuery('x'.repeat(101))).toBeNull();
    expect(searchQuery('Jo')).toBe('Jo');
  });
});
