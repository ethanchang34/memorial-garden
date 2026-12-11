import type { Companion as CompanionKind } from '@/core/memorial';
import { BranchPerch } from './Bird';
import { SleepingCorgi } from './Corgi';
import { Sparrow } from './Sparrow';
import { COMPANION_SPOTS, type CompanionSpot } from './companion';
import { COMPANION_COLORS as C, sceneLit, type GardenPalette } from './palette';

type CompanionProps = {
  kind: Exclude<CompanionKind, 'none'>;
  spot: CompanionSpot;
  petting: boolean;
  p: GardenPalette;
  id: (key: string) => string;
};

function SleepingCat({ p, id }: { p: GardenPalette; id: (key: string) => string }) {
  const tone = (hex: string) => sceneLit(hex, p);
  const body =
    'M-24 -10 C-27 -24 -10 -31 6 -29 C19 -28 26 -20 24 -11 C22 -4 10 -2 -2 -2 C-14 -2 -22 -4 -24 -10Z';
  const head =
    'M8 -14 C8 -24 15 -28 22 -27 C30 -26 34 -20 32 -13 C30 -7 24 -5 18 -6 C12 -7 8 -9 8 -14Z';
  const tail = 'M-22 -8 C-24 -1 -12 3 2 1 C10 0 14 -2 16 -5';
  return (
    <g data-cat="" className="garden-cat-body">
      <defs>
        <linearGradient id={id('cat-light')} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={p.shadow} stopOpacity="0.28" />
          <stop offset="0.6" stopColor={p.shadow} stopOpacity="0.04" />
          <stop offset="1" stopColor={p.sun} stopOpacity="0.16" />
        </linearGradient>
        <clipPath id={id('cat-body')}>
          <path d={body} />
        </clipPath>
        <clipPath id={id('cat-head')}>
          <path d={head} />
        </clipPath>
      </defs>
      <path d={body} fill={tone(C.coatLight)} />
      <g clipPath={`url(#${id('cat-body')})`}>
        <path d="M-30 -34 C-18 -30 -14 -18 -20 -6 L-34 -6Z" fill={tone(C.patchOrange)} />
        <path d="M-4 -34 C2 -26 12 -26 16 -34Z" fill={tone(C.patchBlack)} />
        <path d="M2 -16 C8 -22 18 -20 26 -16 L26 0 L4 0Z" fill={tone(C.patchOrange)} />
        <path d={body} fill={`url(#${id('cat-light')})`} />
      </g>
      <g className="garden-cat-tail">
        <path
          d={tail}
          fill="none"
          stroke={tone(C.coatShade)}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M6 0 C10 -1 13 -2 16 -5"
          fill="none"
          stroke={tone(C.patchBlack)}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      <g className="garden-cat-ear" data-ear="left">
        <path d="M10.5 -23 Q11 -31 13 -34 Q16 -31 19 -27Z" fill={tone(C.patchBlack)} />
      </g>
      <g className="garden-cat-ear garden-cat-ear-right" data-ear="right">
        <path d="M24 -27 Q27 -31 30.5 -34 Q31.5 -29 31 -23Z" fill={tone(C.patchOrange)} />
      </g>
      <path d={head} fill={tone(C.coatLight)} />
      <g clipPath={`url(#${id('cat-head')})`}>
        <path d="M6 -30 C14 -30 18 -24 16 -16 L6 -16Z" fill={tone(C.patchBlack)} />
        <path d="M26 -30 C32 -28 36 -22 34 -16 L28 -18Z" fill={tone(C.patchOrange)} />
        <path d={head} fill={`url(#${id('cat-light')})`} />
      </g>
      <path
        d="M17 -16 Q19 -14 21 -16 M25 -16 Q27 -14 29 -16"
        fill="none"
        stroke={tone(C.closedEye)}
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <path d="M22.4 -12.4 L24 -12.4 L23.2 -11.4Z" fill={tone(C.nose)} />
    </g>
  );
}

function DogHabitat({
  spot,
  p,
  id,
}: {
  spot: CompanionSpot;
  p: GardenPalette;
  id: (key: string) => string;
}) {
  const tone = (hex: string) => sceneLit(hex, p);
  if (spot === 'stone')
    return (
      <g transform="translate(-6 0) scale(0.9)">
        <SleepingCorgi p={p} id={id} />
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
        <SleepingCorgi p={p} id={id} />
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

export function Companion({ kind, spot, petting, p, id }: CompanionProps) {
  const tone = (hex: string) => sceneLit(hex, p);
  const { x, base } = COMPANION_SPOTS[spot];
  return (
    <g
      aria-hidden="true"
      data-slot="companion"
      data-companion={kind}
      data-spot={spot}
      data-petting={petting || undefined}
    >
      <g transform={`translate(${x} ${base})`}>
        {kind === 'dog_corgi' ? (
          <DogHabitat spot={spot} p={p} id={id} />
        ) : kind === 'bird_sparrow' ? (
          spot === 'stone' ? (
            <g transform="translate(-6 -2) scale(1.1)">
              <Sparrow tucked p={p} id={id} />
            </g>
          ) : (
            <BranchPerch p={p}>
              <Sparrow tucked={false} p={p} id={id} />
            </BranchPerch>
          )
        ) : spot === 'stone' ? (
          <SleepingCat p={p} id={id} />
        ) : (
          <>
            <ellipse cx="-4" cy="1" rx="36" ry="4" fill={p.shadow} opacity="0.22" />
            <ellipse cx="0" cy="-14" rx="30" ry="8" fill={tone(C.wickerShade)} />
            <g transform="translate(-2 -10) scale(0.92)">
              <SleepingCat p={p} id={id} />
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
