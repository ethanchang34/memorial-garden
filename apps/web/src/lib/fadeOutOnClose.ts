import type { Ref, RefCallback } from 'react';

const FADE_MS = 200;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

function quiet() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function ghostOf(element: HTMLElement) {
  const ghost = element.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('id');
  ghost.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  ghost.style.pointerEvents = 'none';
  ghost.style.animation = 'none';
  ghost.dataset['ghost'] = '';
  return ghost;
}

function frames(element: HTMLElement): Keyframe[] {
  if (element.hasAttribute('data-sheet-overlay') || element.hasAttribute('data-drawer-overlay'))
    return [{ opacity: 1 }, { opacity: 0 }];
  const side = element.dataset['side'];
  const wide = window.matchMedia('(min-width: 48rem)').matches;
  if (side && wide)
    return [
      { opacity: 1, translate: '0 0' },
      { opacity: 0, translate: side === 'left' ? '-12% 0' : '12% 0' },
    ];
  if (wide)
    return [
      { opacity: 1, scale: '1' },
      { opacity: 0, scale: '0.97' },
    ];
  return [
    { opacity: 1, translate: '0 0' },
    { opacity: 0, translate: '0 12%' },
  ];
}

export function fadeOutOnClose(element: HTMLElement | null) {
  if (!element) return undefined;
  return () => {
    if (
      !element.isConnected ||
      element.hasAttribute('data-grow') ||
      element.hasAttribute('data-dismissed') ||
      quiet()
    )
      return;
    const ghost = ghostOf(element);
    element.parentElement?.insertBefore(ghost, element.nextSibling);
    ghost
      .animate(frames(element), { duration: FADE_MS, easing: EASE, fill: 'forwards' })
      .finished.catch(() => undefined)
      .finally(() => ghost.remove());
  };
}

export function fadeOutOnUnmount(element: HTMLElement | null) {
  if (!element) return undefined;
  return () => {
    if (!element.isConnected || quiet()) return;
    const box = element.getBoundingClientRect();
    const opacity = Number(getComputedStyle(element).opacity);
    if (box.width === 0 || box.height === 0 || opacity < 0.05) return;
    const ghost = ghostOf(element);
    ghost.removeAttribute('data-loading');
    ghost.removeAttribute('data-garden-loading');
    ghost.removeAttribute('data-late');
    Object.assign(ghost.style, {
      position: 'fixed',
      top: `${box.top}px`,
      left: `${box.left}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      margin: '0',
    });
    element.parentElement?.insertBefore(ghost, element.nextSibling);
    ghost
      .animate([{ opacity }, { opacity: 0 }], { duration: FADE_MS, easing: EASE, fill: 'forwards' })
      .finished.catch(() => undefined)
      .finally(() => ghost.remove());
  };
}

export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return (value) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === 'function') return ref(value);
      if (ref) ref.current = value;
      return undefined;
    });
    return () => {
      cleanups.forEach((cleanup, index) => {
        if (typeof cleanup === 'function') cleanup();
        else {
          const ref = refs[index];
          if (typeof ref === 'function') ref(null);
          else if (ref) ref.current = null;
        }
      });
    };
  };
}
