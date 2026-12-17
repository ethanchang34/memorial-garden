import { useLayoutEffect, useRef, useState } from 'react';
import type { View } from './view';

export type Fit = { scale: number; x: number; y: number };

export function useFit(view: View) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<Fit | null>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const measure = () => {
      const width = node.clientWidth;
      const height = node.clientHeight;
      if (width === 0 || height === 0) return;
      const scale = Math.max(width / view.width, height / view.height);
      setFit({
        scale,
        x: (width - view.width * scale) / 2 - view.x * scale,
        y: height - view.height * scale - view.y * scale,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [view.x, view.y, view.width, view.height]);
  return { ref, fit };
}

export function place(fit: Fit, x: number, y: number, box: number) {
  const size = box * fit.scale;
  return {
    left: `${(fit.x + x * fit.scale - size / 2).toFixed(1)}px`,
    top: `${(fit.y + y * fit.scale - size / 2).toFixed(1)}px`,
    width: `${size.toFixed(1)}px`,
    height: `${size.toFixed(1)}px`,
  };
}
