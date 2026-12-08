import { describe, expect, it } from 'vitest';
import { channelEnabled, storedSoundPreference } from './sound';

describe('sound preferences', () => {
  it('are on until the visitor turns them off', () => {
    expect(channelEnabled(null, null)).toBe(true);
    expect(channelEnabled('on', null)).toBe(true);
    expect(channelEnabled('off', null)).toBe(false);
  });

  it('keep an earlier "all sound off" choice until a channel is set', () => {
    expect(channelEnabled(null, 'off')).toBe(false);
    expect(channelEnabled('on', 'off')).toBe(true);
  });

  it('round-trip through storage', () => {
    expect(channelEnabled(storedSoundPreference(false), null)).toBe(false);
    expect(channelEnabled(storedSoundPreference(true), null)).toBe(true);
  });
});
