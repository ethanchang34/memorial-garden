import { useState } from 'react';
import { GardenScene } from '@/features/garden/GardenScene';
import type { VaseLook } from '@/features/garden/FlowerVases';
import type { Carving } from '@/features/garden/Headstone';

const GOLDEN_HOUR = new Date(2026, 9, 1, 17, 30);
const BOUQUET = ['rose', 'daisy', 'tulip', 'poppy', 'rose'] as const;

const VASES: { look: VaseLook; label: string }[] = [
  { look: 'current', label: 'Now' },
  { look: 'sunlit', label: 'A. Sunlit clay' },
  { look: 'glazed', label: 'B. Glazed' },
  { look: 'banded', label: 'C. Banded clay' },
];

const CARVINGS: { carving: Carving; label: string }[] = [
  { carving: 'sprig', label: 'Now: leaf sprig' },
  { carving: 'rose', label: 'A. Rose' },
  { carving: 'wreath', label: 'B. Wreath' },
  { carving: 'dove', label: 'C. Dove' },
];

export function OptionsPage() {
  const [now] = useState(() => GOLDEN_HOUR);
  return (
    <div className="mx-auto flex w-[min(100%-2rem,72rem)] flex-col gap-10 py-10">
      <header className="flex flex-col gap-3">
        <p className="eyebrow">Developer preview</p>
        <h1>Vase and carving options</h1>
      </header>
      <section className="flex flex-col gap-3" data-options="vase">
        <h2 className="text-2xl">Vase</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {VASES.map(({ look, label }) => (
            <figure key={look} className="flex flex-col gap-2" data-option={look}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
                <GardenScene
                  name="Rosa Martínez"
                  dates="1932 – 2024"
                  label={label}
                  now={now}
                  candlesLit={3}
                  flowers={BOUQUET}
                  vaseLook={look}
                />
              </div>
              <figcaption className="text-lg font-bold">{label}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-3" data-options="carving">
        <h2 className="text-2xl">Carving at the top of the stone</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {CARVINGS.map(({ carving, label }) => (
            <figure key={carving} className="flex flex-col gap-2" data-option={carving}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
                <GardenScene
                  name="Rosa Martínez"
                  dates="1932 – 2024"
                  label={label}
                  now={now}
                  candlesLit={3}
                  flowers={BOUQUET}
                  carving={carving}
                />
              </div>
              <figcaption className="text-lg font-bold">{label}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
