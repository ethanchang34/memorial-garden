import type { Companion } from './memorial';

export const SOUND_EFFECTS = ['flower', 'candle', 'incense', 'clean', 'open', 'close'] as const;

export const COMPANION_SOUNDS = [
  'companion-cat',
  'companion-sparrow',
  'companion-robin',
  'companion-bluebird',
  'companion-corgi',
] as const;

export type CompanionSound = (typeof COMPANION_SOUNDS)[number];

export type SoundEffect = (typeof SOUND_EFFECTS)[number] | CompanionSound;

export function companionSound(companion: Companion): CompanionSound | null {
  if (companion.startsWith('cat_')) return 'companion-cat';
  if (companion === 'bird_sparrow') return 'companion-sparrow';
  if (companion === 'bird_robin') return 'companion-robin';
  if (companion === 'bird_bluebird') return 'companion-bluebird';
  if (companion.startsWith('dog_')) return 'companion-corgi';
  return null;
}

export type SoundChannel = 'music' | 'effects';

export interface SoundPlayer {
  preload(extra?: readonly SoundEffect[]): void;
  play(effect: SoundEffect): void;
  startMusic(): void;
  stopMusic(): void;
}

export const SOUND_PREFERENCE_KEYS: Record<SoundChannel, string> = {
  music: 'memorial-garden:music',
  effects: 'memorial-garden:effects',
};

export const LEGACY_SOUND_PREFERENCE_KEY = 'memorial-garden:sound';

export function channelEnabled(stored: string | null, legacy: string | null): boolean {
  return (stored ?? legacy) !== 'off';
}

export function storedSoundPreference(enabled: boolean): string {
  return enabled ? 'on' : 'off';
}
