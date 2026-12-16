import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { leafShape } from './geometry';
import type { View } from './view';

export type AmbientArea = { left: number; right: number; top: number; bottom: number };
type LeafColors = { fill: string; light: string; vein: string };

type Fit = { scale: number; x: number; y: number };

const FIREFLY_BOX = 24;
const LEAF_BOX = 26;

function quiet() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function useFit(view: View) {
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

function place(fit: Fit, x: number, y: number, box: number) {
  const size = box * fit.scale;
  return {
    left: `${(fit.x + x * fit.scale - size / 2).toFixed(1)}px`,
    top: `${(fit.y + y * fit.scale - size / 2).toFixed(1)}px`,
    width: `${size.toFixed(1)}px`,
    height: `${size.toFixed(1)}px`,
  };
}

function pickSpot(area: AmbientArea, avoid?: AmbientArea) {
  let spot = { x: area.left, y: area.bottom };
  for (let tries = 0; tries < 8; tries += 1) {
    spot = {
      x: area.left + Math.random() * (area.right - area.left),
      y: area.top + Math.random() * (area.bottom - area.top),
    };
    if (
      !avoid ||
      !(spot.x > avoid.left && spot.x < avoid.right && spot.y > avoid.top && spot.y < avoid.bottom)
    )
      break;
  }
  return spot;
}

const STONE_FACE = { left: 322, right: 478, top: 180, bottom: 410 };

function Firefly({
  area,
  fit,
  core,
  halo,
}: {
  area: AmbientArea;
  fit: Fit;
  core: string;
  halo: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [rhythm] = useState(() => ({
    duration: 2000 + Math.random() * 2600,
    delay: Math.random() * 6000,
    double: Math.random() < 0.3,
    dx: (Math.random() - 0.5) * 18,
    dy: -4 - Math.random() * 10,
  }));
  const [spot, setSpot] = useState(() => pickSpot(area, STONE_FACE));
  const [round, setRound] = useState(0);
  const areaRef = useRef(area);
  useEffect(() => {
    areaRef.current = area;
  });

  useEffect(() => {
    const node = ref.current;
    if (!node || quiet()) return undefined;
    const dx = `${(rhythm.dx * fit.scale).toFixed(1)}px`;
    const dy = `${(rhythm.dy * fit.scale).toFixed(1)}px`;
    const away = `translate(${dx}, ${dy})`;
    const frames: Keyframe[] = rhythm.double
      ? [
          { opacity: 0, transform: 'translate(0, 0)' },
          { opacity: 1, offset: 0.07 },
          { opacity: 0.15, offset: 0.16 },
          { opacity: 0.95, offset: 0.3 },
          { opacity: 0, transform: away, offset: 0.69 },
          { opacity: 0, transform: away },
        ]
      : [
          { opacity: 0, transform: 'translate(0, 0)' },
          { opacity: 1, offset: 0.1 },
          { opacity: 0.9, offset: 0.27 },
          { opacity: 0, transform: away, offset: 0.66 },
          { opacity: 0, transform: away },
        ];
    const flash = node.animate(frames, {
      duration: rhythm.duration,
      delay: round === 0 ? -rhythm.delay % rhythm.duration : 0,
      easing: 'ease-in-out',
      fill: 'both',
    });
    flash.onfinish = () => {
      setSpot(pickSpot(areaRef.current, STONE_FACE));
      setRound((count) => count + 1);
    };
    return () => flash.cancel();
  }, [round, fit.scale, rhythm]);

  return (
    <div
      ref={ref}
      className="garden-ambient-item garden-firefly"
      style={place(fit, spot.x, spot.y, FIREFLY_BOX)}
      data-firefly=""
    >
      <svg viewBox="-12 -12 24 24" aria-hidden="true">
        <circle r="12" fill={halo} />
        <circle r="2.2" fill={core} />
      </svg>
    </div>
  );
}

function FallingLeaf({ area, fit, colors }: { area: AmbientArea; fit: Fit; colors: LeafColors }) {
  const fallRef = useRef<HTMLDivElement>(null);
  const swayRef = useRef<HTMLDivElement>(null);
  const [motion] = useState(() => ({
    duration: 11000 + Math.random() * 6000,
    delay: Math.random() * 17000,
    sway: 2600 + Math.random() * 1600,
    drift: (Math.random() - 0.3) * 80,
    land: Math.random() * 40,
    tilt: 70 + Math.random() * 40,
  }));
  const [shape] = useState(() => {
    const length = 14 + Math.random() * 5;
    return leafShape({
      length,
      width: length * 0.45,
      bend: length * 0.04,
      asym: 0.05,
      widest: 0.4,
      curl: length * 0.05,
    });
  });
  const [x, setX] = useState(() => area.left + Math.random() * (area.right - area.left));
  const [round, setRound] = useState(0);
  const areaRef = useRef(area);
  useEffect(() => {
    areaRef.current = area;
  });
  const fall = Math.max(0, area.bottom - motion.land - area.top);

  useEffect(() => {
    const leaf = fallRef.current;
    const sway = swayRef.current;
    if (!leaf || !sway || quiet()) return undefined;
    const to = `translate(${(motion.drift * fit.scale).toFixed(1)}px, ${(fall * fit.scale).toFixed(1)}px)`;
    const drop = leaf.animate(
      [
        { opacity: 0, transform: 'translate(0, 0)' },
        { opacity: 1, offset: 0.06 },
        { opacity: 1, transform: to, offset: 0.82 },
        { opacity: 0, transform: to, offset: 0.9 },
        { opacity: 0, transform: to },
      ],
      {
        duration: motion.duration,
        delay: round === 0 ? -motion.delay % motion.duration : 0,
        fill: 'both',
      },
    );
    const swing = (14 * fit.scale).toFixed(1);
    const rock = sway.animate(
      [
        { transform: `translateX(-${swing}px) rotate(-38deg)` },
        { transform: `translateX(${swing}px) rotate(38deg)` },
      ],
      {
        duration: motion.sway,
        iterations: Infinity,
        direction: 'alternate',
        easing: 'ease-in-out',
      },
    );
    drop.onfinish = () => {
      const next = areaRef.current;
      setX(next.left + Math.random() * (next.right - next.left));
      setRound((count) => count + 1);
    };
    return () => {
      drop.cancel();
      rock.cancel();
    };
  }, [round, fit.scale, motion, fall]);

  return (
    <div
      ref={fallRef}
      className="garden-ambient-item garden-leaf-fall"
      style={place(fit, x, area.top, LEAF_BOX)}
      data-falling-leaf=""
    >
      <div ref={swayRef} className="garden-ambient-item garden-leaf-sway">
        <svg viewBox="-13 -13 26 26" aria-hidden="true">
          <g transform={`rotate(${motion.tilt.toFixed(0)})`}>
            <path d={shape.outline} fill={colors.fill} />
            <path d={shape.light} fill={colors.light} />
            <path
              d={shape.ribs}
              fill="none"
              stroke={colors.vein}
              strokeOpacity="0.3"
              strokeWidth="0.5"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

export function Ambient({
  view,
  leaves,
  fireflies,
}: {
  view: View;
  leaves: { count: number; area: AmbientArea; colors: readonly LeafColors[] };
  fireflies: { count: number; glow: number; area: AmbientArea; core: string; halo: string };
}) {
  const { ref, fit } = useFit(view);
  return (
    <div ref={ref} aria-hidden="true" className="garden-ambient" data-layer="ambient">
      {fit ? (
        <>
          {Array.from({ length: leaves.count }, (_, index) => (
            <FallingLeaf
              key={`leaf-${index}`}
              area={leaves.area}
              fit={fit}
              colors={leaves.colors[index % leaves.colors.length]!}
            />
          ))}
          {fireflies.count > 0 ? (
            <div className="garden-ambient-group" style={{ opacity: fireflies.glow }}>
              {Array.from({ length: fireflies.count }, (_, index) => (
                <Firefly
                  key={`firefly-${index}`}
                  area={fireflies.area}
                  fit={fit}
                  core={fireflies.core}
                  halo={fireflies.halo}
                />
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
