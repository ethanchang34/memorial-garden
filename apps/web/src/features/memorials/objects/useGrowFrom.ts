import { useCallback, useRef } from 'react';

const OPEN_MS = 340;
const CLOSE_MS = 220;
const OPEN_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const CLOSE_EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function visible(element: Element) {
  const box = element.getBoundingClientRect();
  return (
    box.width > 0 &&
    box.bottom > 0 &&
    box.right > 0 &&
    box.top < window.innerHeight &&
    box.left < window.innerWidth
  );
}

function offset(from: DOMRect, to: DOMRect) {
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  const scale = Math.max(0.2, Math.min(1, from.width / to.width));
  return `translate(${dx}px, ${dy}px) scale(${scale})`;
}

export function useGrowFrom() {
  const source = useRef<HTMLElement | null>(null);
  const content = useRef<HTMLElement | null>(null);
  const closing = useRef(false);

  const remember = useCallback((element: HTMLElement) => {
    source.current = element;
    closing.current = false;
  }, []);

  const contentRef = useCallback((element: HTMLElement | null) => {
    content.current = element;
    const from = source.current;
    if (!element || !from || !from.isConnected || reducedMotion() || !visible(from)) return;
    element.dataset['grow'] = '';
    const target = element.getBoundingClientRect();
    if (target.width === 0) return;
    from.style.visibility = 'hidden';
    element.animate(
      [
        { transform: offset(from.getBoundingClientRect(), target), opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: OPEN_MS, easing: OPEN_EASE },
    );
  }, []);

  const close = useCallback((done: () => void) => {
    const element = content.current;
    const to = source.current;
    const finish = () => {
      if (to) to.style.visibility = '';
      closing.current = false;
      done();
    };
    if (closing.current) return;
    if (!element || !to || !to.isConnected || reducedMotion() || !visible(to)) {
      finish();
      return;
    }
    closing.current = true;
    element.style.pointerEvents = 'none';
    to.style.visibility = '';
    const back = element.animate(
      [
        { transform: 'none', opacity: 1 },
        {
          transform: offset(to.getBoundingClientRect(), element.getBoundingClientRect()),
          opacity: 0,
        },
      ],
      { duration: CLOSE_MS, easing: CLOSE_EASE, fill: 'forwards' },
    );
    to.style.visibility = 'hidden';
    back.onfinish = finish;
    back.oncancel = finish;
  }, []);

  return { remember, contentRef, close };
}
