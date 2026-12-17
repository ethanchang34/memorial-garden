import { describe, expect, it } from 'vitest';
import { channelEnabled, companionSound, storedSoundPreference } from './sound';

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

describe('companion sounds', () => {
  it('give every cat coat a meow and every dog breed a boof', () => {
    expect(companionSound('cat_calico')).toBe('companion-cat');
    expect(companionSound('cat_tuxedo')).toBe('companion-cat');
    expect(companionSound('dog_corgi')).toBe('companion-corgi');
    expect(companionSound('dog_corgi_tricolor')).toBe('companion-corgi');
    expect(companionSound('dog_husky')).toBe('companion-corgi');
  });

  it('give each bird its own song', () => {
    expect(companionSound('bird_sparrow')).toBe('companion-sparrow');
    expect(companionSound('bird_robin')).toBe('companion-robin');
    expect(companionSound('bird_bluebird')).toBe('companion-bluebird');
  });

  it('keep the rabbit and an empty garden quiet', () => {
    expect(companionSound('rabbit_dutch')).toBeNull();
    expect(companionSound('none')).toBeNull();
  });
});
