const TABBABLE =
  'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focusFirstSoon(event: Event) {
  const container = event.currentTarget;
  if (!(container instanceof HTMLElement)) return;
  event.preventDefault();
  requestAnimationFrame(() => {
    if (!container.isConnected || container.contains(document.activeElement)) return;
    const first = [...container.querySelectorAll<HTMLElement>(TABBABLE)].find((element) =>
      element.checkVisibility(),
    );
    (first ?? container).focus({ preventScroll: true });
  });
}
