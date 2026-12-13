import { companionAnimal, type Companion as CompanionKind } from '@/core/memorial';
import { BranchPerch } from './Bird';
import { SleepingCat } from './Cat';
import { AnyDog } from './Dog';
import { HayNest, SleepingRabbit } from './Rabbit';
import { Sparrow } from './Sparrow';
import { COMPANION_SPOTS, type CompanionSpot } from './companion';
import { STONE_SHAPES } from './stoneShapes';
import { useCompanionStir, type CompanionStir } from './useCompanionStir';
import {
  COMPANION_COLORS as C,
  sceneLit,
  type CatCoat,
  type GardenPalette,
  type RabbitCoat,
  type Songbird,
} from './palette';

type CompanionProps = {
  kind: Exclude<CompanionKind, 'none'>;
  spot: CompanionSpot;
  petting: boolean;
  petCount?: number;
  stoneTop?: number;
  stir?: CompanionStir | null;
  p: GardenPalette;
  id: (key: string) => string;
};

function DogHabitat({
  companion,
  spot,
  p,
  id,
}: {
  companion: CompanionKind;
  spot: CompanionSpot;
  p: GardenPalette;
  id: (key: string) => string;
}) {
  const tone = (hex: string) => sceneLit(hex, p);
  if (spot === 'stone')
    return (
      <g transform="translate(-6 0) scale(0.9)">
        <AnyDog companion={companion} p={p} id={id} />
      </g>
    );
  return (
    <>
      <defs>
        <linearGradient id={id('dog-bed-rim')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone(C.bedShade)} />
          <stop offset="0.65" stopColor={tone(C.bed)} />
          <stop offset="1" stopColor={tone(C.bed)} />
        </linearGradient>
      </defs>
      <ellipse cx="-2" cy="1" rx="38" ry="4" fill={p.shadow} opacity="0.22" />
      <ellipse cx="0" cy="-12" rx="36" ry="12" fill={tone(C.bedShade)} />
      <ellipse cx="0" cy="-12" rx="27" ry="7.5" fill={tone(C.bedInner)} />
      <g transform="translate(-6 -8) scale(0.84)">
        <AnyDog companion={companion} p={p} id={id} />
      </g>
      <path
        d="M-36 -12 C-39 -1 -23 3 0 3 C23 3 39 -1 36 -12 C33 -6 19 -4 0 -4 C-19 -4 -33 -6 -36 -12Z"
        fill={`url(#${id('dog-bed-rim')})`}
      />
      <path
        d="M-32 -9 C-25 -5 -12 -3.5 0 -3.5 C12 -3.5 25 -5 32 -9"
        fill="none"
        stroke={tone(C.bedInner)}
        strokeOpacity="0.5"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </>
  );
}

function RabbitHabitat({
  coat,
  spot,
  p,
  id,
}: {
  coat: RabbitCoat;
  spot: CompanionSpot;
  p: GardenPalette;
  id: (key: string) => string;
}) {
  if (spot === 'stone')
    return (
      <g transform="translate(-4 0)">
        <SleepingRabbit coat={coat} p={p} id={id} />
      </g>
    );
  return (
    <HayNest p={p} id={id}>
      <g transform="translate(-4 -5) scale(0.88)">
        <SleepingRabbit coat={coat} p={p} id={id} />
      </g>
    </HayNest>
  );
}

export function Companion({
  kind,
  spot,
  petting,
  petCount = 0,
  stoneTop = STONE_SHAPES.arch.top,
  stir: forcedStir,
  p,
  id,
}: CompanionProps) {
  const stir = useCompanionStir(!petting, forcedStir);
  const tone = (hex: string) => sceneLit(hex, p);
  const animal = companionAnimal(kind);
  const catCoat = (animal === 'cat' ? kind.slice(4) : 'calico') as CatCoat;
  const { x, base: spotBase } = COMPANION_SPOTS[spot];
  const base = spot === 'stone' ? spotBase + stoneTop - STONE_SHAPES.arch.top : spotBase;
  return (
    <g
      aria-hidden="true"
      data-slot="companion"
      data-companion={kind}
      data-spot={spot}
      data-petting={petting || undefined}
      data-stir={(!petting && stir) || undefined}
    >
      <g key={petCount} transform={`translate(${x} ${base})`}>
        {animal === 'rabbit' ? (
          <RabbitHabitat coat={kind.slice(7) as RabbitCoat} spot={spot} p={p} id={id} />
        ) : animal === 'dog' ? (
          <DogHabitat companion={kind} spot={spot} p={p} id={id} />
        ) : animal === 'bird' ? (
          spot === 'stone' ? (
            <g transform="translate(-6 -2) scale(1.1)">
              <Sparrow species={kind.slice(5) as Songbird} tucked p={p} id={id} />
            </g>
          ) : (
            <BranchPerch p={p}>
              <Sparrow species={kind.slice(5) as Songbird} tucked={false} p={p} id={id} />
            </BranchPerch>
          )
        ) : spot === 'stone' ? (
          <SleepingCat coat={catCoat} p={p} id={id} />
        ) : (
          <>
            <ellipse cx="-4" cy="1" rx="36" ry="4" fill={p.shadow} opacity="0.22" />
            <ellipse cx="0" cy="-14" rx="30" ry="8" fill={tone(C.wickerShade)} />
            <g transform="translate(-2 -10) scale(0.92)">
              <SleepingCat coat={catCoat} p={p} id={id} />
            </g>
            <path d="M-30 -14 L-26 0 Q0 5 26 0 L30 -14 Q0 -8 -30 -14Z" fill={tone(C.wicker)} />
            {[-10, -6, -2].map((y) => (
              <path
                key={y}
                d={`M${-29 + (y + 14) * 0.3} ${y} Q0 ${y + 5} ${29 - (y + 14) * 0.3} ${y}`}
                fill="none"
                stroke={tone(C.wickerLine)}
                strokeWidth="0.8"
              />
            ))}
            <path
              d="M-30 -14 Q0 -8 30 -14"
              fill="none"
              stroke={tone(C.wickerShade)}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path d="M-30 -14 L-26 0 Q-14 3 -8 3 Q-22 0 -30 -14Z" fill={p.shadow} opacity="0.14" />
          </>
        )}
      </g>
    </g>
  );
}
