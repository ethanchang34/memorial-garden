import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { cn } from '@/lib/utils';

export type HoldState = 'idle' | 'holding' | 'done';

type HoldButtonProps = Omit<ComponentProps<'button'>, 'onClick'> & {
  holdMs?: number;
  onHoldComplete: () => void;
  onTap?: () => void;
  onHoldStateChange?: (state: HoldState) => void;
  inactive?: boolean;
};

export const HOLD_MS = 1200;
const HOLD_KEYS = new Set([' ', 'Enter']);

export function HoldButton({
  holdMs = HOLD_MS,
  onHoldComplete,
  onTap,
  onHoldStateChange,
  inactive = false,
  className,
  children,
  style,
  ...props
}: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const [finished, setFinished] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const finishTimer = useRef<number | undefined>(undefined);
  const complete = useRef(onHoldComplete);
  const tap = useRef(onTap);
  const report = useRef(onHoldStateChange);

  useEffect(() => {
    complete.current = onHoldComplete;
    tap.current = onTap;
    report.current = onHoldStateChange;
  }, [onHoldComplete, onTap, onHoldStateChange]);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(finishTimer.current);
    },
    [],
  );

  function finish() {
    setFinished(true);
    report.current?.('done');
    window.clearTimeout(finishTimer.current);
    finishTimer.current = window.setTimeout(() => {
      setFinished(false);
      report.current?.('idle');
    }, 650);
    complete.current();
  }

  function start() {
    if (inactive) {
      tap.current?.();
      return;
    }
    if (timer.current !== undefined) return;
    setHolding(true);
    report.current?.('holding');
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      finish();
    }, holdMs);
  }

  function stop() {
    const early = timer.current !== undefined;
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
    if (early) {
      report.current?.('idle');
      tap.current?.();
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!HOLD_KEYS.has(event.key)) return;
    event.preventDefault();
    if (!event.repeat) start();
  }

  function onKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
    if (!HOLD_KEYS.has(event.key)) return;
    event.preventDefault();
    stop();
  }

  function onClick(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0 && !inactive && timer.current === undefined) finish();
  }

  return (
    <button
      type="button"
      aria-disabled={inactive || undefined}
      data-holding={holding || undefined}
      data-hold-done={finished || undefined}
      className={cn('touch-none select-none [-webkit-touch-callout:none]', className)}
      style={{ ...style, '--hold-ms': `${holdMs}ms` } as CSSProperties}
      onPointerDown={(event) => {
        if (event.button === 0) start();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={stop}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
}
