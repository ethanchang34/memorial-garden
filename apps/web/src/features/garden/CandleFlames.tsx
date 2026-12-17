import { useLayoutEffect, useState, type CSSProperties } from 'react';
import { CANDLE_CLUSTER_MAX } from '@/core/candles';
import { useFit, type Fit } from './ambientFit';
import { clusterSlots, flamePath, type CandleSlot } from './candleSlots';
import type { GardenPalette } from './palette';
import type { View } from './view';

type Origin = { x: number; y: number };

function flameBox(slot: CandleSlot) {
  const top = slot.base - slot.height - 6 * slot.scale + 2;
  const h = 13 * slot.scale;
  const w = 3.6 * slot.scale;
  return { left: slot.x - w, top: top - h, width: w * 2, height: h * 1.025 };
}

function Flame({
  slot,
  fit,
  fresh,
  p,
  gradient,
}: {
  slot: CandleSlot;
  fit: Fit;
  fresh: boolean;
  p: GardenPalette;
  gradient: string;
}) {
  const box = flameBox(slot);
  const wickTop = slot.base - slot.height - 6 * slot.scale;
  const style: CSSProperties = {
    left: `${(fit.x + box.left * fit.scale).toFixed(1)}px`,
    top: `${(fit.y + box.top * fit.scale).toFixed(1)}px`,
    width: `${(box.width * fit.scale).toFixed(1)}px`,
    height: `${(box.height * fit.scale).toFixed(1)}px`,
  };
  return (
    <div
      className={fresh ? 'garden-ambient-item garden-flame-new' : 'garden-ambient-item'}
      style={style}
      data-flame=""
    >
      <div
        className="garden-ambient-item garden-flame"
        style={{ inset: 0, animationDelay: `${-(slot.index * 0.37) % 1.9}s` }}
      >
        <svg
          viewBox={`${box.left} ${box.top} ${box.width} ${box.height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={gradient} cx="0.5" cy="0.72" r="0.62">
              <stop offset="0" stopColor={p.flameCore} />
              <stop offset="0.35" stopColor={p.flameMid} />
              <stop offset="0.75" stopColor={p.flameEdge} />
              <stop offset="1" stopColor={p.flameTip} stopOpacity="0.8" />
            </radialGradient>
          </defs>
          <path d={flamePath(slot.x, wickTop + 2, slot.scale)} fill={`url(#${gradient})`} />
          <ellipse
            cx={slot.x}
            cy={wickTop - 1.5 * slot.scale}
            rx={1.3 * slot.scale}
            ry={2.4 * slot.scale}
            fill={p.flameHeart}
            opacity="0.9"
          />
        </svg>
      </div>
    </div>
  );
}

export function CandleFlames({
  view,
  lit,
  justLit,
  p,
  id,
}: {
  view: View;
  lit: number;
  justLit: boolean;
  p: GardenPalette;
  id: (key: string) => string;
}) {
  const { ref, fit } = useFit(view);
  const [origin, setOrigin] = useState<Origin | null>(null);
  const count = Math.min(CANDLE_CLUSTER_MAX, lit);

  useLayoutEffect(() => {
    const cluster = ref.current
      ?.closest('[data-garden]')
      ?.querySelector<SVGGraphicsElement>('[data-slot="candle"]');
    if (!cluster || count === 0) return;
    const box = cluster.getBBox();
    setOrigin({ x: box.x + box.width / 2, y: box.y + box.height });
  }, [ref, count, view.x, view.y, view.width, view.height]);

  const slots = clusterSlots(count);
  const newest = count - 1;
  return (
    <div ref={ref} aria-hidden="true" className="garden-ambient" data-layer="flames">
      {fit && count > 0 ? (
        <div
          className="garden-flames"
          style={
            {
              '--fit': fit.scale,
              transformOrigin: origin
                ? `${(fit.x + origin.x * fit.scale).toFixed(1)}px ${(fit.y + origin.y * fit.scale).toFixed(1)}px`
                : undefined,
            } as CSSProperties
          }
        >
          {slots.map((slot) => (
            <Flame
              key={slot.index}
              slot={slot}
              fit={fit}
              fresh={slot.index === newest && justLit}
              p={p}
              gradient={id(`flame-${slot.index}`)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
