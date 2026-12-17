import { useId } from 'react';
import { useSearchParams } from 'react-router';
import { SleepingCorgi } from '@/features/garden/Corgi';
import { SleepingDog } from '@/features/garden/Dog';
import { DOG_BREEDS, ORCHARD, type DogBreed } from '@/features/garden/palette';

const BREEDS = Object.keys(DOG_BREEDS) as DogBreed[];

function Tile({ breed }: { breed: DogBreed | 'corgi' }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (key: string) => `${key}-${uid}`;
  const p = ORCHARD.day;
  return (
    <figure className="m-0 flex flex-col items-center" data-dog-tile={breed}>
      <svg viewBox="-44 -42 92 48" className="h-40 w-72">
        {breed === 'corgi' ? (
          <SleepingCorgi coat="red" p={p} id={id} />
        ) : (
          <SleepingDog breed={breed} p={p} id={id} />
        )}
      </svg>
      <figcaption className="text-sm">{breed}</figcaption>
    </figure>
  );
}

export function DogsPage() {
  const [params] = useSearchParams();
  const only = params.get('breed');
  const shown = only ? BREEDS.filter((breed) => breed === only) : BREEDS;
  return (
    <div className="bg-card grid grid-cols-3 gap-4 p-4">
      {only ? null : <Tile breed="corgi" />}
      {shown.map((breed) => (
        <Tile key={breed} breed={breed} />
      ))}
    </div>
  );
}
