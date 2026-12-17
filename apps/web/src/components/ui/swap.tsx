import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

const EXIT_MS = 180;

type Layer = { id: string; node: ReactNode };

export function Swap({
  id,
  children,
  className,
  reserve,
  ...rest
}: {
  id: string;
  children: ReactNode;
  className?: string;
  reserve?: readonly ReactNode[];
} & Omit<ComponentProps<'span'>, 'id' | 'children' | 'className'>) {
  const [shown, setShown] = useState<Layer>({ id, node: children });
  const [leaving, setLeaving] = useState<Layer | null>(null);
  const [swapped, setSwapped] = useState(false);

  if (shown.id !== id) {
    setLeaving(shown);
    setShown({ id, node: children });
    setSwapped(true);
  }

  useEffect(() => {
    if (!leaving) return undefined;
    const timer = window.setTimeout(() => setLeaving(null), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  return (
    <span className={cn('inline-grid place-items-center', className)} {...rest}>
      {reserve?.map((node, index) => (
        <span
          key={`reserve-${index}`}
          aria-hidden="true"
          className="invisible col-start-1 row-start-1"
          data-swap-reserve=""
        >
          {node}
        </span>
      ))}
      {leaving ? (
        <span
          key={`out-${leaving.id}`}
          aria-hidden="true"
          className="ui-swap-out col-start-1 row-start-1"
        >
          {leaving.node}
        </span>
      ) : null}
      <span key={id} className={cn('col-start-1 row-start-1', swapped && 'ui-swap-in')}>
        {children}
      </span>
    </span>
  );
}
