import { useId } from 'react';
import { mixHex } from '@/core/timeOfDay';
import { Headstone } from '@/features/garden/Headstone';
import { ORCHARD } from '@/features/garden/palette';
import {
  STONE_CARVINGS,
  STONE_SHAPE_LIST,
  type StoneCarving,
  type StoneShape,
} from '@/features/garden/stoneShapes';

const LEVELS = [0, 0.35, 0.95] as const;

const SAMPLE_NAMES = [
  'Ana Ruiz',
  'Margaret Elizabeth Thompson-Whitaker',
  'Maria Guadalupe Fernández de la Cruz Villanueva',
  'Bartholomew Alexander Wolfgang Montgomery-Fitzgerald Underwood',
];

function Preview({
  name,
  dates,
  level,
  shape = 'arch',
  carving = 'wreath',
}: {
  name: string;
  dates: string;
  level: number;
  shape?: StoneShape;
  carving?: StoneCarving;
}) {
  const raw = useId().replace(/:/g, '');
  const id = (key: string) => `${raw}-${key}`;
  const p = ORCHARD.golden;
  return (
    <svg viewBox="290 150 220 280" className="w-full rounded-lg" role="img" aria-label={name}>
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.skyTop} />
          <stop offset="1" stopColor={p.skyBottom} />
        </linearGradient>
      </defs>
      <rect x="290" y="150" width="220" height="280" fill={`url(#${id('sky')})`} />
      <path
        d="M290 330 Q320 300 352 316 Q380 296 410 312 Q446 292 476 314 Q496 304 510 314 L510 380 L290 380Z"
        fill={mixHex(p.hedge, p.haze, 0.25)}
      />
      <rect x="290" y="378" width="220" height="52" fill={p.ground} />
      <ellipse cx="402" cy="417" rx="108" ry="7" fill={p.shadow} opacity="0.2" />
      <Headstone
        name={name}
        dates={dates}
        level={level}
        seed={name}
        wiping={false}
        catching={false}
        shape={shape}
        carving={carving}
        p={p}
        id={id}
      />
    </svg>
  );
}

export function StonesPage() {
  return (
    <div className="mx-auto flex w-[min(100%-2rem,64rem)] flex-col gap-10 py-10">
      <header className="flex flex-col gap-3">
        <p className="eyebrow">Developer preview</p>
        <h1>Headstone</h1>
        <p className="text-muted-foreground max-w-prose">
          The garden&apos;s carved arch headstone on its platform, with etched Cinzel lettering, at
          golden hour.
        </p>
      </header>
      <section className="flex flex-col gap-3" data-stone-preview="shapes">
        <h2 className="text-2xl">Shapes</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STONE_SHAPE_LIST.map((shape) => (
            <figure key={shape} className="m-0" data-stone-shape={shape}>
              <Preview name="Rosa Martínez" dates="1932 – 2024" level={0.15} shape={shape} />
              <figcaption className="text-sm">{shape}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-3" data-stone-preview="carvings">
        <h2 className="text-2xl">Carvings</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STONE_CARVINGS.map((carving) => (
            <figure key={carving} className="m-0" data-stone-carving={carving}>
              <Preview name="Rosa Martínez" dates="1932 – 2024" level={0} carving={carving} />
              <figcaption className="text-sm">{carving}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-3" data-stone-preview="moss">
        <h2 className="text-2xl">Moss: clean, a little, very</h2>
        <div className="grid grid-cols-3 gap-4">
          {LEVELS.map((level) => (
            <Preview key={level} name="Rosa Martínez" dates="1932 – 2024" level={level} />
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-3" data-stone-preview="names">
        <h2 className="text-2xl">Long names</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {SAMPLE_NAMES.map((name) => (
            <Preview key={name} name={name} dates="1941 – 2023" level={0.2} />
          ))}
        </div>
      </section>
    </div>
  );
}
