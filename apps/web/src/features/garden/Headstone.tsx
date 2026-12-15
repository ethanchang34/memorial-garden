import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { HOLD_MS } from '@/components/ui/hold-button';
import { layoutStoneName, type MeasureText } from '@/core/stoneName';
import { mixHex } from '@/core/timeOfDay';
import { FULL_DAYS, GROWTH_EASE } from '@/core/weathering';
import {
  baseLine,
  castShadow,
  depthFaces,
  HEADSTONE,
  hash,
  MOSS_START_DAYS,
  mossClumps,
  mossGrowth,
  mossSpecks,
  type MossClump,
} from './headstone';
import { hashSeed } from './moss';
import { STONE_SHAPES, type StoneCarving, type StoneShape } from './stoneShapes';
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
  shape?: StoneShape;
  carving?: StoneCarving;
  p: GardenPalette;
  id: (key: string) => string;
};

const WREATH_LEAVES = Array.from({ length: 7 }, (_, index) => {
  const angle = ((100 + index * 24) * Math.PI) / 180;
  return { x: Math.cos(angle) * 11, y: Math.sin(angle) * 11, turn: 100 + index * 24 + 90 };
});

function Wreath() {
  return (
    <g>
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

export function Headstone({
  name,
  dates,
  level,
  seed,
  wiping,
  catching,
  shape = 'arch',
  carving = 'wreath',
  p,
  id,
}: HeadstoneProps) {
  const S = STONE_SHAPES[shape];
  const url = (key: string) => `url(#${id(key)})`;
  const ready = useLetteringReady();
  const layout = useMemo(
    () => layoutStoneName(name, measureCinzel(ready), S.nameBox),
    [name, ready, S],
  );
  const n = (hashSeed(seed) % 89) + 3;
  const moss = useMemo(() => {
    const g = mossGrowth(level, MOSS_START);
    return {
      ledge: mossClumps(HEADSTONE.ledge, Math.max(0, g * 1.1 - 0.15), n + 9, 5),
      back: mossClumps(S.crown, Math.min(1, g * 1.05), n + 3, 6),
      crown: mossClumps(S.crown, Math.min(1, g * 1.15), n, 7),
      foot: mossClumps(S.foot, Math.min(1, g * 1.3), n + 5, 7, { rise: true }),
      groove: S.groove
        ? mossClumps(S.groove, Math.max(0, g - 0.4) * 1.3, n + 13, 2.6, { fromEnds: true })
        : [],
      specks: mossSpecks([S.crown, S.foot], g, n),
    };
  }, [level, n, S]);

  const ink = mixHex(p.engraving, p.stoneShade, 0.25);
  const lineHeight = layout.size * 1.22;
  const first = S.nameCenter - ((layout.lines.length - 1) * lineHeight) / 2;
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
          <path d={S.face} />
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
          <path d={S.face} fill="black" />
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
      <path d={castShadow(S.face)} fill={p.shadow} opacity="0.12" />

      <path
        d={S.face}
        transform={`translate(${depth.x} ${depth.y})`}
        fill={mixHex(p.stone, p.stoneShade, 0.3)}
      />
      {depthFaces(S.face, depth).map((side) => {
        const fill = mixHex(
          mixHex(p.stone, p.stoneShade, 0.32),
          mixHex(p.stone, p.sun, 0.34),
          side.light,
        );
        return (
          <path
            key={side.light}
            d={side.d}
            fill={fill}
            stroke={fill}
            strokeWidth="0.6"
            strokeLinejoin="round"
            data-stone-depth={side.light}
          />
        );
      })}
      <path d={S.face} fill={url('hs-face')} data-stone-face={shape} />
      <g clipPath={url('stone-clip')}>
        <rect x="300" y="160" width="200" height="260" fill={p.stone} filter={url('hs-grain')} />
        <rect x="300" y="160" width="200" height="260" fill={url('hs-top')} />
      </g>
      <path
        d={baseLine(S.face, depth)}
        fill="none"
        stroke={mixHex(p.stoneShade, p.shadow, 0.35)}
        strokeWidth="1.2"
        opacity="0.45"
      />
      {S.groove ? (
        <>
          <path
            d={S.groove}
            fill="none"
            stroke={mixHex(p.stoneShade, p.shadow, 0.25)}
            strokeWidth="2"
            opacity="0.55"
            transform="translate(-0.8 0.8)"
          />
          <path
            d={S.groove}
            fill="none"
            stroke={mixHex(p.stone, p.sun, 0.5)}
            strokeWidth="1.2"
            opacity="0.7"
          />
        </>
      ) : null}

      {S.emblem && carving !== 'none' ? (
        <g
          fill={ink}
          stroke={ink}
          strokeLinecap="round"
          filter={url('etch')}
          opacity="0.8"
          data-carving={carving}
          transform={`translate(${S.emblem.x} ${S.emblem.y}) scale(${S.emblem.scale})`}
        >
          <Emblem kind={carving} />
        </g>
      ) : null}
      <text {...letters} fontSize={layout.size} data-stone-name="">
        {layout.lines.map((line, index) => (
          <tspan key={index} x="400" y={first + index * lineHeight}>
            {index < layout.lines.length - 1 && !line.endsWith('-') ? `${line} ` : line}
          </tspan>
        ))}
      </text>
      {name && dates ? (
        <path
          d={`M388 ${last + 9} L412 ${last + 9}`}
          stroke={ink}
          strokeWidth="0.8"
          strokeLinecap="round"
          opacity="0.6"
        />
      ) : null}
      <text {...letters} x="400" y={last + 23} fontSize={S.dateSize ?? 9.5}>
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

const OM =
  'M 90.45,353.94 C 51.79,340.13 23.72,305.75 12.61,258.61 C 7.56,237.22 6.14,201.86 10.32,201.86 C 11.71,201.86 15.42,211.57 18.56,223.42 C 25.45,249.37 37.19,273.76 48.53,285.69 C 67.37,305.50 114.03,313.26 140.92,301.05 C 161.86,291.54 170.35,268.94 161.24,246.95 C 154.21,229.96 138.24,224.28 108.50,228.19 C 108.50,228.19 90.28,208.57 84.47,173.73 L 103.15,175.42 C 125.65,177.46 142.64,172.49 151.46,161.28 C 159.74,150.75 159.56,146.68 150.34,135.96 C 137.04,120.49 113.15,124.41 64.78,149.99 L 40.38,109.08 L 50.61,101.28 C 76.25,81.72 120.77,71.94 146.11,80.30 C 169.18,87.92 186.12,118.14 181.60,143.63 C 178.54,160.86 164.72,184.99 154.05,191.75 L 144.84,197.58 L 157.56,203.31 C 179.17,213.05 192.36,205.61 208.12,174.76 C 229.92,132.08 244.07,121.03 276.96,120.99 C 292.28,120.96 297.73,122.57 308.90,130.40 C 336.78,149.94 351.96,190.39 348.62,236.27 C 344.40,294.37 316.88,329.61 275.73,329.61 C 253.15,329.61 238.59,321.69 227.00,303.10 C 216.82,286.76 212.24,254.42 218.08,240.19 C 220.89,233.36 221.39,233.13 221.58,238.59 C 221.91,248.63 233.34,264.95 243.82,270.37 C 269.55,283.68 306.49,266.96 321.10,235.40 C 332.20,211.43 326.25,165.21 311.02,157.06 C 307.83,155.36 299.96,153.96 293.52,153.96 C 279.84,153.96 269.09,163.80 254.03,190.11 C 248.82,199.21 240.05,210.97 234.55,216.24 C 225.61,224.80 222.41,225.82 204.53,225.82 L 184.51,225.82 L 190.98,240.19 C 200.24,260.76 199.80,294.18 190.00,314.53 C 181.35,332.51 161.33,350.71 145.33,355.16 C 129.75,359.48 104.38,358.92 90.45,353.94 z M 165.83,75.92 C 156.97,60.81 151.52,32.60 157.46,32.60 C 164.43,47.73 178.73,61.22 194.03,70.64 C 221.52,83.94 249.39,78.57 279.84,54.10 C 286.54,48.72 292.48,44.91 293.03,45.64 C 300.46,57.18 313.33,66.61 317.58,80.02 C 317.58,85.67 293.22,101.96 274.01,109.15 C 226.38,122.87 193.96,117.44 165.83,75.92 z M 189.83,40.99 L 220.84,6.61 L 255.30,38.51 C 243.51,48.22 235.00,63.28 221.54,70.93 C 210.90,63.08 195.02,53.83 189.83,40.99 z';

const DHARMA_SPOKES = Array.from({ length: 8 }, (_, index) => (index * Math.PI) / 4);

export function Emblem({ kind }: { kind: Exclude<StoneCarving, 'none'> }) {
  if (kind === 'wreath') return <Wreath />;
  if (kind === 'cross')
    return (
      <path
        d="M-1.7 -12 L1.7 -12 L1.7 -5.4 L7 -5.4 L7 -2.2 L1.7 -2.2 L1.7 12 L-1.7 12 L-1.7 -2.2 L-7 -2.2 L-7 -5.4 L-1.7 -5.4Z"
        stroke="none"
      />
    );
  if (kind === 'star_of_david')
    return (
      <path
        d="M0 -11 L9.5 5.5 L-9.5 5.5Z M0 11 L9.5 -5.5 L-9.5 -5.5Z"
        fill="none"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    );
  if (kind === 'crescent')
    return (
      <>
        <path d="M2 -10 A10.4 10.4 0 1 0 2 10 A8.4 8.4 0 1 1 2 -10Z" stroke="none" />
        <path
          d="M8 -3.4 L8.9 -0.9 L11.5 -0.9 L9.4 0.7 L10.2 3.2 L8 1.7 L5.8 3.2 L6.6 0.7 L4.5 -0.9 L7.1 -0.9Z"
          stroke="none"
        />
      </>
    );
  if (kind === 'lotus')
    return (
      <>
        <path d="M0 6 C-3.6 1 -3.6 -5 0 -11 C3.6 -5 3.6 1 0 6Z" stroke="none" />
        <path d="M-1 6.4 C-6.6 4 -9 -1 -8.6 -6.4 C-4.4 -4.4 -2 0 -1 6.4Z" stroke="none" />
        <path d="M1 6.4 C6.6 4 9 -1 8.6 -6.4 C4.4 -4.4 2 0 1 6.4Z" stroke="none" />
        <path d="M-2 7 C-8 7 -12 4 -13 0.4 C-8.6 0.4 -5 2.6 -2 7Z" stroke="none" />
        <path d="M2 7 C8 7 12 4 13 0.4 C8.6 0.4 5 2.6 2 7Z" stroke="none" />
        <path d="M-9 9.6 L9 9.6" fill="none" strokeWidth="1.1" />
      </>
    );
  if (kind === 'dharma_wheel')
    return (
      <>
        <circle r="9.6" fill="none" strokeWidth="1.4" />
        <circle r="2.6" fill="none" strokeWidth="1.2" />
        {DHARMA_SPOKES.map((angle) => (
          <g key={angle}>
            <path
              d={`M${Math.cos(angle) * 2.6} ${Math.sin(angle) * 2.6} L${Math.cos(angle) * 9.6} ${Math.sin(angle) * 9.6}`}
              fill="none"
              strokeWidth="1"
            />
            <circle cx={Math.cos(angle) * 12} cy={Math.sin(angle) * 12} r="1.3" stroke="none" />
          </g>
        ))}
      </>
    );
  return <path d={OM} stroke="none" transform="scale(0.068) translate(-178 -184)" />;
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
