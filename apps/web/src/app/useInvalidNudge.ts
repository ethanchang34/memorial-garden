import { useEffect } from 'react';

const NUDGE = 'ui-nudge';
const NUDGE_FRAMES: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-6px)', offset: 0.2 },
  { transform: 'translateX(5px)', offset: 0.4 },
  { transform: 'translateX(-3px)', offset: 0.6 },
  { transform: 'translateX(2px)', offset: 0.8 },
  { transform: 'translateX(0)' },
];
const MESSAGE = 'ui-message';
const MESSAGE_FRAMES: Keyframe[] = [
  { opacity: 0, transform: 'translateY(-4px)' },
  { opacity: 1, transform: 'translateY(0)' },
];
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function play(element: Element, id: string, frames: Keyframe[], duration: number) {
  if (element.getAnimations().some((animation) => animation.id === id)) return;
  const animation = element.animate(frames, { duration, easing: EASE });
  animation.id = id;
}

function nudge(scope: ParentNode) {
  scope
    .querySelectorAll('[aria-invalid="true"]')
    .forEach((field) => play(field, NUDGE, NUDGE_FRAMES, 320));
  scope
    .querySelectorAll('[role="alert"]')
    .forEach((message) => play(message, MESSAGE, MESSAGE_FRAMES, 300));
}

export function useInvalidNudge() {
  useEffect(() => {
    const changes = new MutationObserver((records) => {
      if (reducedMotion()) return;
      for (const record of records) {
        const target = record.target;
        if (!(target instanceof Element) || target.getAttribute('aria-invalid') !== 'true')
          continue;
        play(target, NUDGE, NUDGE_FRAMES, 320);
        const form = target.closest('form');
        if (form) nudge(form);
      }
    });
    changes.observe(document.body, {
      attributes: true,
      attributeFilter: ['aria-invalid'],
      subtree: true,
    });
    const onSubmit = (event: Event) => {
      if (reducedMotion() || !(event.target instanceof HTMLFormElement)) return;
      const form = event.target;
      requestAnimationFrame(() => requestAnimationFrame(() => nudge(form)));
    };
    document.addEventListener('submit', onSubmit, true);
    return () => {
      changes.disconnect();
      document.removeEventListener('submit', onSubmit, true);
    };
  }, []);
}
