import { useEffect, useRef } from 'react';

const DISMISS_SHARE = 0.4;
const FLICK_PX_PER_MS = 0.5;
const RUBBER = 0.2;
const RUBBER_MAX = 24;
const SHEET_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

function narrow() {
  return !window.matchMedia('(min-width: 48rem)').matches;
}

function overlayFor(content: HTMLElement) {
  const before = content.previousElementSibling;
  if (
    before instanceof HTMLElement &&
    before.matches('[data-sheet-overlay], [data-drawer-overlay]')
  )
    return before;
  const all = document.querySelectorAll<HTMLElement>('[data-sheet-overlay], [data-drawer-overlay]');
  return all[all.length - 1] ?? null;
}

export function SheetHandle() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const handle = ref.current;
    const content = handle?.closest<HTMLElement>('[role="dialog"]');
    if (!handle || !content) return undefined;
    let start = 0;
    let offset = 0;
    let height = 1;
    let samples: { y: number; t: number }[] = [];
    let dragging = false;
    let overlay: HTMLElement | null = null;

    const place = (value: number) => {
      content.style.transform = `translateY(${value}px)`;
      if (overlay) overlay.style.opacity = String(Math.max(0, 1 - Math.max(0, value) / height));
    };

    const onDown = (event: PointerEvent) => {
      if (!narrow() || !event.isPrimary || event.button !== 0) return;
      dragging = true;
      start = event.clientY;
      offset = 0;
      height = content.getBoundingClientRect().height || 1;
      samples = [{ y: event.clientY, t: event.timeStamp }];
      overlay = overlayFor(content);
      content.getAnimations().forEach((animation) => animation.cancel());
      overlay?.getAnimations().forEach((animation) => animation.cancel());
      content.dataset['swiping'] = '';
      try {
        handle.setPointerCapture(event.pointerId);
      } catch {
        return;
      }
    };

    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dy = event.clientY - start;
      offset = dy >= 0 ? dy : -Math.min(RUBBER_MAX, -dy * RUBBER);
      place(offset);
      samples.push({ y: event.clientY, t: event.timeStamp });
      if (samples.length > 5) samples.shift();
    };

    const settle = (to: number, wanted: number, done?: () => void) => {
      const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : wanted;
      const from = offset;
      const opacityFrom = overlay ? Number(overlay.style.opacity || 1) : 1;
      const opacityTo = to > 0 ? 0 : 1;
      content.style.transform = '';
      if (overlay) overlay.style.opacity = '';
      const move = content.animate(
        [{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }],
        { duration, easing: SHEET_EASE, fill: done ? 'forwards' : 'none' },
      );
      overlay?.animate([{ opacity: opacityFrom }, { opacity: opacityTo }], {
        duration,
        easing: SHEET_EASE,
        fill: done ? 'forwards' : 'none',
      });
      if (done) move.onfinish = done;
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      delete content.dataset['swiping'];
      const first = samples[0]!;
      const last = samples[samples.length - 1]!;
      const velocity = (last.y - first.y) / Math.max(1, last.t - first.t);
      const dismiss = offset > 0 && (offset > height * DISMISS_SHARE || velocity > FLICK_PX_PER_MS);
      if (dismiss) {
        const remaining = height + 24 - offset;
        const duration = Math.max(140, Math.min(320, remaining / Math.max(velocity, 1.2)));
        settle(height + 24, duration, () => {
          content.dataset['dismissed'] = '';
          if (overlay) overlay.dataset['dismissed'] = '';
          content.querySelector<HTMLElement>('[data-sheet-close]')?.click();
        });
      } else if (offset !== 0) settle(0, 280);
      offset = 0;
    };

    handle.addEventListener('pointerdown', onDown);
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
    return () => {
      handle.removeEventListener('pointerdown', onDown);
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
    };
  }, []);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="absolute inset-x-0 top-0 h-10 cursor-grab touch-none active:cursor-grabbing md:hidden"
      data-sheet-handle=""
    >
      <span className="bg-stone absolute top-3 left-1/2 h-1.5 w-12 -translate-x-1/2 rounded-full" />
    </span>
  );
}
