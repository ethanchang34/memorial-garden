import { useEffect, useMemo, useState } from 'react';
import type { FlowerType } from '@/core/flowers';
import { mixHex } from '@/core/timeOfDay';
import {
  bouquet,
  shownVases,
  VASE_MOUTH_Y,
  VASE_ORIGIN,
  vaseTransform,
  type Stem,
} from './flowers';
import { frontRing, leafPath, petalPath, vesselOutline, type Point } from './geometry';
import {
  FLOWER_COLORS,
  sceneLit,
  STEM_COLORS,
  type BloomColors,
  type GardenPalette,
} from './palette';

const VASE_PROFILE: Point[] = [
  [416, 19],
  [410, 24],
  [394, 31],
  [376, 30],
  [360, 22],
  [348, 14],
  [340, 13],
  [VASE_MOUTH_Y, 17],
];

const VASE = vesselOutline(VASE_ORIGIN.x, VASE_PROFILE, 4, 3);
const LIP = frontRing(VASE_ORIGIN.x, VASE.rimY, VASE.rimRx, VASE.rimRy, 13, 2.5);

export type VaseLook = 'current' | 'sunlit' | 'glazed' | 'banded';

type FlowerVasesProps = {
  types: readonly FlowerType[];
  justPlaced: boolean;
  p: GardenPalette;
  id: (key: string) => string;
  look?: VaseLook;
};

const BASE_Y = VASE_ORIGIN.base;
const X = VASE_ORIGIN.x;

export function FlowerVases({ types, justPlaced, p, id, look = 'current' }: FlowerVasesProps) {
  const stems = useMemo(() => bouquet(types), [types]);
  const [previous, setPrevious] = useState(stems);
  const [arrived, setArrived] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<Stem | null>(null);
  if (previous !== stems) {
    setPrevious(stems);
    const before = new Set(previous.map((stem) => stem.key));
    const after = new Set(stems.map((stem) => stem.key));
    const added = stems.filter((stem) => !before.has(stem.key));
    const removed = previous.filter((stem) => !after.has(stem.key));
    if (added.length === 1 && removed.length === 0) setArrived(added[0]!.key);
    if (removed.length === 1 && added.length === 0) {
      setLeaving(removed[0]!);
      if (removed[0]!.key === arrived) setArrived(null);
    }
  }

  useEffect(() => {
    if (!leaving) return undefined;
    const timer = window.setTimeout(() => setLeaving(null), 800);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  const newKey = justPlaced ? arrived : null;
  const wobbleVase = stems.find((stem) => stem.key === newKey)?.vase ?? leaving?.vase ?? null;
  const lit = (hex: string) => sceneLit(hex, p);
  const url = (key: string) => `url(#${id(key)})`;
  const shown = shownVases(stems.length + (leaving ? 1 : 0));

  return (
    <g aria-hidden="true" data-slot="vase" data-flowers={stems.length}>
      <defs>
        <linearGradient id={id('vase-clay')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={p.clayShade} />
          <stop offset="0.55" stopColor={p.clay} />
          <stop offset="1" stopColor={mixHex(p.clay, p.clayShade, 0.7)} />
        </linearGradient>
        <filter id={id('vase-grain')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.6 1.4" numOctaves="2" seed="12" />
          <feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 0 0.06  0 0 0 0.35 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        {look !== 'current' ? <VaseDefs look={look} p={p} id={id} /> : null}
        <clipPath id={id('vase-mouth')}>
          <rect x={VASE_ORIGIN.x - 200} y={VASE.rimY - 300} width="400" height={300 + 1} />
          <ellipse cx={VASE_ORIGIN.x} cy={VASE.rimY + 1} rx="13" ry="2.5" />
        </clipPath>
      </defs>
      {shown.map((slot) => (
        <g
          key={slot.index}
          transform={vaseTransform(slot)}
          data-vase={slot.index}
          data-stems={stems.filter((stem) => stem.vase === slot.index).length}
        >
          {look === 'current' ? (
            <ellipse
              cx={VASE_ORIGIN.x}
              cy={VASE_ORIGIN.base + 2}
              rx="34"
              ry="6"
              fill={p.shadow}
              opacity="0.2"
            />
          ) : (
            <VaseShadow p={p} url={url} />
          )}
          <g
            className={
              slot.index !== wobbleVase
                ? undefined
                : newKey !== null && stems.some((stem) => stem.key === newKey)
                  ? 'garden-vase-wobble'
                  : 'garden-vase-wobble-out'
            }
          >
            {look === 'current' ? (
              <>
                <path d={VASE.body} fill={url('vase-clay')} />
                <path d={VASE.body} fill={p.clay} filter={url('vase-grain')} />
                <ellipse
                  cx={VASE_ORIGIN.x}
                  cy={VASE.rimY}
                  rx={VASE.rimRx}
                  ry={VASE.rimRy + 3}
                  fill={mixHex(p.clay, p.clayShade, 0.15)}
                />
                <ellipse
                  cx={VASE_ORIGIN.x}
                  cy={VASE.rimY + 1}
                  rx="13"
                  ry="2.5"
                  fill={mixHex(p.clayShade, p.shadow, 0.4)}
                />
              </>
            ) : (
              <VaseBody look={look} p={p} url={url} />
            )}
            <g clipPath={url('vase-mouth')} data-vase-stems="">
              {stems
                .filter((stem) => stem.vase === slot.index)
                .map((stem) => (
                  <Flower
                    key={stem.key}
                    stem={stem}
                    motion={stem.key === newKey ? 'arrive' : undefined}
                    lit={lit}
                  />
                ))}
              {leaving && leaving.vase === slot.index ? (
                <Flower key={`leaving-${leaving.key}`} stem={leaving} motion="leave" lit={lit} />
              ) : null}
            </g>
            <path
              d={LIP}
              fill={look === 'current' ? mixHex(p.clay, p.clayShade, 0.15) : url('vase-lip')}
            />
          </g>
        </g>
      ))}
    </g>
  );
}

function lightOf(p: GardenPalette, amount: number) {
  return mixHex(p.clay, mixHex(p.sun, p.flameHeart, 0.5), amount * (0.45 + 0.55 * p.sunGlow));
}

function VaseDefs({
  look,
  p,
  id,
}: {
  look: Exclude<VaseLook, 'current'>;
  p: GardenPalette;
  id: (key: string) => string;
}) {
  const glazed = look === 'glazed';
  const body = glazed ? mixHex(p.clay, p.clayShade, 0.35) : p.clay;
  const shade = glazed ? mixHex(p.clayShade, p.shadow, 0.25) : p.clayShade;
  return (
    <>
      <linearGradient id={id('vase-form')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={mixHex(shade, body, 0.35)} />
        <stop offset="0.1" stopColor={mixHex(shade, p.shadow, 0.3)} />
        <stop offset="0.3" stopColor={shade} />
        <stop offset="0.55" stopColor={mixHex(body, shade, 0.25)} />
        <stop offset="0.74" stopColor={body} />
        <stop offset="0.84" stopColor={glazed ? mixHex(body, p.clay, 0.6) : lightOf(p, 0.55)} />
        <stop offset="0.93" stopColor={mixHex(body, shade, 0.15)} />
        <stop offset="1" stopColor={mixHex(body, shade, 0.6)} />
      </linearGradient>
      <linearGradient id={id('vase-height')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.shadow} stopOpacity="0" />
        <stop offset="0.12" stopColor={p.shadow} stopOpacity="0.28" />
        <stop offset="0.2" stopColor={p.shadow} stopOpacity="0" />
        <stop offset="0.78" stopColor={p.shadow} stopOpacity="0" />
        <stop offset="1" stopColor={p.shadow} stopOpacity="0.32" />
      </linearGradient>
      <radialGradient id={id('vase-bounce')} cx="0.15" cy="0.8" r="0.4">
        <stop offset="0" stopColor={mixHex(p.ground, p.sun, 0.3)} stopOpacity="0.4" />
        <stop offset="1" stopColor={p.ground} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={id('vase-inside')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={mixHex(shade, body, 0.5)} />
        <stop offset="0.55" stopColor={mixHex(shade, p.shadow, 0.35)} />
        <stop offset="1" stopColor={mixHex(shade, p.shadow, 0.6)} />
      </linearGradient>
      <linearGradient id={id('vase-rim')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={mixHex(body, shade, 0.3)} />
        <stop offset="0.7" stopColor={lightOf(p, 0.3)} />
        <stop offset="1" stopColor={mixHex(body, shade, 0.2)} />
      </linearGradient>
      <linearGradient id={id('vase-lip')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={shade} />
        <stop offset="0.5" stopColor={mixHex(body, shade, 0.3)} />
        <stop offset="0.8" stopColor={lightOf(p, 0.25)} />
        <stop offset="1" stopColor={mixHex(body, shade, 0.35)} />
      </linearGradient>
      <radialGradient id={id('vase-cast')} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={p.shadow} stopOpacity="0.3" />
        <stop offset="1" stopColor={p.shadow} stopOpacity="0" />
      </radialGradient>
      <clipPath id={id('vase-body')}>
        <path d={VASE.body} />
      </clipPath>
      {glazed ? (
        <linearGradient id={id('vase-foot')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={mixHex(p.wax, p.clay, 0.55)} />
          <stop offset="0.75" stopColor={mixHex(p.wax, p.clay, 0.35)} />
          <stop offset="1" stopColor={mixHex(p.wax, p.clayShade, 0.55)} />
        </linearGradient>
      ) : null}
    </>
  );
}

function VaseShadow({ p, url }: { p: GardenPalette; url: (key: string) => string }) {
  return (
    <>
      <path
        d={`M${X + 20} ${BASE_Y + 1} Q${X - 10} ${BASE_Y + 10} ${X - 62} ${BASE_Y + 7} Q${X - 78} ${BASE_Y + 4} ${X - 60} ${BASE_Y - 2} Q${X - 20} ${BASE_Y - 6} ${X + 20} ${BASE_Y + 1}Z`}
        fill={p.shadow}
        opacity={0.12 + 0.12 * p.sunGlow}
      />
      <ellipse cx={X - 4} cy={BASE_Y + 2} rx="36" ry="6" fill={url('vase-cast')} />
      <ellipse cx={X - 1} cy={BASE_Y + 0.5} rx="22" ry="2.6" fill={p.shadow} opacity="0.4" />
    </>
  );
}

function VaseBody({
  look,
  p,
  url,
}: {
  look: Exclude<VaseLook, 'current'>;
  p: GardenPalette;
  url: (key: string) => string;
}) {
  const glazed = look === 'glazed';
  const shade = glazed ? mixHex(p.clayShade, p.shadow, 0.25) : p.clayShade;
  const box = { x: X - 40, y: VASE.rimY - 4, width: 80, height: BASE_Y - VASE.rimY + 14 };
  const band = (y: number, rx: number, ry: number) =>
    `M${X - rx} ${y} A${rx} ${ry} 0 0 0 ${X + rx} ${y}`;
  return (
    <>
      <path d={VASE.body} fill={url('vase-form')} />
      <g clipPath={url('vase-body')}>
        <path d={VASE.body} fill={p.clay} filter={url('vase-grain')} opacity={glazed ? 0.4 : 1} />
        <rect {...box} fill={url('vase-height')} />
        <rect {...box} fill={url('vase-bounce')} />
        {glazed ? (
          <>
            <path
              d={`M${X - 40} ${BASE_Y - 13} Q${X - 30} ${BASE_Y - 9} ${X - 20} ${BASE_Y - 12} T${X} ${BASE_Y - 11} T${X + 20} ${BASE_Y - 13} T${X + 40} ${BASE_Y - 11} L${X + 40} ${BASE_Y + 10} L${X - 40} ${BASE_Y + 10}Z`}
              fill={url('vase-foot')}
            />
            <ellipse
              cx={X + 15}
              cy="372"
              rx="3.2"
              ry="15"
              transform={`rotate(-8 ${X + 15} 372)`}
              fill={p.flameHeart}
              opacity={0.18 + 0.3 * p.sunGlow}
            />
            <ellipse cx={X + 13} cy="353" rx="1.6" ry="3" fill={p.flameHeart} opacity="0.35" />
          </>
        ) : null}
        {look === 'banded' ? (
          <g fill="none" strokeLinecap="round">
            {[
              [372, 30.5, 5],
              [380, 30.5, 5],
              [400, 29, 5.5],
            ].map(([y, rx, ry]) => (
              <g key={y}>
                <path
                  d={band(y!, rx!, ry!)}
                  stroke={mixHex(shade, p.shadow, 0.3)}
                  strokeWidth="1"
                  opacity="0.55"
                />
                <path
                  d={band(y! + 1, rx!, ry!)}
                  stroke={lightOf(p, 0.4)}
                  strokeWidth="0.6"
                  opacity="0.6"
                />
              </g>
            ))}
          </g>
        ) : null}
      </g>
      <ellipse cx={X} cy={VASE.rimY} rx={VASE.rimRx} ry={VASE.rimRy + 3} fill={url('vase-rim')} />
      <ellipse cx={X} cy={VASE.rimY + 1} rx="13" ry="2.5" fill={url('vase-inside')} />
      <path
        d={`M${X - 12.5} ${VASE.rimY + 1.2} A12.5 2.2 0 0 0 ${X + 12.5} ${VASE.rimY + 1.2}`}
        fill="none"
        stroke={mixHex(shade, p.shadow, 0.6)}
        strokeWidth="1.4"
        opacity="0.6"
      />
    </>
  );
}

function Flower({
  stem,
  motion,
  lit,
}: {
  stem: Stem;
  motion?: 'arrive' | 'leave';
  lit: (hex: string) => string;
}) {
  const [bx, by] = stem.base;
  const [cx, cy] = stem.control;
  const [hx, hy] = stem.head;
  const path = `M${bx} ${by} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`;
  const anchor = (
    <rect x={bx - 60} y={by - 100} width="120" height="100" fill="none" pointerEvents="none" />
  );

  return (
    <g
      className={
        motion === 'arrive'
          ? 'garden-flower-new'
          : motion === 'leave'
            ? 'garden-flower-leave'
            : undefined
      }
      data-flower={motion === 'leave' ? undefined : stem.type}
      data-leaving={motion === 'leave' || undefined}
    >
      {anchor}
      <g className="garden-flower-sway" style={{ animationDuration: `${stem.sway}s` }}>
        {anchor}
        <path
          d={path}
          stroke={lit(STEM_COLORS.stem)}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={path}
          stroke={lit(STEM_COLORS.light)}
          strokeOpacity="0.5"
          strokeWidth="0.6"
          fill="none"
          transform="translate(0.6 0)"
        />
        {stem.leaves.map((leaf, index) => (
          <g
            key={index}
            transform={`translate(${leaf.at[0].toFixed(1)} ${leaf.at[1].toFixed(1)}) rotate(${leaf.angle.toFixed(1)})`}
          >
            <path d={leafPath(leaf.length, leaf.length * 0.42)} fill={lit(STEM_COLORS.leaf)} />
            <path
              d={`M1 0 Q${(leaf.length * 0.5).toFixed(1)} -0.8 ${(leaf.length * 0.9).toFixed(1)} 0`}
              stroke={lit(STEM_COLORS.leafLight)}
              strokeOpacity="0.7"
              strokeWidth="0.5"
              fill="none"
            />
          </g>
        ))}
        <g
          transform={`translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${stem.tilt.toFixed(1)})`}
        >
          <Bloom type={stem.type} size={stem.size} lit={lit} />
        </g>
      </g>
    </g>
  );
}

export function Bloom({
  type,
  size: r,
  lit,
}: {
  type: FlowerType;
  size: number;
  lit: (hex: string) => string;
}) {
  const c: BloomColors = FLOWER_COLORS[type];
  const deep = lit(c.deep);
  const mid = lit(c.mid);
  const light = lit(c.light);
  const center = lit(c.center);

  if (type === 'tulip') {
    const f = (n: number) => (n * r).toFixed(2);
    return (
      <g>
        <path
          d={`M${f(-0.5)} ${f(0.35)} C${f(-0.62)} ${f(-0.45)} ${f(-0.22)} ${f(-1.05)} 0 ${f(-1)} C${f(0.22)} ${f(-1.05)} ${f(0.62)} ${f(-0.45)} ${f(0.5)} ${f(0.35)} Q0 ${f(0.7)} ${f(-0.5)} ${f(0.35)}Z`}
          fill={deep}
        />
        <path
          d={`M${f(-0.52)} ${f(0.32)} C${f(-0.6)} ${f(-0.35)} ${f(-0.32)} ${f(-0.9)} ${f(-0.06)} ${f(-0.82)} C${f(0.12)} ${f(-0.35)} ${f(0.1)} ${f(0.25)} ${f(0.02)} ${f(0.58)} Q${f(-0.32)} ${f(0.55)} ${f(-0.52)} ${f(0.32)}Z`}
          fill={mid}
        />
        <path
          d={`M${f(0.52)} ${f(0.32)} C${f(0.6)} ${f(-0.35)} ${f(0.32)} ${f(-0.9)} ${f(0.06)} ${f(-0.82)} C${f(-0.12)} ${f(-0.35)} ${f(-0.1)} ${f(0.25)} ${f(-0.02)} ${f(0.58)} Q${f(0.32)} ${f(0.55)} ${f(0.52)} ${f(0.32)}Z`}
          fill={light}
          opacity="0.9"
        />
      </g>
    );
  }

  if (type === 'rose') {
    return (
      <g transform="scale(1 0.9)">
        {[0, 72, 144, 216, 288].map((angle) => (
          <circle
            key={angle}
            cx={(Math.cos((angle * Math.PI) / 180) * r * 0.42).toFixed(2)}
            cy={(Math.sin((angle * Math.PI) / 180) * r * 0.42).toFixed(2)}
            r={r * 0.52}
            fill={deep}
          />
        ))}
        <circle r={r * 0.66} fill={mid} />
        <path
          d={`M${r * 0.05} ${-r * 0.05} a${r * 0.16} ${r * 0.16} 0 1 1 ${-r * 0.24} ${r * 0.1} a${r * 0.32} ${r * 0.3} 0 1 1 ${r * 0.56} ${r * 0.1} a${r * 0.46} ${r * 0.42} 0 0 1 ${-r * 0.8} ${r * 0.12}`}
          fill="none"
          stroke={center}
          strokeWidth={Math.max(0.6, r * 0.09)}
          strokeLinecap="round"
        />
        <path
          d={`M${-r * 0.5} ${-r * 0.2} q${r * 0.3} ${-r * 0.42} ${r * 0.7} ${-r * 0.32}`}
          fill="none"
          stroke={light}
          strokeOpacity="0.7"
          strokeWidth={Math.max(0.5, r * 0.07)}
          strokeLinecap="round"
        />
      </g>
    );
  }

  const petals = type === 'daisy' ? 14 : 5;
  const length = type === 'daisy' ? r : r * 0.95;
  const width = type === 'daisy' ? r * 0.3 : r * 0.95;
  const tip = type === 'daisy' ? 0.62 : 0.5;
  return (
    <g transform="scale(1 0.86)">
      {Array.from({ length: petals }, (_, index) => {
        const angle = (index * 360) / petals + (type === 'poppy' ? 18 : 0);
        return (
          <g key={index} transform={`rotate(${angle.toFixed(1)})`}>
            <path
              d={petalPath(length, width, tip)}
              fill={deep}
              transform="translate(0.4 0.6)"
              opacity="0.5"
            />
            <path d={petalPath(length, width, tip)} fill={mid} />
            {type === 'poppy' ? (
              <path d={petalPath(length * 0.72, width * 0.62, tip)} fill={light} opacity="0.55" />
            ) : null}
          </g>
        );
      })}
      <circle r={r * (type === 'daisy' ? 0.3 : 0.24)} fill={center} />
      <circle
        cx={-r * 0.06}
        cy={-r * 0.07}
        r={r * 0.09}
        fill={type === 'daisy' ? light : mid}
        opacity="0.6"
      />
    </g>
  );
}
