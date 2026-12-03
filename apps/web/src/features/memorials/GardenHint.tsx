import { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

type GardenHintProps = {
  id?: string;
  text: string;
  flash: string | null;
  className?: string;
};

const EDGE_GAP = 8;

export function GardenHint({ id, text, flash, className }: GardenHintProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const shiftRef = useRef(0);
  const [shift, setShift] = useState(0);
  const shown = flash ?? text;

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const fit = () => {
      const area = node.closest('[data-garden]')?.getBoundingClientRect();
      const left = Math.max(area?.left ?? 0, 0) + EDGE_GAP;
      const right = Math.min(area?.right ?? window.innerWidth, window.innerWidth) - EDGE_GAP;
      const box = node.getBoundingClientRect();
      const start = box.left - shiftRef.current;
      const end = box.right - shiftRef.current;
      let next = 0;
      if (end > right) next = right - end;
      if (start + next < left) next = left - start;
      next = Math.round(next);
      if (next !== shiftRef.current) {
        shiftRef.current = next;
        setShift(next);
      }
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [shown]);

  return (
    <>
      <span
        ref={ref}
        id={id}
        aria-hidden="true"
        data-garden-hint=""
        data-flash={flash ? '' : undefined}
        style={shift ? { transform: `translateX(${shift}px)` } : undefined}
        className={cn(
          'garden-hint absolute',
          flash
            ? 'opacity-100'
            : 'can-hover:peer-hover:opacity-100 opacity-0 peer-focus-visible:opacity-100',
          className,
        )}
      >
        {shown}
      </span>
      <span role="status" className="sr-only">
        {flash ?? ''}
      </span>
    </>
  );
}
