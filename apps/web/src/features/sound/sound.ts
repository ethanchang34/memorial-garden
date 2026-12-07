import { useEffect, useSyncExternalStore } from 'react';
import { createHowlerSound } from '@/adapters/howler';
import {
  SOUND_PREFERENCE_KEY,
  soundEnabled,
  storedSoundPreference,
  type SoundEffect,
  type SoundPlayer,
} from '@/core/sound';

const GESTURES = ['click', 'touchend', 'keydown'] as const;

const listeners = new Set<() => void>();
let memory: string | null = null;
let player: SoundPlayer | null = null;

function sound() {
  player ??= createHowlerSound();
  return player;
}

function readStored() {
  try {
    return window.localStorage.getItem(SOUND_PREFERENCE_KEY);
  } catch {
    return memory;
  }
}

function isEnabled() {
  return soundEnabled(readStored());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === SOUND_PREFERENCE_KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useSoundEnabled() {
  return useSyncExternalStore(subscribe, isEnabled, () => true);
}

export function setSoundEnabled(enabled: boolean) {
  const value = storedSoundPreference(enabled);
  try {
    window.localStorage.setItem(SOUND_PREFERENCE_KEY, value);
  } catch {
    memory = value;
  }
  if (enabled) sound().startMusic();
  else sound().stopMusic();
  for (const listener of listeners) listener();
}

export function playSound(effect: SoundEffect) {
  if (isEnabled()) sound().play(effect);
}

export function useGardenSound() {
  const enabled = useSoundEnabled();

  useEffect(() => {
    if (!enabled) return;
    sound().preload();
    const start = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-sound-toggle]')) return;
      sound().startMusic();
      stop();
    };
    const stop = () => {
      for (const type of GESTURES) document.removeEventListener(type, start, true);
    };
    for (const type of GESTURES) document.addEventListener(type, start, true);
    return stop;
  }, [enabled]);

  useEffect(() => () => player?.stopMusic(), []);
}
