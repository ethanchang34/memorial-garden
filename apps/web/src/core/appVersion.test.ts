import { describe, expect, it } from 'vitest';
import { isNewerBuild, safeToReload } from './appVersion';

describe('app version', () => {
  it('spots a newer deploy', () => {
    expect(isNewerBuild('abc', { id: 'def' })).toBe(true);
    expect(isNewerBuild('abc', { id: 'abc' })).toBe(false);
    expect(isNewerBuild('abc', { id: '' })).toBe(false);
    expect(isNewerBuild('abc', null)).toBe(false);
    expect(isNewerBuild('abc', '<html>')).toBe(false);
  });

  it('only reloads where nothing can be lost', () => {
    expect(safeToReload('/m/rosa-2024', false)).toBe(true);
    expect(safeToReload('/', false)).toBe(true);
    expect(safeToReload('/m/rosa-2024', true)).toBe(false);
    expect(safeToReload('/m/rosa-2024/edit', false)).toBe(false);
    expect(safeToReload('/memorials/new', false)).toBe(false);
    expect(safeToReload('/settings/profile', false)).toBe(false);
    expect(safeToReload('/contact', false)).toBe(false);
  });
});
