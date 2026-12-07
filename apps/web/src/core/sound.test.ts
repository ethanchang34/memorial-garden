import { describe, expect, it } from 'vitest';
import { soundEnabled, storedSoundPreference } from './sound';

describe('sound preference', () => {
  it('is on until the visitor turns it off', () => {
    expect(soundEnabled(null)).toBe(true);
    expect(soundEnabled('on')).toBe(true);
    expect(soundEnabled('off')).toBe(false);
  });

  it('round-trips through storage', () => {
    expect(soundEnabled(storedSoundPreference(false))).toBe(false);
    expect(soundEnabled(storedSoundPreference(true))).toBe(true);
  });
});
