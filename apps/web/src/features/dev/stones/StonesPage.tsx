import { useId, type ReactNode } from 'react';
import { mixHex } from '@/core/timeOfDay';
import { ORCHARD, type GardenPalette } from '@/features/garden/palette';

type StoneDesign = {
  key: string;
  title: string;
  note: string;
  face: string;
  back: string;
  groove?: string;
  textTop: number;
  base: (p: GardenPalette) => ReactNode;
  ornament: (p: GardenPalette) => ReactNode;
  crown: string;
  foot: string;
  ledge?: string;
  seed: number;
};

const ARCH_FACE = 'M338 392 L338 246 Q338 192 400 192 Q462 192 462 246 L462 392Z';
const ARCH_BACK = 'M344 388 L344 242 Q344 186 406 186 Q470 186 470 242 L470 388Z';
const ARCH_GROOVE = 'M349 386 L349 248 Q349 203 400 203 Q451 203 451 248 L451 386';
const ARCH_CROWN = 'M338 300 L338 246 Q338 192 400 192 Q462 192 462 246 L462 286';

const PEAK_FACE =
  'M340 392 L340 254 Q340 222 362 204 Q386 186 400 168 Q414 186 438 204 Q460 222 460 254 L460 392Z';
const PEAK_BACK =
  'M345 389 L345 252 Q345 220 367 202 Q391 184 404 167 Q418 184 442 202 Q466 220 466 252 L466 389Z';
const PEAK_CROWN =
  'M340 310 L340 254 Q340 222 362 204 Q386 186 400 168 Q414 186 438 204 Q460 222 460 254 L460 296';
const PEAK_GROOVE =
  'M351 386 L351 257 Q351 230 369 214 Q389 199 400 184 Q411 199 431 214 Q449 230 449 257 L449 386';

const SLAB_FACE =
  'M342 398 L340 260 Q339 226 352 210 Q372 190 402 191 Q433 192 450 212 Q462 228 461 258 L458 399Z';
const SLAB_BACK =
  'M349 394 L348 255 Q347 221 360 205 Q381 185 410 186 Q441 187 458 207 Q470 224 469 254 L466 395Z';
const SLAB_CROWN =
  'M341 320 L340 260 Q339 226 352 210 Q372 190 402 191 Q433 192 450 212 Q462 228 461 258 L460 300';
const SLAB_GROOVE =
  'M352 390 L351 263 Q351 236 361 223 Q378 205 402 205 Q427 206 440 222 Q449 236 449 260 L447 391';

const DESIGNS: StoneDesign[] = [
  {
    key: 'carved',
    title: 'A · Carved arch',
    note: 'A classic rounded headstone with real thickness, a carved border and a sprig at the top, on a two-step plinth. Moss collects on the top edge, in the border groove and along the plinth.',
    face: ARCH_FACE,
    back: ARCH_BACK,
    groove: ARCH_GROOVE,
    textTop: 262,
    base: (p) => (
      <>
        <path d="M324 392 L476 392 L482 386 L330 386Z" fill={mixHex(p.stone, p.sun, 0.25)} />
        <rect x="324" y="392" width="152" height="14" fill={mixHex(p.stone, p.stoneShade, 0.45)} />
        <path d="M476 392 L482 386 L482 400 L476 406Z" fill={p.stoneShade} />
        <path d="M314 406 L486 406 L492 401 L320 401Z" fill={mixHex(p.stone, p.sun, 0.15)} />
        <rect x="314" y="406" width="172" height="12" fill={p.stoneShade} />
        <path
          d="M486 406 L492 401 L492 413 L486 418Z"
          fill={mixHex(p.stoneShade, p.shadow, 0.25)}
        />
      </>
    ),
    ornament: (p) => (
      <g fill="none" stroke={p.engraving} strokeLinecap="round" opacity="0.55">
        <path d="M400 236 Q384 226 378 214" strokeWidth="1.4" />
        <path d="M400 236 Q416 226 422 214" strokeWidth="1.4" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <path
              d={`M${388 - i * 4} ${230 - i * 6} q-6 -1 -8 -6 q6 0 8 6Z`}
              fill={p.engraving}
              stroke="none"
            />
            <path
              d={`M${412 + i * 4} ${230 - i * 6} q6 -1 8 -6 q-6 0 -8 6Z`}
              fill={p.engraving}
              stroke="none"
            />
          </g>
        ))}
        <circle cx="400" cy="238" r="2.2" fill={p.engraving} stroke="none" />
      </g>
    ),
    crown: ARCH_CROWN,
    foot: 'M336 391 L464 391',
    ledge: 'M326 389 L478 389 M318 404 L488 404',
    seed: 11,
  },
  {
    key: 'gothic',
    title: 'B · Pointed gothic',
    note: 'A taller stone with a gently pointed top, a carved rosette and a chamfered border, on one heavy sloped base. Reads older and more ornate; moss gathers in the peak and the rosette.',
    face: PEAK_FACE,
    back: PEAK_BACK,
    groove: PEAK_GROOVE,
    textTop: 268,
    base: (p) => (
      <>
        <path d="M330 392 L470 392 L486 410 L314 410Z" fill={mixHex(p.stone, p.stoneShade, 0.3)} />
        <path d="M330 392 L470 392 L476 386 L336 386Z" fill={mixHex(p.stone, p.sun, 0.25)} />
        <path d="M470 392 L476 386 L492 404 L486 410Z" fill={p.stoneShade} />
        <rect x="314" y="410" width="172" height="8" fill={p.stoneShade} />
        <path
          d="M486 410 L492 404 L492 412 L486 418Z"
          fill={mixHex(p.stoneShade, p.shadow, 0.25)}
        />
      </>
    ),
    ornament: (p) => (
      <g fill="none" stroke={p.engraving} opacity="0.55">
        <circle cx="400" cy="222" r="12" strokeWidth="1.3" />
        {[0, 90, 180, 270].map((angle) => (
          <ellipse
            key={angle}
            cx="400"
            cy="215"
            rx="3.6"
            ry="6"
            transform={`rotate(${angle} 400 222)`}
            fill={p.engraving}
            stroke="none"
            opacity="0.7"
          />
        ))}
        <circle cx="400" cy="222" r="2" fill={p.engraving} stroke="none" />
      </g>
    ),
    crown: PEAK_CROWN,
    foot: 'M338 391 L462 391',
    ledge: 'M334 389 L472 389',
    seed: 23,
  },
  {
    key: 'cottage',
    title: 'C · Old cottage slab',
    note: 'A thick hand-hewn slab, slightly leaning, with uneven edges and a simple carved cross, set straight into the grass. The most rustic and cozy; moss grows heavily over the top and up from the ground.',
    face: SLAB_FACE,
    back: SLAB_BACK,
    groove: SLAB_GROOVE,
    textTop: 270,
    base: (p) => (
      <g
        fill="none"
        stroke={mixHex(p.hedge, p.ground, 0.35)}
        strokeWidth="1.4"
        strokeLinecap="round"
      >
        {Array.from({ length: 22 }, (_, i) => {
          const x = 330 + i * 6.6;
          const lean = ((i * 7) % 5) - 2;
          return <path key={i} d={`M${x} 404 q${lean} -5 ${lean * 2} -${7 + ((i * 3) % 5)}`} />;
        })}
      </g>
    ),
    ornament: (p) => (
      <path
        d="M380 238 L420 238 M400 230 L400 246"
        stroke={p.engraving}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.5"
      />
    ),
    crown: SLAB_CROWN,
    foot: 'M340 399 L460 398',
    seed: 37,
  },
];

function Stone({ design, level }: { design: StoneDesign; level: number }) {
  const raw = useId().replace(/:/g, '');
  const id = (key: string) => `${raw}-${key}`;
  const url = (key: string) => `url(#${id(key)})`;
  const p = ORCHARD.golden;
  const leaning = design.key === 'cottage' ? 'rotate(-2 400 400)' : undefined;

  return (
    <svg
      viewBox="290 150 220 280"
      className="w-full rounded-lg"
      role="img"
      aria-label={`${design.title}, ${level > 0.5 ? 'very mossy' : 'a little mossy'}`}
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
        <linearGradient id={id('top')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sun} stopOpacity="0.28" />
          <stop offset="0.3" stopColor={p.sun} stopOpacity="0" />
        </linearGradient>
        <clipPath id={id('face-clip')}>
          <path d={design.face} />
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
      <ellipse cx="404" cy="414" rx="96" ry="9" fill={p.shadow} opacity="0.18" />

      <g transform={leaning}>
        {design.base(p)}
        <path d={design.back} fill={mixHex(p.stoneShade, p.shadow, 0.18)} />
        <g filter={url('fur')} transform="translate(6 -5)">
          <MossGrowth
            d={design.crown}
            level={Math.min(1, level * 1.05)}
            seed={design.seed + 3}
            size={6}
            p={p}
          />
        </g>
        <path d={design.face} fill={url('face')} />
        <g clipPath={url('face-clip')}>
          <rect x="300" y="160" width="200" height="260" fill={p.stone} filter={url('grain')} />
          <rect x="300" y="160" width="200" height="260" fill={url('top')} />
        </g>
        {design.groove ? (
          <>
            <path
              d={design.groove}
              fill="none"
              stroke={mixHex(p.stoneShade, p.shadow, 0.25)}
              strokeWidth="2"
              opacity="0.55"
              transform="translate(0.8 0.8)"
            />
            <path
              d={design.groove}
              fill="none"
              stroke={mixHex(p.stone, p.sun, 0.5)}
              strokeWidth="1.2"
              opacity="0.7"
            />
          </>
        ) : null}
        {design.ornament(p)}
        <text
          x="400"
          y={design.textTop + 16}
          textAnchor="middle"
          fontFamily="Fraunces, Georgia, serif"
          fontSize="15"
          fill={p.engraving}
        >
          Rosa Martínez
        </text>
        <text
          x="400"
          y={design.textTop + 40}
          textAnchor="middle"
          fontFamily="Fraunces, Georgia, serif"
          fontSize="12"
          fill={p.engraving}
        >
          1932 – 2024
        </text>

        <g clipPath={url('face-clip')} opacity={0.25 + level * 0.35}>
          <MossSpecks design={design} level={level} p={p} />
        </g>
        <g filter={url('fur')}>
          <MossGrowth
            d={design.crown}
            level={Math.min(1, level * 1.15)}
            seed={design.seed}
            size={7}
            p={p}
          />
          <MossGrowth
            d={design.foot}
            level={Math.min(1, level * 1.3)}
            seed={design.seed + 5}
            size={7}
            rise
            p={p}
          />
          {design.ledge ? (
            <MossGrowth
              d={design.ledge}
              level={Math.max(0, level * 1.1 - 0.15)}
              seed={design.seed + 9}
              size={5}
              p={p}
            />
          ) : null}
          {design.groove ? (
            <MossGrowth
              d={design.groove}
              level={Math.max(0, level - 0.4) * 1.3}
              seed={design.seed + 13}
              size={2.6}
              fromEnds
              p={p}
            />
          ) : null}
        </g>
      </g>
    </svg>
  );
}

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

function MossSpecks({
  design,
  level,
  p,
}: {
  design: StoneDesign;
  level: number;
  p: GardenPalette;
}) {
  const specks: { x: number; y: number; r: number; k: number }[] = [];
  [design.crown, design.foot].forEach((d, di) => {
    flatten(d).forEach((run) => {
      resample(run, 2.2).forEach((pt, j) => {
        const k = design.seed * 7 + di * 500 + j;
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
  return (
    <div className="mx-auto flex w-[min(100%-2rem,64rem)] flex-col gap-10 py-10">
      <header className="flex flex-col gap-3">
        <p className="eyebrow">Developer preview</p>
        <h1>Gravestone options</h1>
        <p className="text-muted-foreground max-w-prose">
          Three directions for a more detailed stone with fuzzy moss that grows from its edges and
          carving. Each is shown a little mossy and very mossy, at golden hour.
        </p>
      </header>
      {DESIGNS.map((design) => (
        <section key={design.key} className="flex flex-col gap-3" data-stone-option={design.key}>
          <h2 className="text-2xl">{design.title}</h2>
          <p className="text-muted-foreground max-w-prose">{design.note}</p>
          <div className="grid grid-cols-2 gap-4">
            <Stone design={design} level={0.35} />
            <Stone design={design} level={0.95} />
          </div>
        </section>
      ))}
    </div>
  );
}
