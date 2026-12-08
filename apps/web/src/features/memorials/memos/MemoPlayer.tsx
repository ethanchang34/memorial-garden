import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type WaveSurfer from 'wavesurfer.js';
import { memoClock, waveformPeaks, type VoiceMemo } from '@/core/memos';

function cssColor(name: string, fallbackVar: string) {
  const styles = getComputedStyle(document.documentElement);
  return styles.getPropertyValue(name).trim() || styles.getPropertyValue(fallbackVar).trim();
}

export function MemoPlayer({ memo, src, label }: { memo: VoiceMemo; src: string; label: string }) {
  const { t } = useTranslation();
  const holder = useRef<HTMLDivElement>(null);
  const player = useRef<WaveSurfer | null>(null);
  const [playing, setPlaying] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const container = holder.current;
    if (!container) return undefined;
    let cancelled = false;
    let instance: WaveSurfer | null = null;
    void import('wavesurfer.js').then(({ default: WaveSurferClass }) => {
      if (cancelled) return;
      instance = WaveSurferClass.create({
        container,
        url: src,
        peaks: [waveformPeaks(memo.waveform)],
        duration: memo.durationMs / 1000,
        height: 36,
        barWidth: 3,
        barGap: 2,
        barRadius: 2,
        cursorWidth: 0,
        normalize: false,
        dragToSeek: true,
        waveColor: cssColor('--color-stone', '--color-muted-foreground'),
        progressColor: cssColor('--color-primary', '--color-foreground'),
        fetchParams: { cache: 'force-cache' },
      });
      instance.on('play', () => setPlaying(true));
      instance.on('pause', () => setPlaying(false));
      instance.on('finish', () => setPlaying(false));
      instance.on('timeupdate', (seconds) => setElapsedMs(seconds * 1000));
      player.current = instance;
    });
    return () => {
      cancelled = true;
      instance?.destroy();
      player.current = null;
    };
  }, [memo.durationMs, memo.waveform, src]);

  return (
    <div className="flex items-center gap-3" data-memo-player="">
      <button
        type="button"
        onClick={() => void player.current?.playPause()}
        aria-label={
          playing
            ? t('memorial.memos.pause', { name: label })
            : t('memorial.memos.play', { name: label })
        }
        aria-pressed={playing}
        className="size-touch bg-primary text-primary-foreground focus-visible:outline-ring press grid shrink-0 place-items-center rounded-full shadow-sm focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        {playing ? (
          <Pause className="size-5" aria-hidden="true" />
        ) : (
          <Play className="size-5 translate-x-px" aria-hidden="true" />
        )}
      </button>
      <div ref={holder} className="min-w-0 flex-1" aria-hidden="true" data-waveform="" />
      <span className="text-muted-foreground shrink-0 text-sm tabular-nums" aria-hidden="true">
        {playing || elapsedMs > 0 ? memoClock(elapsedMs) : memoClock(memo.durationMs)}
      </span>
    </div>
  );
}
