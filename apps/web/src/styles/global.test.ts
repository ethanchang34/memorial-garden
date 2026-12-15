import { describe, expect, it } from 'vitest';
import css from './global.css?raw';

describe('global.css', () => {
  it('has no :has() rules, which make the browser restyle the whole garden on any page change', () => {
    expect(css).not.toMatch(/:has\(/);
  });
});
