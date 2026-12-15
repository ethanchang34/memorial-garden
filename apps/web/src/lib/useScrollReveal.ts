import { useCallback } from 'react';

const AFTER_HERO_MS = 320;
const LOAD_WINDOW_MS = 500;

export function useScrollReveal<T extends HTMLElement>() {
  return useCallback((node: T | null) => {
    if (!node) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      node.dataset['shown'] = '';
      return undefined;
    }
    const mounted = performance.now();
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        if (performance.now() - mounted < LOAD_WINDOW_MS)
          node.style.setProperty('--reveal-delay', `${AFTER_HERO_MS}ms`);
        node.dataset['shown'] = '';
        observer.disconnect();
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
}
