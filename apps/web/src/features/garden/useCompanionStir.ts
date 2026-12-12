import { useEffect, useState } from 'react';

export type CompanionStir = 'a' | 'b';

export const STIR_MS = 1800;
const MIN_WAIT_MS = 7000;
const WAIT_RANGE_MS = 8000;

export function useCompanionStir(active: boolean, forced?: CompanionStir | null) {
  const [stir, setStir] = useState<CompanionStir | null>(null);

  useEffect(() => {
    if (!active || forced !== undefined) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer = 0;
    let count = 0;
    const wait = () => {
      timer = window.setTimeout(
        () => {
          if (document.hidden || reduce.matches) return wait();
          setStir(count++ % 2 === 0 ? 'a' : 'b');
          timer = window.setTimeout(() => {
            setStir(null);
            wait();
          }, STIR_MS);
        },
        MIN_WAIT_MS + Math.random() * WAIT_RANGE_MS,
      );
    };
    wait();
    return () => {
      window.clearTimeout(timer);
      setStir(null);
    };
  }, [active, forced]);

  return forced === undefined ? stir : forced;
}
