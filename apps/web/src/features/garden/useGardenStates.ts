import { useEffect, type RefObject } from 'react';

const STATES = ['hover', 'focus', 'press', 'hold', 'ack'] as const;
type State = (typeof STATES)[number];

function overlayKey(target: EventTarget | null, root: HTMLElement): string | null {
  if (!(target instanceof Element)) return null;
  const button = target.closest('button');
  const overlay = button?.closest<HTMLElement>('[data-overlay]');
  if (!overlay || !root.contains(overlay)) return null;
  return overlay.dataset['overlay'] ?? null;
}

export function useGardenStates(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const active: Record<State, Set<string>> = {
      hover: new Set(),
      focus: new Set(),
      press: new Set(),
      hold: new Set(),
      ack: new Set(),
    };
    const write = (state: State) => {
      const value = [...active[state]].join(' ');
      if (value) {
        if (root.dataset[state] !== value) root.dataset[state] = value;
      } else if (state in root.dataset) delete root.dataset[state];
    };
    const set = (state: State, key: string | null, on: boolean) => {
      if (!key) return;
      if (on === active[state].has(key)) return;
      if (on) active[state].add(key);
      else active[state].delete(key);
      write(state);
    };
    const clear = (state: State) => {
      if (active[state].size === 0) return;
      active[state].clear();
      write(state);
    };
    const scan = () => {
      for (const [state, attribute] of [
        ['hold', 'data-holding'],
        ['ack', 'data-ack'],
      ] as const) {
        const keys = new Set<string>();
        root.querySelectorAll<HTMLElement>(`[data-overlay] [${attribute}]`).forEach((element) => {
          const key = element.closest<HTMLElement>('[data-overlay]')?.dataset['overlay'];
          if (key) keys.add(key);
        });
        const same =
          keys.size === active[state].size && [...keys].every((key) => active[state].has(key));
        if (!same) {
          active[state] = keys;
          write(state);
        }
      }
    };

    const onOver = (event: PointerEvent) => set('hover', overlayKey(event.target, root), true);
    const onOut = (event: PointerEvent) => {
      const from = overlayKey(event.target, root);
      if (from && from !== overlayKey(event.relatedTarget, root)) set('hover', from, false);
    };
    const onDown = (event: PointerEvent) => set('press', overlayKey(event.target, root), true);
    const onUp = () => clear('press');
    const onFocusIn = (event: FocusEvent) => {
      clear('focus');
      const target = event.target;
      if (target instanceof Element && target.matches(':focus-visible'))
        set('focus', overlayKey(target, root), true);
    };
    const onFocusOut = () => clear('focus');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Enter')
        set('press', overlayKey(event.target, root), true);
    };

    root.addEventListener('pointerover', onOver);
    root.addEventListener('pointerout', onOut);
    root.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    root.addEventListener('focusin', onFocusIn);
    root.addEventListener('focusout', onFocusOut);
    root.addEventListener('keydown', onKeyDown);
    root.addEventListener('keyup', onUp);
    const changes = new MutationObserver(scan);
    changes.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-holding', 'data-ack'],
    });
    scan();
    return () => {
      root.removeEventListener('pointerover', onOver);
      root.removeEventListener('pointerout', onOut);
      root.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('focusout', onFocusOut);
      root.removeEventListener('keydown', onKeyDown);
      root.removeEventListener('keyup', onUp);
      changes.disconnect();
      for (const state of STATES) delete root.dataset[state];
    };
  }, [ref]);
}
