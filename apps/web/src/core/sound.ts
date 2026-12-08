export const SOUND_EFFECTS = ['flower', 'candle', 'incense', 'clean', 'open', 'close'] as const;

export type SoundEffect = (typeof SOUND_EFFECTS)[number];

export type SoundChannel = 'music' | 'effects';

export interface SoundPlayer {
  preload(): void;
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
