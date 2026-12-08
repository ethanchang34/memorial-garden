import { describe, expect, it } from 'vitest';
import {
  memoClock,
  memoErrorCode,
  memosLeft,
  recordingType,
  waveformFrom,
  waveformPeaks,
  type VoiceMemo,
} from './memos';

const memo = (authorId: string): VoiceMemo => ({
  id: authorId,
  memorialId: 'm',
  authorId,
  authorName: null,
  durationMs: 1000,
  waveform: null,
  hidden: false,
  createdAt: '',
});

describe('voice memos', () => {
  it('shows a clock', () => {
    expect(memoClock(0)).toBe('0:00');
    expect(memoClock(9_400)).toBe('0:09');
    expect(memoClock(60_000)).toBe('1:00');
  });

  it('prefers Opus in WebM and falls back to MP4 for Safari', () => {
    expect(recordingType(() => true)).toBe('audio/webm;codecs=opus');
    expect(recordingType((type) => type.startsWith('audio/mp4'))).toBe(
      'audio/mp4;codecs=mp4a.40.2',
    );
    expect(recordingType(() => false)).toBeNull();
  });

  it('counts how many memos a person has left on a garden', () => {
    expect(memosLeft([memo('a'), memo('a'), memo('b')], 'a')).toBe(1);
    expect(memosLeft([memo('a'), memo('a'), memo('a')], 'a')).toBe(0);
    expect(memosLeft([], null)).toBe(3);
  });

  it('maps server hints', () => {
    expect(memoErrorCode('memo_limit')).toBe('limit');
    expect(memoErrorCode('nope')).toBe('unknown');
  });
});

describe('waveforms', () => {
  it('turns a recording into bars from 0 to 100, loudest at 100', () => {
    const samples = Array.from({ length: 4800 }, (_, i) => (i < 2400 ? 0.1 : 0.5) * Math.sin(i));
    const bars = waveformFrom(samples, 48);
    expect(bars).toHaveLength(48);
    expect(Math.max(...bars)).toBe(100);
    expect(bars[0]!).toBeLessThan(bars[47]!);
    expect(bars.every((bar) => bar >= 0 && bar <= 100)).toBe(true);
  });

  it('is flat for silence and for memos without a saved shape', () => {
    expect(new Set(waveformFrom(new Array(960).fill(0), 48))).toEqual(new Set([0]));
    expect(waveformPeaks(null)).toHaveLength(48);
    expect(new Set(waveformPeaks(null)).size).toBe(1);
    expect(waveformPeaks([0, 50, 100])).toEqual([0.08, 0.5, 1]);
  });
});
