export const MEMO_MAX_MS = 60_000;
export const MEMO_PER_PERSON = 3;

export type VoiceMemo = {
  id: string;
  memorialId: string;
  authorId: string;
  authorName: string | null;
  durationMs: number;
  waveform: number[] | null;
  hidden: boolean;
  createdAt: string;
};

export type MemoErrorCode =
  | 'needs_account'
  | 'invalid'
  | 'too_large'
  | 'too_long'
  | 'limit'
  | 'memorial_limit'
  | 'daily_limit'
  | 'storage_full'
  | 'unknown';

export class MemoError extends Error {
  constructor(readonly code: MemoErrorCode) {
    super(code);
  }
}

const HINTS: Record<string, MemoErrorCode> = {
  memo_needs_account: 'needs_account',
  memo_invalid: 'invalid',
  memo_too_large: 'too_large',
  memo_too_long: 'too_long',
  memo_limit: 'limit',
  memo_memorial_limit: 'memorial_limit',
  memo_daily_limit: 'daily_limit',
  storage_full: 'storage_full',
};

export function memoErrorCode(hint: unknown): MemoErrorCode {
  return typeof hint === 'string' ? (HINTS[hint] ?? 'unknown') : 'unknown';
}

export function memoClock(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function recordingType(isSupported: (type: string) => boolean): string | null {
  for (const type of [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4;codecs=mp4a.40.2',
    'audio/mp4',
  ])
    if (isSupported(type)) return type;
  return null;
}

export const WAVEFORM_BARS = 48;

export function waveformFrom(samples: ArrayLike<number>, bars = WAVEFORM_BARS): number[] {
  const size = Math.max(1, Math.floor(samples.length / bars));
  const levels: number[] = [];
  for (let bar = 0; bar < bars; bar += 1) {
    let sum = 0;
    let count = 0;
    for (let i = bar * size; i < Math.min(samples.length, (bar + 1) * size); i += 1) {
      const value = samples[i] ?? 0;
      sum += value * value;
      count += 1;
    }
    levels.push(count > 0 ? Math.sqrt(sum / count) : 0);
  }
  const loudest = Math.max(...levels);
  if (loudest <= 0) return levels.map(() => 0);
  return levels.map((level) => Math.round((level / loudest) * 100));
}

export function waveformPeaks(waveform: readonly number[] | null): number[] {
  if (!waveform || waveform.length === 0) return Array.from({ length: WAVEFORM_BARS }, () => 0.08);
  return waveform.map((bar) => Math.max(0.08, bar / 100));
}

export function memosLeft(memos: readonly VoiceMemo[], userId: string | null): number {
  if (!userId) return MEMO_PER_PERSON;
  return Math.max(0, MEMO_PER_PERSON - memos.filter((memo) => memo.authorId === userId).length);
}

export interface MemoRepository {
  list(memorialId: string): Promise<VoiceMemo[]>;
  upload(
    memorialId: string,
    recording: Blob,
    durationMs: number,
    waveform: number[] | null,
  ): Promise<void>;
  remove(memoId: string): Promise<void>;
  setHidden(memoId: string, hidden: boolean): Promise<void>;
  audioUrl(memoId: string, privateCopy: boolean): Promise<string>;
}
