import '@fontsource/cinzel/500.css';
import { useEffect, useId, useState } from 'react';
import { layoutStoneName, type StoneNameLayout } from '@/core/stoneName';
import { mixHex } from '@/core/timeOfDay';
import { ORCHARD, type GardenPalette } from '@/features/garden/palette';

type Lettering = 'roman' | 'fraunces';

const LETTERING: Record<
  Lettering,
  { family: string; caps: boolean; tracking: number; label: string }
> = {
  roman: { family: 'Cinzel', caps: true, tracking: 0.06, label: 'Carved Roman capitals (Cinzel)' },
  fraunces: { family: 'Fraunces', caps: false, tracking: 0, label: 'Current serif (Fraunces)' },
};

const DEPTH = { x: 6, y: -5 };
const FACE = 'M332 392 L332 246 Q332 190 400 190 Q468 190 468 246 L468 392Z';
const SIDE = 'M468 246 L474 241 L474 387 L468 392Z';
const GROOVE = 'M343 389 L343 248 Q343 201 400 201 Q457 201 457 248 L457 389';
const CROWN = 'M332 300 L332 246 Q332 190 400 190 Q468 190 468 246 L468 286';
const FOOT = 'M331 391 L469 391';
const LEDGE = 'M302 399.5 L478 399.5 L497 385';
const SEED = 11;

const PLINTH = {
  top: 'M300 400 L480 400 L500 384 L320 384Z',
  front: 'M300 400 L480 400 L480 416 L300 416Z',
  side: 'M480 400 L500 384 L500 400 L480 416Z',
  lip: 'M300 400 L480 400 L480 402.5 L300 402.5Z',
  cast: 'M468 392 L474 387 L492 387 L484 392Z',
};

const NAME_BOX = { maxWidth: 96, maxSize: 17, minSize: 10, comfortableSize: 14, maxLines: 3 };

let canvas: HTMLCanvasElement | null = null;

function measurer(lettering: Lettering) {
  const { family, caps, tracking } = LETTERING[lettering];
  canvas ??= document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  return (text: string, size: number) => {
    const shown = caps ? text.toUpperCase() : text;
    ctx.font = `500 ${size}px ${family}`;
    return (
      ctx.measureText(shown).width + Math.max(0, Array.from(shown).length - 1) * tracking * size
    );
  };
}

function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    void Promise.all([
      document.fonts.load('500 16px Cinzel'),
      document.fonts.load('16px Fraunces'),
    ]).then(() => {
      if (live) setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);
  return ready;
}

function EtchedText({
  x,
  y,
  size,
  lettering,
  children,
  p,
}: {
  x: number;
  y: number;
  size: number;
  lettering: Lettering;
  children: string;
  p: GardenPalette;
}) {
  const { family, caps, tracking } = LETTERING[lettering];
  const common = {
    textAnchor: 'middle' as const,
    fontFamily: `${family}, Georgia, serif`,
    fontWeight: 500,
    fontSize: size,
    letterSpacing: tracking ? `${tracking}em` : undefined,
  };
  const text = caps ? children.toUpperCase() : children;
  return (
    <g>
      <text {...common} x={x + 0.45} y={y + 0.55} fill={mixHex(p.stone, p.sun, 0.55)} opacity="0.9">
        {text}
      </text>
      <text
        {...common}
        x={x - 0.25}
        y={y - 0.3}
        fill={mixHex(p.engraving, p.shadow, 0.35)}
        opacity="0.55"
      >
        {text}
      </text>
      <text {...common} x={x} y={y} fill={mixHex(p.engraving, p.stoneShade, 0.25)}>
        {text}
      </text>
    </g>
  );
}

function Inscription({
  name,
  dates,
  lettering,
  ready,
  p,
}: {
  name: string;
  dates: string;
  lettering: Lettering;
  ready: boolean;
  p: GardenPalette;
}) {
  if (!ready) return null;
  const layout: StoneNameLayout = layoutStoneName(name, measurer(lettering), NAME_BOX);
  const lineHeight = layout.size * 1.22;
  const first = 290 - ((layout.lines.length - 1) * lineHeight) / 2;
  const last = first + (layout.lines.length - 1) * lineHeight;
  return (
    <g>
      {layout.lines.map((line, index) => (
        <EtchedText
          key={index}
          x={400}
          y={first + index * lineHeight}
          size={layout.size}
          lettering={lettering}
          p={p}
        >
          {line}
        </EtchedText>
      ))}
      <path
        d={`M388 ${last + 9} L412 ${last + 9}`}
        stroke={mixHex(p.engraving, p.stoneShade, 0.3)}
        strokeWidth="0.8"
        strokeLinecap="round"
        opacity="0.6"
      />
      <EtchedText
        x={400}
        y={last + 23}
        size={lettering === 'roman' ? 9.5 : 11}
        lettering={lettering}
        p={p}
      >
        {dates}
      </EtchedText>
    </g>
  );
}

function Sprig({ p }: { p: GardenPalette }) {
  const shapes = (
    <>
      <path d="M400 236 Q384 226 378 214" strokeWidth="1.4" fill="none" />
      <path d="M400 236 Q416 226 422 214" strokeWidth="1.4" fill="none" />
      {[0, 1, 2].map((i) => (
        <g key={i} stroke="none">
          <path d={`M${388 - i * 4} ${230 - i * 6} q-6 -1 -8 -6 q6 0 8 6Z`} />
          <path d={`M${412 + i * 4} ${230 - i * 6} q6 -1 8 -6 q-6 0 -8 6Z`} />
        </g>
      ))}
      <circle cx="400" cy="238" r="2.2" stroke="none" />
    </>
  );
  return (
    <g strokeLinecap="round">
      <g
        transform="translate(0.45 0.55)"
        fill={mixHex(p.stone, p.sun, 0.55)}
        stroke={mixHex(p.stone, p.sun, 0.55)}
        opacity="0.9"
      >
        {shapes}
      </g>
      <g
        fill={mixHex(p.engraving, p.stoneShade, 0.25)}
        stroke={mixHex(p.engraving, p.stoneShade, 0.25)}
        opacity="0.75"
      >
        {shapes}
      </g>
    </g>
  );
}

function Stone({
  level,
  name = 'Rosa Martínez',
  dates = '1932 – 2024',
  lettering,
  ready,
}: {
  level: number;
  name?: string;
  dates?: string;
  lettering: Lettering;
  ready: boolean;
}) {
  const raw = useId().replace(/:/g, '');
  const id = (key: string) => `${raw}-${key}`;
  const url = (key: string) => `url(#${id(key)})`;
  const p = ORCHARD.golden;

  return (
    <svg
      viewBox="290 150 220 280"
      className="w-full rounded-lg"
      role="img"
      aria-label={`${name}, ${level > 0.5 ? 'very mossy' : 'a little mossy'}`}
    >
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.skyTop} />
          <stop offset="1" stopColor={p.skyBottom} />
        </linearGradient>
        <linearGradient id={id('face')} x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0" stopColor={mixHex(p.stone, p.stoneShade, 0.55)} />
          <stop offset="0.35" stopColor={mixHex(p.stone, p.sun, 0.12)} />
          <stop offset="0.75" stopColor={p.stone} />
          <stop offset="1" stopColor={mixHex(p.stone, p.stoneShade, 0.6)} />
        </linearGradient>
        <linearGradient id={id('depth')} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0.2" stopColor={mixHex(p.stone, p.stoneShade, 0.35)} />
          <stop offset="0.8" stopColor={mixHex(p.stoneShade, p.shadow, 0.12)} />
        </linearGradient>
        <linearGradient id={id('top')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sun} stopOpacity="0.28" />
          <stop offset="0.3" stopColor={p.sun} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('plinth-top')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={mixHex(p.stone, p.sun, 0.22)} />
          <stop offset="1" stopColor={mixHex(p.stone, p.stoneShade, 0.15)} />
        </linearGradient>
        <clipPath id={id('face-clip')}>
          <path d={FACE} />
        </clipPath>
        <clipPath id={id('plinth-clip')}>
          <path d={`${PLINTH.top} ${PLINTH.front} ${PLINTH.side}`} />
        </clipPath>
        <filter id={id('grain')} x="0" y="0" width="100%" height="100%">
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
      </defs>

      <rect x="290" y="150" width="220" height="280" fill={url('sky')} />
      <path
        d="M290 330 Q320 300 352 316 Q380 296 410 312 Q446 292 476 314 Q496 304 510 314 L510 380 L290 380Z"
        fill={mixHex(p.hedge, p.haze, 0.25)}
      />
      <rect x="290" y="378" width="220" height="52" fill={p.ground} />
      <ellipse cx="404" cy="417" rx="108" ry="7" fill={p.shadow} opacity="0.2" />

      <path d={PLINTH.top} fill={url('plinth-top')} />
      <path d={PLINTH.front} fill={mixHex(p.stone, p.stoneShade, 0.45)} />
      <path d={PLINTH.side} fill={mixHex(p.stoneShade, p.shadow, 0.15)} />
      <path d={PLINTH.lip} fill={mixHex(p.stone, p.sun, 0.35)} opacity="0.8" />
      <g clipPath={url('plinth-clip')}>
        <rect
          x="296"
          y="380"
          width="208"
          height="40"
          fill={p.stone}
          filter={url('grain')}
          opacity="0.7"
        />
      </g>
      <path d={PLINTH.cast} fill={p.shadow} opacity="0.16" />

      <g filter={url('fur')}>
        <MossGrowth
          d={LEDGE}
          level={Math.max(0, level * 1.1 - 0.15)}
          seed={SEED + 9}
          size={5}
          p={p}
        />
      </g>

      <path d={FACE} transform={`translate(${DEPTH.x} ${DEPTH.y})`} fill={url('depth')} />
      <path d={SIDE} fill={url('depth')} />
      <g filter={url('fur')} transform={`translate(${DEPTH.x} ${DEPTH.y})`}>
        <MossGrowth d={CROWN} level={Math.min(1, level * 1.05)} seed={SEED + 3} size={6} p={p} />
      </g>
      <path d={FACE} fill={url('face')} />
      <g clipPath={url('face-clip')}>
        <rect x="300" y="160" width="200" height="260" fill={p.stone} filter={url('grain')} />
        <rect x="300" y="160" width="200" height="260" fill={url('top')} />
      </g>
      <path
        d={`M332 392 L468 392 L${468 + DEPTH.x} ${392 + DEPTH.y}`}
        fill="none"
        stroke={mixHex(p.stoneShade, p.shadow, 0.35)}
        strokeWidth="1.2"
        opacity="0.45"
      />
      <path
        d={GROOVE}
        fill="none"
        stroke={mixHex(p.stoneShade, p.shadow, 0.25)}
        strokeWidth="2"
        opacity="0.55"
        transform="translate(0.8 0.8)"
      />
      <path
        d={GROOVE}
        fill="none"
        stroke={mixHex(p.stone, p.sun, 0.5)}
        strokeWidth="1.2"
        opacity="0.7"
      />
      <Sprig p={p} />
      <Inscription name={name} dates={dates} lettering={lettering} ready={ready} p={p} />

      <g clipPath={url('face-clip')} opacity={0.25 + level * 0.35}>
        <MossSpecks level={level} p={p} />
      </g>
      <g filter={url('fur')}>
        <MossGrowth d={CROWN} level={Math.min(1, level * 1.15)} seed={SEED} size={7} p={p} />
        <MossGrowth d={FOOT} level={Math.min(1, level * 1.3)} seed={SEED + 5} size={7} rise p={p} />
        <MossGrowth
          d={GROOVE}
          level={Math.max(0, level - 0.4) * 1.3}
          seed={SEED + 13}
          size={2.6}
          fromEnds
          p={p}
        />
      </g>
    </svg>
  );
}

const SAMPLE_NAMES = [
  'Margaret Elizabeth Thompson-Whitaker',
  'Maria Guadalupe Fernández de la Cruz Villanueva',
  'Bartholomew Alexander Wolfgang Montgomery-Fitzgerald Underwood',
];

type Pt = { x: number; y: number };

function flatten(d: string): Pt[][] {
  const tokens = d.match(/[MLQZ]|-?\d*\.?\d+/g) ?? [];
  const runs: Pt[][] = [];
  let run: Pt[] = [];
  let cur: Pt = { x: 0, y: 0 };
  let start: Pt = cur;
  let cmd = 'M';
  let i = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[MLQZ]/.test(tokens[i]!)) cmd = tokens[i++]!;
    if (cmd === 'M') {
      if (run.length > 1) runs.push(run);
      cur = { x: num(), y: num() };
      start = cur;
      run = [cur];
      cmd = 'L';
    } else if (cmd === 'L') {
      cur = { x: num(), y: num() };
      run.push(cur);
    } else if (cmd === 'Q') {
      const c = { x: num(), y: num() };
      const e = { x: num(), y: num() };
      for (let k = 1; k <= 12; k++) {
        const t = k / 12;
        const a = (1 - t) * (1 - t);
        const b = 2 * (1 - t) * t;
        run.push({ x: a * cur.x + b * c.x + t * t * e.x, y: a * cur.y + b * c.y + t * t * e.y });
      }
      cur = e;
    } else {
      run.push(start);
      cur = start;
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

function resample(points: Pt[], step: number) {
  const out: { x: number; y: number; nx: number; ny: number; t: number }[] = [];
  const lengths = [0];
  for (let k = 1; k < points.length; k++) {
    lengths.push(
      lengths[k - 1]! +
        Math.hypot(points[k]!.x - points[k - 1]!.x, points[k]!.y - points[k - 1]!.y),
    );
  }
  const total = lengths[lengths.length - 1]!;
  let seg = 1;
  for (let s = 0; s <= total; s += step) {
    while (seg < points.length - 1 && lengths[seg]! < s) seg++;
    const a = points[seg - 1]!;
    const b = points[seg]!;
    const len = lengths[seg]! - lengths[seg - 1]! || 1;
    const f = (s - lengths[seg - 1]!) / len;
    const dx = (b.x - a.x) / len;
    const dy = (b.y - a.y) / len;
    out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, nx: dy, ny: -dx, t: s / total });
  }
  return out;
}

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function wave(t: number, seed: number) {
  return (
    0.5 +
    0.28 * Math.sin(t * 9.1 + seed) +
    0.16 * Math.sin(t * 23.7 + seed * 2.3) +
    0.08 * Math.sin(t * 51.3 + seed * 0.7)
  );
}

function MossGrowth({
  d,
  level,
  seed,
  size,
  rise = false,
  fromEnds = false,
  p,
}: {
  d: string;
  level: number;
  seed: number;
  size: number;
  rise?: boolean;
  fromEnds?: boolean;
  p: GardenPalette;
}) {
  if (level <= 0) return null;
  const clumps: { x: number; y: number; r: number; k: number }[] = [];
  flatten(d).forEach((run, runIndex) => {
    resample(run, Math.max(1.2, size * 0.32)).forEach((pt, j) => {
      const edge = fromEnds ? Math.max(1 - pt.t, pt.t) ** 3 : 1;
      const amount = wave(pt.t * (1 + runIndex * 0.37), seed + runIndex) * edge;
      const grow = amount - (1 - level) * 0.95;
      if (grow <= 0) return;
      const k = seed * 1000 + runIndex * 100 + j;
      const r = size * Math.min(1, grow * 1.6) * (0.65 + hash(k) * 0.55);
      if (r < 0.6) return;
      const out = rise ? -r * 0.35 : r * (0.15 + hash(k + 1) * 0.25);
      clumps.push({
        x: pt.x + pt.nx * out + (hash(k + 2) - 0.5) * r * 0.5,
        y: pt.y + pt.ny * out + (hash(k + 3) - 0.5) * r * 0.3 - (rise ? r * 0.25 : 0),
        r,
        k,
      });
    });
  });
  const shade = mixHex(p.mossShade, p.shadow, 0.15);
  const mid = mixHex(p.moss, p.mossShade, 0.2);
  const light = mixHex(p.mossLight, p.lichen, 0.2);
  return (
    <g>
      {clumps.map((c) => (
        <circle key={`s${c.k}`} cx={c.x + 0.4} cy={c.y + c.r * 0.28} r={c.r} fill={shade} />
      ))}
      {clumps.map((c) => (
        <circle key={`m${c.k}`} cx={c.x} cy={c.y} r={c.r * 0.9} fill={mid} />
      ))}
      {clumps.map((c) => (
        <circle
          key={`t${c.k}`}
          cx={c.x - c.r * 0.22}
          cy={c.y - c.r * 0.3}
          r={c.r * 0.58}
          fill={mixHex(p.moss, p.mossLight, 0.45)}
        />
      ))}
      {clumps
        .filter((c) => hash(c.k + 7) > 0.55)
        .map((c) => (
          <circle
            key={`h${c.k}`}
            cx={c.x - c.r * 0.35}
            cy={c.y - c.r * 0.5}
            r={c.r * 0.28}
            fill={light}
          />
        ))}
    </g>
  );
}

function MossSpecks({ level, p }: { level: number; p: GardenPalette }) {
  const specks: { x: number; y: number; r: number; k: number }[] = [];
  [CROWN, FOOT].forEach((d, di) => {
    flatten(d).forEach((run) => {
      resample(run, 2.2).forEach((pt, j) => {
        const k = SEED * 7 + di * 500 + j;
        if (hash(k) > level * 0.9) return;
        const depth = 3 + hash(k + 1) * (6 + level * 14);
        const inward = di === 1 ? -1 : -1;
        specks.push({
          x: pt.x + pt.nx * depth * inward + (hash(k + 2) - 0.5) * 3,
          y: pt.y + pt.ny * depth * inward,
          r: 0.35 + hash(k + 3) * 0.8 * (1 - depth / 24),
          k,
        });
      });
    });
  });
  return (
    <g>
      {specks.map((s) => (
        <circle
          key={s.k}
          cx={s.x}
          cy={s.y}
          r={Math.max(0.3, s.r)}
          fill={hash(s.k + 4) > 0.7 ? p.lichen : p.moss}
        />
      ))}
    </g>
  );
}

export function StonesPage() {
  const ready = useFontsReady();
  return (
    <div className="mx-auto flex w-[min(100%-2rem,64rem)] flex-col gap-10 py-10">
      <header className="flex flex-col gap-3">
        <p className="eyebrow">Developer preview</p>
        <h1>Gravestone A, refined</h1>
        <p className="text-muted-foreground max-w-prose">
          The carved arch on one deep platform, set back from its front edge, with the stone's
          thickness receding at the same angle as the platform. Shown a little mossy and very mossy,
          at golden hour.
        </p>
      </header>
      {(['roman', 'fraunces'] as const).map((lettering) => (
        <section key={lettering} className="flex flex-col gap-3" data-stone-option={lettering}>
          <h2 className="text-2xl">{LETTERING[lettering].label}</h2>
          <div className="grid grid-cols-2 gap-4">
            <Stone level={0.35} lettering={lettering} ready={ready} />
            <Stone level={0.95} lettering={lettering} ready={ready} />
          </div>
          <div className="grid grid-cols-3 gap-4">
            {SAMPLE_NAMES.map((name) => (
              <Stone
                key={name}
                level={0.2}
                name={name}
                dates="1941 – 2023"
                lettering={lettering}
                ready={ready}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
