import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useServices } from '@/app/services';
import { MEMO_MAX_MS, recordingType, waveformFrom, type VoiceMemo } from '@/core/memos';

const key = (memorialId: string) => ['memos', memorialId] as const;

export function useMemos(memorialId: string) {
  const services = useServices();
  return useQuery({
    queryKey: key(memorialId),
    queryFn: () => (services ? services.memos.list(memorialId) : []),
    enabled: Boolean(services),
  });
}

function useMemoMutation<T>(memorialId: string, run: (input: T) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSettled: () => queryClient.invalidateQueries({ queryKey: key(memorialId) }),
  });
}

export function useMemoActions(memorialId: string) {
  const services = useServices();
  const need = () => {
    if (!services) throw new Error('Unavailable');
    return services.memos;
  };
  return {
    upload: useMemoMutation(
      memorialId,
      async ({ blob, durationMs }: { blob: Blob; durationMs: number }) =>
        need().upload(memorialId, blob, durationMs, await measureWaveform(blob)),
    ),
    remove: useMemoMutation(memorialId, (memoId: string) => need().remove(memoId)),
    hide: useMemoMutation(memorialId, ({ memoId, hidden }: { memoId: string; hidden: boolean }) =>
      need().setHidden(memoId, hidden),
    ),
  };
}

export function useMemoUrl(memo: VoiceMemo, privateCopy: boolean) {
  const services = useServices();
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!privateCopy || !services) return undefined;
    let made: string | null = null;
    let cancelled = false;
    services.memos.audioUrl(memo.id, true).then(
      (value) => {
        made = value;
        if (cancelled) URL.revokeObjectURL(value);
        else setUrl(value);
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [memo.id, privateCopy, services]);

  return privateCopy ? url : `/api/memos/${memo.id}`;
}

async function measureWaveform(blob: Blob): Promise<number[] | null> {
  const Context =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return null;
  const context = new Context();
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    return waveformFrom(audio.getChannelData(0));
  } catch {
    return null;
  } finally {
    void context.close();
  }
}

export type RecorderState =
  | { status: 'idle' }
  | { status: 'unsupported' }
  | { status: 'denied' }
  | { status: 'recording'; elapsedMs: number }
  | { status: 'recorded'; blob: Blob; url: string; durationMs: number };

export function useRecorder() {
  const [state, setState] = useState<RecorderState>({ status: 'idle' });
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const started = useRef(0);

  const release = useCallback(() => {
    window.clearInterval(timer.current);
    for (const track of stream.current?.getTracks() ?? []) track.stop();
    stream.current = null;
  }, []);

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }, []);

  const start = useCallback(async () => {
    const type =
      typeof MediaRecorder === 'undefined'
        ? null
        : recordingType((t) => MediaRecorder.isTypeSupported(t));
    if (!type || !navigator.mediaDevices?.getUserMedia) {
      setState({ status: 'unsupported' });
      return;
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState({ status: 'denied' });
      return;
    }
    const chunks: Blob[] = [];
    const media = new MediaRecorder(stream.current, { mimeType: type });
    recorder.current = media;
    media.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    media.onstop = () => {
      const durationMs = Math.min(MEMO_MAX_MS, Date.now() - started.current);
      release();
      const blob = new Blob(chunks, { type: type.split(';')[0] });
      setState({ status: 'recorded', blob, url: URL.createObjectURL(blob), durationMs });
    };
    started.current = Date.now();
    media.start(250);
    setState({ status: 'recording', elapsedMs: 0 });
    timer.current = window.setInterval(() => {
      const elapsedMs = Date.now() - started.current;
      if (elapsedMs >= MEMO_MAX_MS) stop();
      else setState({ status: 'recording', elapsedMs });
    }, 200);
  }, [release, stop]);

  const reset = useCallback(() => {
    stop();
    release();
    setState((current) => {
      if (current.status === 'recorded') URL.revokeObjectURL(current.url);
      return { status: 'idle' };
    });
  }, [release, stop]);

  useEffect(
    () => () => {
      if (recorder.current?.state === 'recording') recorder.current.stop();
      window.clearInterval(timer.current);
      for (const track of stream.current?.getTracks() ?? []) track.stop();
    },
    [],
  );

  return { state, start, stop, reset };
}
