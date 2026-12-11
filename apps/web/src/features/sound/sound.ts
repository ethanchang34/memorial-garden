import { useEffect, useSyncExternalStore } from 'react';
import { createHowlerSound } from '@/adapters/howler';
import {
  channelEnabled,
  LEGACY_SOUND_PREFERENCE_KEY,
  SOUND_PREFERENCE_KEYS,
  storedSoundPreference,
  type SoundChannel,
  type SoundEffect,
  type SoundPlayer,
} from '@/core/sound';

const GESTURES = ['click', 'touchend', 'keydown'] as const;

const listeners = new Set<() => void>();
const memory = new Map<string, string>();
let player: SoundPlayer | null = null;

function sound() {
  player ??= createHowlerSound();
  return player;
}

function read(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function isEnabled(channel: SoundChannel) {
  return channelEnabled(read(SOUND_PREFERENCE_KEYS[channel]), read(LEGACY_SOUND_PREFERENCE_KEY));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = () => listener();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useSoundEnabled(channel: SoundChannel) {
  return useSyncExternalStore(
    subscribe,
    () => isEnabled(channel),
    () => true,
  );
}

export function setSoundEnabled(channel: SoundChannel, enabled: boolean) {
  const key = SOUND_PREFERENCE_KEYS[channel];
  const value = storedSoundPreference(enabled);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memory.set(key, value);
  }
  if (channel === 'music') {
    if (enabled) sound().startMusic();
    else sound().stopMusic();
  } else if (enabled) {
    sound().preload();
  }
  for (const listener of listeners) listener();
}

export function playSound(effect: SoundEffect) {
  if (isEnabled('effects')) sound().play(effect);
}

export function useGardenSound(companion: SoundEffect | null = null) {
  const music = useSoundEnabled('music');
  const effects = useSoundEnabled('effects');

  useEffect(() => {
    if (effects) sound().preload(companion ? [companion] : []);
  }, [effects, companion]);

  useEffect(() => {
    if (!music) return;
    const start = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-sound-toggle]')) return;
      if (document.querySelector('[data-sound-toggle][data-state="open"]')) return;
      sound().startMusic();
      stop();
    };
    const stop = () => {
      for (const type of GESTURES) document.removeEventListener(type, start, true);
    };
    for (const type of GESTURES) document.addEventListener(type, start, true);
    return stop;
  }, [music]);

  useEffect(() => () => player?.stopMusic(), []);
}
