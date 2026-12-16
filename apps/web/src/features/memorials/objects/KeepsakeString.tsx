import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import {
  startTransition,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Pager } from '@/components/ui/pager';
import { focusFirstSoon } from '@/lib/focusFirstSoon';
import { cn } from '@/lib/utils';

const MIN_CELL_PX = 248;
const MAX_PER_VIEW = 5;
const OPENING_MS = 900;
const INITIAL_ITEMS = 4;
const SETTLED_MS = 700;

export type StringItem = {
  key: string;
  node: ReactNode;
  arriving?: boolean;
  arrivingFrom?: DOMRect | null;
};

type KeepsakeStringProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: 'photos' | 'notes' | 'memos';
  side: 'left' | 'right';
  title: string;
  items: readonly StringItem[];
  resetKey?: unknown;
  onCloseAutoFocus: (event: Event) => void;
  action?: ReactNode;
  filter?: ReactNode;
  showPager?: boolean;
  children?: ReactNode;
};

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function Twine() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 28"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 top-0 h-7 w-full origin-top overflow-visible"
      data-twine=""
    >
      <path
        d="M0 3 Q50 25 100 3"
        className="stroke-gold-deep fill-none"
        strokeWidth="3"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M0 3 Q50 25 100 3"
        className="stroke-gold fill-none"
        strokeWidth="1.4"
        strokeDasharray="3 2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Clothespin() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 24"
      className="keepsake-pin pointer-events-none absolute top-1.5 left-1/2 z-10 h-6 w-2.5 -translate-x-1/2"
      data-clothespin=""
    >
      <rect x="0.5" y="0.5" width="9" height="23" rx="2" className="fill-wood stroke-gold-deep" />
      <line x1="5" y1="2" x2="5" y2="22" className="stroke-gold-deep" strokeWidth="0.8" />
      <rect x="0" y="9" width="10" height="3" rx="1" className="fill-stone-dark" />
    </svg>
  );
}

export function KeepsakeString({
  open,
  onOpenChange,
  kind,
  side,
  title,
  items,
  resetKey,
  onCloseAutoFocus,
  action,
  filter,
  showPager,
  children,
}: KeepsakeStringProps) {
  const { t } = useTranslation();
  const [track, setTrack] = useState<HTMLUListElement | null>(null);
  const [perView, setPerView] = useState(1);
  const [fullyBuilt, setFullyBuilt] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) setFullyBuilt(false);
  }
  useEffect(() => {
    if (!open || fullyBuilt) return undefined;
    const timer = window.setTimeout(() => startTransition(() => setFullyBuilt(true)), SETTLED_MS);
    return () => window.clearTimeout(timer);
  }, [open, fullyBuilt]);
  const [position, setPosition] = useState(0);
  const pageCount = Math.max(1, Math.ceil(items.length / perView));
  const fillers = Math.max(0, perView - items.length);
  const lastStart = Math.max(0, items.length - perView);
  const start = Math.min(position, lastStart);
  const shownPage = start >= lastStart ? pageCount - 1 : Math.floor(start / perView);
  const first = start + 1;
  const last = Math.min(items.length, start + perView);
  const positionLabel =
    first === last
      ? t('pager.item', { index: first, total: items.length })
      : t('pager.range', { from: first, to: last, total: items.length });
  const firstReset = useRef(true);
  const motion = useRef({ left: 0, time: 0, settle: 0, readyAt: 0, targetTimer: 0 });
  const target = useRef<number | null>(null);
  const landed = useRef<string | null>(null);
  const [tugged, setTugged] = useState<string | null>(null);

  useEffect(() => {
    if (tugged === null) return undefined;
    const timer = window.setTimeout(() => setTugged(null), 500);
    return () => window.clearTimeout(timer);
  }, [tugged]);

  useEffect(
    () => () => {
      window.clearTimeout(motion.current.settle);
      window.clearTimeout(motion.current.targetTimer);
    },
    [],
  );

  function swing(degrees: number) {
    if (!track) return;
    track.style.setProperty('--swing', `${degrees.toFixed(2)}deg`);
    window.clearTimeout(motion.current.settle);
    motion.current.settle = window.setTimeout(() => track.style.setProperty('--swing', '0deg'), 90);
  }

  function bump(direction: 1 | -1) {
    if (!track || prefersReducedMotion()) return;
    track.animate(
      [
        { translate: '0px' },
        { translate: `${-direction * 18}px`, offset: 0.3 },
        { translate: '0px' },
      ],
      { duration: 480, easing: 'ease-out' },
    );
    swing(-direction * 5);
  }

  useEffect(() => {
    if (!track) return undefined;
    const measure = () =>
      setPerView(Math.min(MAX_PER_VIEW, Math.max(1, Math.floor(track.clientWidth / MIN_CELL_PX))));
    measure();
    motion.current.readyAt = performance.now() + OPENING_MS;
    motion.current.left = track.scrollLeft;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [track]);

  useEffect(() => {
    if (firstReset.current) {
      firstReset.current = false;
      return;
    }
    track?.scrollTo({ left: 0 });
  }, [resetKey, track]);

  function sync() {
    if (!track || track.clientWidth === 0) return;
    const cell = track.clientWidth / perView;
    if (target.current === null) setPosition(Math.round(track.scrollLeft / cell));
    else if (Math.abs(track.scrollLeft - target.current * cell) < 2) {
      target.current = null;
      window.clearTimeout(motion.current.targetTimer);
    }
    const now = performance.now();
    const last = motion.current;
    const elapsed = now - last.time;
    const moved = track.scrollLeft - last.left;
    last.left = track.scrollLeft;
    last.time = now;
    if (now < last.readyAt || elapsed > 200 || Math.abs(moved) < 2 || prefersReducedMotion())
      return;
    const velocity = moved / Math.max(16, elapsed);
    swing(Math.max(-7, Math.min(7, -velocity * 4)));
  }

  function scrollToItem(index: number) {
    if (!track) return;
    const next = Math.max(0, Math.min(index, lastStart));
    target.current = next;
    window.clearTimeout(motion.current.targetTimer);
    motion.current.targetTimer = window.setTimeout(() => {
      const left = (next * track.clientWidth) / perView;
      if (target.current === next && Math.abs(track.scrollLeft - left) > 1)
        track.scrollTo({ left, behavior: 'auto' });
      target.current = null;
      sync();
    }, 900);
    track.scrollTo({
      left: (next * track.clientWidth) / perView,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
    setPosition(next);
  }

  function step(direction: 1 | -1) {
    const next = (target.current ?? start) + direction;
    if (next < 0 || next > lastStart) bump(direction);
    else scrollToItem(next);
  }

  const stepRef = useRef(step);
  const scrollToItemRef = useRef(scrollToItem);
  useEffect(() => {
    stepRef.current = step;
    scrollToItemRef.current = scrollToItem;
  });

  useEffect(() => {
    if (!track) return undefined;
    let pending = 0;
    let lockedUntil = 0;
    let lastDirection = 0;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (sideways) return;
      if (event.deltaY === 0) return;
      event.preventDefault();
      const now = performance.now();
      const direction = event.deltaY > 0 ? 1 : -1;
      if (now < lockedUntil && direction === lastDirection) {
        pending = 0;
        return;
      }
      if (direction !== Math.sign(pending)) pending = 0;
      pending += event.deltaY;
      if (Math.abs(pending) < 30) return;
      pending = 0;
      lockedUntil = now + 260;
      lastDirection = direction;
      stepRef.current(direction);
    };
    track.addEventListener('wheel', onWheel, { passive: false });
    return () => track.removeEventListener('wheel', onWheel);
  }, [track]);

  const [settled, setSettled] = useState<ReadonlySet<string>>(() => new Set());
  const newlyArrived = items.filter((item) => item.arriving && !settled.has(item.key));
  if (newlyArrived.length > 0)
    setSettled(new Set([...settled, ...newlyArrived.map((item) => item.key)]));
  const landingIndex = items.findIndex((item) => item.arriving && !item.arrivingFrom);
  const landingKey = landingIndex >= 0 ? items[landingIndex]!.key : null;
  useEffect(() => {
    if (landingKey === null || !track) return;
    scrollToItemRef.current(landingIndex);
  }, [landingKey, track, landingIndex]);

  const arriving = items.find((item) => item.arriving && item.arrivingFrom);
  useEffect(() => {
    if (!track || !arriving?.arrivingFrom || landed.current === arriving.key) return;
    landed.current = arriving.key;
    if (prefersReducedMotion()) return;
    const cell = track.querySelector<HTMLElement>('li[data-arriving]');
    const paper = cell?.querySelector<HTMLElement>('[data-arrive]');
    if (!cell || !paper) return;
    const from = arriving.arrivingFrom;
    const to = paper.getBoundingClientRect();
    if (to.width === 0) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const scale = Math.max(0.6, Math.min(2.4, from.width / to.width));
    const flight = paper.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0.9 },
        { transform: 'translate(0, 8px) scale(1) rotate(1.5deg)', opacity: 1, offset: 0.78 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 900, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' },
    );
    flight.onfinish = () => {
      cell
        .querySelector('[data-twine]')
        ?.animate([{ scale: '1 1' }, { scale: '1 1.9', offset: 0.35 }, { scale: '1 1' }], {
          duration: 650,
          easing: 'ease-out',
        });
      swing(-4);
    };
  });

  function goTo(next: number) {
    scrollToItem(next * perView);
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="bg-ink/40 data-[state=open]:animate-fade-in data-[state=closed]:animate-string-fade-out fixed inset-0 z-50"
          data-string-backdrop=""
        />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={focusFirstSoon}
          onCloseAutoFocus={onCloseAutoFocus}
          onClick={(event) => {
            const target = event.target as HTMLElement;
            if (!event.currentTarget.contains(target)) return;
            if (target.closest('button, a, input, textarea, [data-keep-open]')) return;
            onOpenChange(false);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            const target = event.target as HTMLElement;
            if (target.closest('input, textarea, [contenteditable]')) return;
            if (target.closest('[role="dialog"]') !== event.currentTarget) return;
            event.preventDefault();
            step(event.key === 'ArrowRight' ? 1 : -1);
          }}
          className="group data-[state=closed]:animate-string-hold pointer-events-none fixed inset-0 z-50 flex flex-col justify-center overflow-y-auto outline-none"
          data-string={kind}
        >
          <div
            className={cn(
              'pointer-events-auto relative flex w-full flex-col gap-3 py-4 group-data-[state=closed]:pointer-events-none',
              side === 'left'
                ? 'group-data-[state=open]:animate-string-left group-data-[state=closed]:animate-string-left-out'
                : 'group-data-[state=open]:animate-string-right group-data-[state=closed]:animate-string-right-out',
            )}
          >
            <div className="px-safe flex items-center justify-between gap-3">
              <DialogPrimitive.Title className="garden-label font-display min-w-0 truncate px-1 text-2xl font-medium tracking-tight">
                {title}
              </DialogPrimitive.Title>
              {action ? <div className="ml-auto shrink-0">{action}</div> : null}
              <DialogPrimitive.Close
                className="size-touch bg-card/90 text-foreground focus-visible:outline-ring can-hover:hover:bg-card press grid shrink-0 place-items-center rounded-full shadow-sm transition-[background-color,scale] duration-150 focus-visible:outline-3 focus-visible:outline-offset-3"
                aria-label={t('common.close')}
              >
                <X className="size-5" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
            {filter ? <div className="px-safe flex">{filter}</div> : null}

            <div className="relative">
              <ul
                ref={setTrack}
                onScroll={sync}
                onPointerDown={() => {
                  target.current = null;
                }}
                style={{ '--per-view': perView } as CSSProperties}
                className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain [&::-webkit-scrollbar]:hidden"
                data-string-track=""
              >
                {items.map((item, index) =>
                  !fullyBuilt && index >= INITIAL_ITEMS ? (
                    <li
                      key={item.key}
                      aria-hidden="true"
                      className="relative w-[calc(100%/var(--per-view))] shrink-0 snap-start"
                      data-pending=""
                    />
                  ) : (
                    <li
                      key={item.key}
                      className={cn(
                        'relative w-[calc(100%/var(--per-view))] shrink-0 snap-start px-3 pt-5 pb-6',
                        !item.arriving && !settled.has(item.key) && 'keepsake-follow',
                      )}
                      data-tugged={tugged === item.key || undefined}
                      data-arriving={item.arriving || undefined}
                      data-landing={(item.arriving && !item.arrivingFrom) || undefined}
                      onClick={() => setTugged(item.key)}
                      style={
                        {
                          animationDelay: `${Math.min(index, 6) * 70}ms`,
                          '--follow-from': side === 'left' ? '-56px' : '56px',
                        } as CSSProperties
                      }
                    >
                      <Twine />
                      <Clothespin />
                      <div
                        className="keepsake-swing relative mx-auto w-full max-w-[min(17rem,82vw)]"
                        style={
                          {
                            animationDelay: `${Math.min(index, 6) * 70}ms`,
                            '--swing-in': side === 'left' ? 1 : -1,
                          } as CSSProperties
                        }
                      >
                        <div
                          className="keepsake-sway"
                          style={{ animationDelay: `${-((index * 1.7) % 5.5)}s` }}
                        >
                          <div data-arrive={item.arriving || undefined}>{item.node}</div>
                        </div>
                      </div>
                    </li>
                  ),
                )}
                {Array.from({ length: fillers }, (_, index) => (
                  <li
                    key={`filler-${index}`}
                    aria-hidden="true"
                    className="relative w-[calc(100%/var(--per-view))] shrink-0"
                  >
                    <Twine />
                  </li>
                ))}
              </ul>
            </div>

            {(showPager ?? pageCount > 1) ? (
              <div className="px-safe flex justify-center">
                <Pager
                  data-keep-open=""
                  className="bg-card/90 w-full max-w-xs rounded-lg px-1 shadow-sm"
                  page={shownPage}
                  pageCount={pageCount}
                  onPage={goTo}
                  label={positionLabel}
                />
              </div>
            ) : null}
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function PaperSlip({
  className,
  children,
  ...props
}: { className?: string; children: ReactNode } & Record<`data-${string}`, unknown>) {
  return (
    <div
      data-keep-open=""
      className={cn(
        'bg-card text-card-foreground shadow-lift relative flex min-h-44 flex-col gap-2 rounded-sm px-4 pt-5 pb-4',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
