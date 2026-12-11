import { Howl } from 'howler';
import { SOUND_EFFECTS, type SoundEffect, type SoundPlayer } from '@/core/sound';

const EFFECT_VOLUME: Record<SoundEffect, number> = {
  flower: 0.6,
  candle: 0.5,
  incense: 0.5,
  clean: 0.6,
  open: 0.7,
  close: 0.7,
  'companion-cat': 0.5,
  'companion-sparrow': 0.5,
  'companion-robin': 0.5,
  'companion-bluebird': 0.5,
  'companion-corgi': 0.45,
};

const MUSIC_VOLUME = 0.35;
const MUSIC_FADE_MS = 2500;

export function createHowlerSound(base = '/sounds'): SoundPlayer {
  const effects = new Map<SoundEffect, Howl>();
  let music: Howl | null = null;
  let musicOn = false;

  function effect(name: SoundEffect) {
    let howl = effects.get(name);
    if (!howl) {
      howl = new Howl({ src: [`${base}/${name}.mp3`], volume: EFFECT_VOLUME[name] });
      effects.set(name, howl);
    }
    return howl;
  }

  return {
    preload(extra = []) {
      for (const name of [...SOUND_EFFECTS, ...extra]) effect(name);
    },
    play(name) {
      effect(name).play();
    },
    startMusic() {
      if (musicOn) return;
      musicOn = true;
      music ??= new Howl({
        src: [`${base}/music.mp3`],
        html5: true,
        loop: true,
        volume: 0,
        onplayerror: () => {
          musicOn = false;
        },
      });
      music.play();
      music.fade(0, MUSIC_VOLUME, MUSIC_FADE_MS);
    },
    stopMusic() {
      musicOn = false;
      music?.pause();
    },
  };
}
