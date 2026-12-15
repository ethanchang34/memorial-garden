import { useCallback, useEffect, useRef, useState } from 'react';

const LANDED_MS = 1600;

export function useArrival(ids: readonly string[]) {
  const current = useRef(ids);
  const waiting = useRef<Set<string> | null>(null);
  const [arrived, setArrived] = useState<string | null>(null);

  useEffect(() => {
    current.current = ids;
    const before = waiting.current;
    if (!before) return;
    const fresh = ids.find((id) => !before.has(id));
    if (!fresh) return;
    waiting.current = null;
    setArrived(fresh);
  }, [ids]);

  useEffect(() => {
    if (arrived === null) return undefined;
    const timer = window.setTimeout(() => setArrived(null), LANDED_MS);
    return () => window.clearTimeout(timer);
  }, [arrived]);

  const expect = useCallback(() => {
    waiting.current = new Set(current.current);
  }, []);

  return { arrived, expect };
}
