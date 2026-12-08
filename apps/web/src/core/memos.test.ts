import { describe, expect, it } from 'vitest';
import { memoClock, memoErrorCode, memosLeft, recordingType, type VoiceMemo } from './memos';

const memo = (authorId: string): VoiceMemo => ({
  id: authorId,
  memorialId: 'm',
  authorId,
  authorName: null,
  durationMs: 1000,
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
