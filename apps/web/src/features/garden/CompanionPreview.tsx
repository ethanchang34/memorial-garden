import { useId } from 'react';
import { companionAnimal, type Companion } from '@/core/memorial';
import { SleepingCat } from './Cat';
import { SleepingCorgi } from './Corgi';
import { ORCHARD, type CatCoat, type RabbitCoat, type Songbird } from './palette';
import { SleepingRabbit } from './Rabbit';
import { Sparrow } from './Sparrow';

const VIEW = {
  cat: '-28 -38 66 42',
  bird: '-22 -28 48 32',
  corgi: '-35 -40 78 44',
  rabbit: '-28 -34 64 38',
};

export function CompanionPreview({ companion }: { companion: Exclude<Companion, 'none'> }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (key: string) => `${key}-preview-${uid}`;
  const p = ORCHARD.day;
  const animal = companionAnimal(companion);
  if (animal === 'none') return null;
  return (
    <svg
      viewBox={VIEW[animal]}
      aria-hidden="true"
      className="h-12 w-20 shrink-0"
      data-companion-preview={companion}
    >
      {animal === 'cat' ? (
        <SleepingCat coat={companion.slice(4) as CatCoat} p={p} id={id} />
      ) : animal === 'corgi' ? (
        <SleepingCorgi
          coat={companion === 'dog_corgi_tricolor' ? 'tricolor' : 'red'}
          p={p}
          id={id}
        />
      ) : animal === 'rabbit' ? (
        <SleepingRabbit coat={companion.slice(7) as RabbitCoat} p={p} id={id} />
      ) : (
        <Sparrow species={companion.slice(5) as Songbird} tucked={false} p={p} id={id} />
      )}
    </svg>
  );
}
