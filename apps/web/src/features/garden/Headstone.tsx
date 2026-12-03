import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { HOLD_MS } from '@/components/ui/hold-button';
import { layoutStoneName, type MeasureText } from '@/core/stoneName';
import { mixHex } from '@/core/timeOfDay';
import { FULL_DAYS, GROWTH_EASE } from '@/core/weathering';
import {
  HEADSTONE,
  hash,
  MOSS_START_DAYS,
  mossClumps,
  mossGrowth,
  mossSpecks,
  type MossClump,
} from './headstone';
import { hashSeed } from './moss';
import type { GardenPalette } from './palette';

const MOSS_START = (MOSS_START_DAYS / FULL_DAYS) ** GROWTH_EASE;

const LETTERING = { family: 'Cinzel', weight: 500, tracking: 0.06 };

let canvas: HTMLCanvasElement | null = null;

function measureCinzel(fontLoaded: boolean): MeasureText {
  if (fontLoaded) canvas ??= document.createElement('canvas');
  const ctx = fontLoaded ? (canvas?.getContext('2d') ?? null) : null;
  return (text, size) => {
    const shown = text.toUpperCase();
    const tracking = Math.max(0, Array.from(shown).length - 1) * LETTERING.tracking * size;
    if (!ctx) return Array.from(shown).length * 0.74 * size + tracking;
    ctx.font = `${LETTERING.weight} ${size}px ${LETTERING.family}, Georgia, serif`;
    return ctx.measureText(shown).width + tracking;
  };
}

function useLetteringReady() {
  const [ready, setReady] = useState(
    () => typeof document !== 'undefined' && !!document.fonts?.check('500 16px Cinzel'),
  );
  useEffect(() => {
    if (ready || typeof document === 'undefined' || !document.fonts) return;
    let live = true;
    void document.fonts
      .load('500 16px Cinzel')
      .catch(() => [])
      .then(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, [ready]);
  return ready;
}

type HeadstoneProps = {
  name: string;
  dates: string;
  level: number;
  seed: string;
  wiping: boolean;
  catching: boolean;
  p: GardenPalette;
  id: (key: string) => string;
  carving?: Carving;
};

export type Carving = 'sprig' | 'rose' | 'wreath' | 'dove';

const WREATH_LEAVES = Array.from({ length: 7 }, (_, index) => {
  const angle = ((100 + index * 24) * Math.PI) / 180;
  return { x: Math.cos(angle) * 11, y: Math.sin(angle) * 11, turn: 100 + index * 24 + 90 };
});

function CarvingMark({ carving }: { carving: Carving }) {
  if (carving === 'rose') {
    return (
      <>
        <path
          d="M390.5 219 Q389 210 395 208.5 Q400 206 405 208.5 Q411 210 409.5 219 Q407 228 400 228.5 Q393 228 390.5 219Z"
          stroke="none"
          opacity="0.35"
        />
        <path d="M391 218 Q394 225 400 225 Q406 225 409 218" fill="none" strokeWidth="1.1" />
        <path d="M394 212 Q400 208 406 212" fill="none" strokeWidth="1.1" />
        <path
          d="M400 220.5 Q396 220 396.5 216.5 Q397.5 213.5 401 214 Q404 215 403.2 218 Q402 220 399.8 218.8"
          fill="none"
          strokeWidth="1.1"
        />
        <path d="M400 228.5 L400 241" fill="none" strokeWidth="1.2" />
        <path
          d="M400 236 q-8 -0.5 -11 -6 q7 0 11 6Z M400 238 q8 -0.5 11 -6 q-7 0 -11 6Z"
          stroke="none"
        />
      </>
    );
  }
  if (carving === 'wreath') {
    return (
      <g transform="translate(400 222)">
        <path d="M-3 11 A11 11 0 1 1 3 11" fill="none" strokeWidth="1.1" />
        {WREATH_LEAVES.flatMap((leaf, index) =>
          [1, -1].map((side) => (
            <ellipse
              key={`${index}-${side}`}
              cx={leaf.x * side}
              cy={leaf.y}
              rx="3.4"
              ry="1.4"
              stroke="none"
              transform={`rotate(${side * leaf.turn + (side === 1 ? 25 : -25)} ${leaf.x * side} ${leaf.y})`}
            />
          )),
        )}
        <path
          d="M0 11 q-5 -3 -6 1 q2 3 6 -1Z M0 11 q5 -3 6 1 q-2 3 -6 -1Z M-1 11.5 l-3 6 M1 11.5 l3 6"
          fill="none"
          strokeWidth="0.9"
        />
      </g>
    );
  }
  if (carving === 'dove') {
    return (
      <>
        <path
          d="M383 222 C387 219 393 219 399 221.5 C405 223.5 411 224 419 221.5 L415 226 C409 228 401 229 394 228 C389 227 385 225.5 383 222Z"
          stroke="none"
        />
        <circle cx="384" cy="220.5" r="2.7" stroke="none" />
        <path d="M381.6 220.2 l-3 1 l3 0.8Z" stroke="none" />
        <path d="M391 221 C393 213 401 207 412 204.5 C408 210 404 216 399 221.5Z" stroke="none" />
        <path
          d="M396 222 C400 215 408 211.5 417 211 C412 215 407 219 402 223Z"
          stroke="none"
          opacity="0.55"
        />
        <path d="M415 223 L424 219.5 M415.5 224.5 L424.5 225" fill="none" strokeWidth="1.2" />
        <path d="M378.6 221.6 q-3 3 -2 7.5" fill="none" strokeWidth="0.8" />
        <path
          d="M377.6 225 q-3.4 -0.4 -4 -3 q3 0.2 4 3Z M377 228 q3 -0.6 3.6 -3.2 q-3 0.4 -3.6 3.2Z"
          stroke="none"
        />
      </>
    );
  }
  return (
    <>
      <path d="M400 234 Q384 224 378 212" strokeWidth="1.4" fill="none" />
      <path d="M400 234 Q416 224 422 212" strokeWidth="1.4" fill="none" />
      {[0, 1, 2].map((i) => (
        <g key={i} stroke="none">
          <path d={`M${388 - i * 4} ${228 - i * 6} q-6 -1 -8 -6 q6 0 8 6Z`} />
          <path d={`M${412 + i * 4} ${228 - i * 6} q6 -1 8 -6 q-6 0 -8 6Z`} />
        </g>
      ))}
      <circle cx="400" cy="236" r="2.2" stroke="none" />
    </>
  );
}

export function Headstone({
  name,
  dates,
  level,
  seed,
  wiping,
  catching,
  p,
  id,
  carving = 'sprig',
}: HeadstoneProps) {
  const url = (key: string) => `url(#${id(key)})`;
  const ready = useLetteringReady();
  const layout = useMemo(
    () => layoutStoneName(name, measureCinzel(ready), HEADSTONE.nameBox),
    [name, ready],
  );
  const n = (hashSeed(seed) % 89) + 3;
  const moss = useMemo(() => {
    const g = mossGrowth(level, MOSS_START);
    return {
      ledge: mossClumps(HEADSTONE.ledge, Math.max(0, g * 1.1 - 0.15), n + 9, 5),
      back: mossClumps(HEADSTONE.crown, Math.min(1, g * 1.05), n + 3, 6),
      crown: mossClumps(HEADSTONE.crown, Math.min(1, g * 1.15), n, 7),
      foot: mossClumps(HEADSTONE.foot, Math.min(1, g * 1.3), n + 5, 7, { rise: true }),
      groove: mossClumps(HEADSTONE.groove, Math.max(0, g - 0.4) * 1.3, n + 13, 2.6, {
        fromEnds: true,
      }),
      specks: mossSpecks([HEADSTONE.crown, HEADSTONE.foot], g, n),
    };
  }, [level, n]);

  const ink = mixHex(p.engraving, p.stoneShade, 0.25);
  const lineHeight = layout.size * 1.22;
  const first = HEADSTONE.nameCenter - ((layout.lines.length - 1) * lineHeight) / 2;
  const last = first + (layout.lines.length - 1) * lineHeight;
  const letters = {
    textAnchor: 'middle' as const,
    fontFamily: `${LETTERING.family}, Georgia, serif`,
    fontWeight: LETTERING.weight,
    letterSpacing: `${LETTERING.tracking}em`,
    style: { textTransform: 'uppercase' } as CSSProperties,
    fill: ink,
    filter: url('etch'),
  };
  const { depth, plinth } = HEADSTONE;
  const mossLayer = wiping ? 'garden-moss-wipe' : undefined;

  return (
    <g>
      <defs>
        <linearGradient id={id('hs-face')} x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0" stopColor={mixHex(p.stone, p.stoneShade, 0.5)} />
          <stop offset="0.6" stopColor={mixHex(p.stone, p.sun, 0.12)} />
          <stop offset="0.88" stopColor={p.stone} />
          <stop offset="1" stopColor={mixHex(p.stone, p.sun, 0.18)} />
        </linearGradient>
        <linearGradient
          id={id('hs-depth')}
          gradientUnits="userSpaceOnUse"
          x1="400"
          y1="183"
          x2="474"
          y2="387"
        >
          <stop offset="0" stopColor={mixHex(p.stone, p.sun, 0.3)} />
          <stop offset="0.45" stopColor={mixHex(p.stone, p.sun, 0.12)} />
          <stop offset="1" stopColor={mixHex(p.stone, p.stoneShade, 0.3)} />
        </linearGradient>
        <linearGradient id={id('hs-top')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sun} stopOpacity="0.28" />
          <stop offset="0.3" stopColor={p.sun} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('hs-plinth')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={mixHex(p.stone, p.sun, 0.22)} />
          <stop offset="1" stopColor={mixHex(p.stone, p.stoneShade, 0.15)} />
        </linearGradient>
        <linearGradient id={id('grime')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.grime} stopOpacity="0" />
          <stop offset="0.55" stopColor={p.grime} stopOpacity="0.25" />
          <stop offset="1" stopColor={p.grime} stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id={id('gleam')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={p.wax} stopOpacity="0" />
          <stop offset="0.5" stopColor={p.wax} stopOpacity="0.55" />
          <stop offset="1" stopColor={p.wax} stopOpacity="0" />
        </linearGradient>
        <clipPath id={id('stone-clip')}>
          <path d={HEADSTONE.face} />
        </clipPath>
        <mask
          id={id('behind-face')}
          maskUnits="userSpaceOnUse"
          x="290"
          y="150"
          width="220"
          height="280"
        >
          <rect x="290" y="150" width="220" height="280" fill="white" />
          <path d={HEADSTONE.face} fill="black" />
        </mask>
        <clipPath id={id('plinth-clip')}>
          <path d={`${plinth.top} ${plinth.front} ${plinth.side}`} />
        </clipPath>
        <filter id={id('hs-grain')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="7" />
          <feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.26  0 0 0 0 0.2  0 0 0 0.9 -0.35" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id={id('fur')} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="1.1"
            numOctaves="2"
            seed="4"
            result="n"
          />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" />
        </filter>
        <filter id={id('etch')} x="-5%" y="-20%" width="110%" height="140%">
          <feOffset in="SourceAlpha" dx="-0.45" dy="0.55" result="low" />
          <feFlood floodColor={mixHex(p.stone, p.sun, 0.55)} floodOpacity="0.9" />
          <feComposite in2="low" operator="in" result="lit" />
          <feOffset in="SourceAlpha" dx="0.25" dy="-0.3" result="high" />
          <feFlood floodColor={mixHex(p.engraving, p.shadow, 0.35)} floodOpacity="0.55" />
          <feComposite in2="high" operator="in" result="shade" />
          <feMerge>
            <feMergeNode in="lit" />
            <feMergeNode in="shade" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <path d={plinth.top} fill={url('hs-plinth')} />
      <path d={plinth.front} fill={mixHex(p.stone, p.stoneShade, 0.5)} />
      <path d={plinth.side} fill={mixHex(p.stone, p.sun, 0.12)} />
      <path d={plinth.lip} fill={mixHex(p.stone, p.sun, 0.35)} opacity="0.8" />
      <g clipPath={url('plinth-clip')}>
        <rect
          x="296"
          y="380"
          width="208"
          height="40"
          fill={p.stone}
          filter={url('hs-grain')}
          opacity="0.7"
        />
      </g>
      <path d={plinth.cast} fill={p.shadow} opacity="0.12" />

      <path
        d={HEADSTONE.face}
        transform={`translate(${depth.x} ${depth.y})`}
        fill={url('hs-depth')}
      />
      <path d={HEADSTONE.side} fill={url('hs-depth')} />
      <path d={HEADSTONE.face} fill={url('hs-face')} data-stone-face="" />
      <g clipPath={url('stone-clip')}>
        <rect x="300" y="160" width="200" height="260" fill={p.stone} filter={url('hs-grain')} />
        <rect x="300" y="160" width="200" height="260" fill={url('hs-top')} />
      </g>
      <path
        d={HEADSTONE.baseLine}
        fill="none"
        stroke={mixHex(p.stoneShade, p.shadow, 0.35)}
        strokeWidth="1.2"
        opacity="0.45"
      />
      <path
        d={HEADSTONE.groove}
        fill="none"
        stroke={mixHex(p.stoneShade, p.shadow, 0.25)}
        strokeWidth="2"
        opacity="0.55"
        transform="translate(-0.8 0.8)"
      />
      <path
        d={HEADSTONE.groove}
        fill="none"
        stroke={mixHex(p.stone, p.sun, 0.5)}
        strokeWidth="1.2"
        opacity="0.7"
      />

      <g
        fill={ink}
        stroke={ink}
        strokeLinecap="round"
        filter={url('etch')}
        opacity="0.8"
        data-carving={carving}
      >
        <CarvingMark carving={carving} />
      </g>
      <text {...letters} fontSize={layout.size} data-stone-name="">
        {layout.lines.map((line, index) => (
          <tspan key={index} x="400" y={first + index * lineHeight}>
            {index < layout.lines.length - 1 && !line.endsWith('-') ? `${line} ` : line}
          </tspan>
        ))}
      </text>
      {name || dates ? (
        <path
          d={`M388 ${last + 9} L412 ${last + 9}`}
          stroke={ink}
          strokeWidth="0.8"
          strokeLinecap="round"
          opacity="0.6"
        />
      ) : null}
      <text {...letters} x="400" y={last + 23} fontSize="9.5">
        {dates}
      </text>

      <g aria-hidden="true" data-moss="" data-grime={level.toFixed(2)}>
        <g
          className="garden-moss-layer"
          data-catching={catching || undefined}
          style={{ '--hold-ms': `${HOLD_MS}ms` } as CSSProperties}
        >
          <g className={mossLayer}>
            <g clipPath={url('stone-clip')}>
              <rect
                x="300"
                y="160"
                width="200"
                height="240"
                fill={url('grime')}
                opacity={0.3 * level}
              />
              {wiping ? (
                <rect
                  className="garden-wipe-streak"
                  x="272"
                  y="188"
                  width="40"
                  height="204"
                  fill={p.wax}
                  opacity="0.35"
                  transform="skewX(-12)"
                />
              ) : null}
              <g opacity={0.25 + level * 0.35}>
                {moss.specks.map((s) => (
                  <circle
                    key={s.k}
                    cx={s.x}
                    cy={s.y}
                    r={s.r}
                    fill={hash(s.k + 4) > 0.7 ? p.lichen : p.moss}
                  />
                ))}
              </g>
            </g>
            <g filter={url('fur')}>
              <Clumps clumps={moss.ledge} p={p} />
              <g mask={url('behind-face')}>
                <g transform={`translate(${depth.x} ${depth.y})`}>
                  <Clumps clumps={moss.back} p={p} />
                </g>
              </g>
            </g>
            <g filter={url('fur')}>
              <Clumps clumps={moss.crown} p={p} />
              <Clumps clumps={moss.foot} p={p} />
              <Clumps clumps={moss.groove} p={p} />
            </g>
          </g>
        </g>
        {wiping ? (
          <g clipPath={url('stone-clip')}>
            <rect
              className="garden-gleam"
              x="242"
              y="188"
              width="70"
              height="204"
              fill={url('gleam')}
              data-gleam=""
            />
          </g>
        ) : null}
      </g>
    </g>
  );
}

function Clumps({ clumps, p }: { clumps: MossClump[]; p: GardenPalette }) {
  if (clumps.length === 0) return null;
  const shade = mixHex(p.mossShade, p.shadow, 0.15);
  const mid = mixHex(p.moss, p.mossShade, 0.2);
  const top = mixHex(p.moss, p.mossLight, 0.45);
  const light = mixHex(p.mossLight, p.lichen, 0.2);
  return (
    <g>
      {clumps.map((c) => (
        <circle key={`s${c.k}`} cx={c.x - 0.4} cy={c.y + c.r * 0.28} r={c.r} fill={shade} />
      ))}
      {clumps.map((c) => (
        <circle key={`m${c.k}`} cx={c.x} cy={c.y} r={c.r * 0.9} fill={mid} />
      ))}
      {clumps.map((c) => (
        <circle
          key={`t${c.k}`}
          cx={c.x + c.r * 0.22}
          cy={c.y - c.r * 0.3}
          r={c.r * 0.58}
          fill={top}
        />
      ))}
      {clumps
        .filter((c) => hash(c.k + 7) > 0.55)
        .map((c) => (
          <circle
            key={`h${c.k}`}
            cx={c.x + c.r * 0.35}
            cy={c.y - c.r * 0.5}
            r={c.r * 0.28}
            fill={light}
          />
        ))}
    </g>
  );
}
