export const SOUND_EFFECTS = ['flower', 'candle', 'incense', 'clean', 'open', 'close'] as const;

export type SoundEffect = (typeof SOUND_EFFECTS)[number];

export interface SoundPlayer {
  preload(): void;
  play(effect: SoundEffect): void;
  startMusic(): void;
  stopMusic(): void;
}

export const SOUND_PREFERENCE_KEY = 'memorial-garden:sound';

export function soundEnabled(stored: string | null): boolean {
  return stored !== 'off';
}

export function storedSoundPreference(enabled: boolean): string {
  return enabled ? 'on' : 'off';
}
