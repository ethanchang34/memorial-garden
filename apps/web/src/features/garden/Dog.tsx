import type { Companion } from '@/core/memorial';
import { SleepingCorgi } from './Corgi';
import { DOG_BREEDS, sceneLit, type DogBreed, type GardenPalette } from './palette';

export function AnyDog({
  companion,
  p,
  id,
}: {
  companion: Companion;
  p: GardenPalette;
  id: (key: string) => string;
}) {
  if (companion === 'dog_corgi' || companion === 'dog_corgi_tricolor')
    return <SleepingCorgi coat={companion === 'dog_corgi' ? 'red' : 'tricolor'} p={p} id={id} />;
  return <SleepingDog breed={companion.slice(4) as DogBreed} p={p} id={id} />;
}

const BODY = {
  medium: { back: 30, top: 26, head: 1 },
  large: { back: 33, top: 30, head: 1.1 },
  long: { back: 38, top: 21, head: 0.95 },
  stocky: { back: 25, top: 27, head: 1.08 },
} as const;

const MUZZLE_TIP = { long: 43, medium: 40, short: 37, flat: 34.6 } as const;

function bodyPath(back: number, top: number) {
  return `M${-back} -9 C${-back - 2} ${-top + 5} -17 ${-top - 1} 0 ${-top} C15 ${-top + 0.5} 24 ${-top + 6.5} 23 -11 C22 -4 9 -1 -6 -1 C-19 -1 ${-back + 1} -3 ${-back} -9Z`;
}

const HEAD =
  'M11 -14 C11 -22 18 -26 25 -25 C31 -24 34 -19 34 -14 C33 -9 28 -7 22 -7 C16 -7 11 -9 11 -14Z';

function muzzlePath(tip: number) {
  if (tip < 36)
    return 'M27.4 -15 C30.4 -15.6 33.2 -13.8 33.6 -11.4 C33.8 -9 31.8 -7.8 29.8 -7.8 C27.8 -7.8 26.8 -10.4 27.4 -15Z';
  return `M27 -14 C32 -15 ${tip - 2} -13 ${tip} -11 C${tip} -8.6 ${tip - 4} -7.4 31 -7.4 C28 -7.4 26.6 -10.6 27 -14Z`;
}

export function SleepingDog({
  breed,
  p,
  id,
}: {
  breed: DogBreed;
  p: GardenPalette;
  id: (key: string) => string;
}) {
  const tone = (hex: string) => sceneLit(hex, p);
  const B = DOG_BREEDS[breed];
  const { back, top, head: headScale } = BODY[B.body];
  const body = bodyPath(back, top);
  const tip = MUZZLE_TIP[B.muzzle];
  const muzzle = muzzlePath(tip);
  const masked = B.marks === 'mask' || B.marks === 'saddle';
  const whiteFace = B.marks === 'beagle' || B.marks === 'collie' || B.marks === 'chest';
  const earColor =
    B.marks === 'saddle' || B.marks === 'mask' || B.marks === 'husky' ? B.dark : B.shade;
  const headTransform = `translate(22 -14) scale(${headScale}) translate(-22 14)`;
  const tailTip = B.marks === 'beagle' || B.marks === 'collie' ? B.light : null;
  const pawColor = B.marks === 'solid' || B.marks === 'saddle' ? B.light : B.light;

  return (
    <g data-dog={breed}>
      <defs>
        <linearGradient id={id('dog-light')} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={p.shadow} stopOpacity="0.28" />
          <stop offset="0.6" stopColor={p.shadow} stopOpacity="0.04" />
          <stop offset="1" stopColor={p.sun} stopOpacity="0.16" />
        </linearGradient>
        <clipPath id={id('dog-body')}>
          <path d={body} />
        </clipPath>
        <clipPath id={id('dog-head')}>
          <path d={HEAD} />
        </clipPath>
      </defs>

      <g className="garden-dog-rump">
        {B.fur === 'feathered' ? (
          <path
            d={`M${-back + 3} -3 ${Array.from({ length: Math.round((back + 9) / 4) }, (_, i) => `q2 ${i % 2 ? 3.2 : 2.4} 4 0`).join(' ')} L8 -4Z`}
            fill={tone(B.coat)}
          />
        ) : null}
        <path d={body} fill={tone(B.coat)} />
        <g clipPath={`url(#${id('dog-body')})`}>
          {B.marks === 'saddle' ? (
            <path
              d={`M${-back - 4} ${-top - 4} L22 ${-top - 4} L22 ${-top + 9} C12 ${-top + 13} -2 ${-top + 15} -14 ${-top + 14} C-22 ${-top + 13} ${-back + 2} ${-top + 11} ${-back - 4} ${-top + 9}Z`}
              fill={tone(B.dark)}
            />
          ) : null}
          {B.marks === 'beagle' ? (
            <>
              <path
                d={`M${-back + 2} ${-top - 4} L6 ${-top - 4} C8 ${-top + 4} 6 ${-top + 12} 0 ${-top + 14} C-10 ${-top + 16} -20 ${-top + 14} ${-back} ${-top + 10}Z`}
                fill={tone(B.dark)}
              />
              <path
                d={`M${-back - 4} -12 C${-back + 2} -8 ${-back + 5} -4 ${-back + 7} 0 L${-back - 4} 0Z`}
                fill={tone(B.light)}
              />
            </>
          ) : null}
          {B.marks === 'husky' ? (
            <>
              <path
                d={`M${-back - 4} -10 C-20 -13 -4 -14 12 -12 C16 -11.4 20 -10 26 -8 L26 2 L${-back - 4} 2Z`}
                fill={tone(B.light)}
              />
              <path
                d={`M${-back - 4} ${-top - 4} L24 ${-top - 4} L24 ${-top + 6} C10 ${-top + 9} -10 ${-top + 9} ${-back - 4} ${-top + 7}Z`}
                fill={tone(B.dark)}
                opacity="0.45"
              />
            </>
          ) : null}
          {B.marks === 'collie' ? (
            <path
              d={`M4 ${-top - 4} C2 ${-top + 6} 3 -10 6 0 L16 0 C13 -8 12 ${-top + 6} 14 ${-top - 4}Z`}
              fill={tone(B.light)}
            />
          ) : null}
          {B.marks !== 'solid' && B.marks !== 'husky' && B.marks !== 'saddle' ? (
            <path d="M13 -24 C8 -17 7 -9 10 -1 L26 -1 L26 -24Z" fill={tone(B.light)} />
          ) : null}
          {B.marks === 'saddle' || B.marks === 'solid' ? (
            <path
              d="M14 -18 C10 -13 10 -6 12 -1 L26 -1 L26 -18Z"
              fill={tone(B.light)}
              opacity="0.55"
            />
          ) : null}
          <path d={body} fill={`url(#${id('dog-light')})`} />
        </g>
        {B.tail === 'curl' ? (
          <g className="garden-dog-tail" data-tail="curl">
            <path
              d={`M${-back + 3} ${-top + 13} C${-back - 3} ${-top + 7} ${-back} ${-top - 1} ${-back + 8} ${-top + 1} C${-back + 13} ${-top + 2.4} ${-back + 13} ${-top + 8} ${-back + 9} ${-top + 9} C${-back + 8} ${-top + 6} ${-back + 5} ${-top + 6} ${-back + 3.6} ${-top + 8.6} C${-back + 3} ${-top + 10} ${-back + 3.4} ${-top + 11.6} ${-back + 3} ${-top + 13}Z`}
              fill={tone(B.coat)}
            />
            <path
              d={`M${-back + 0.6} ${-top + 9} C${-back + 0.4} ${-top + 5} ${-back + 3} ${-top + 2.4} ${-back + 7} ${-top + 2.6}`}
              fill="none"
              stroke={tone(B.light)}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        ) : null}
        {B.tail === 'twist' ? (
          <g className="garden-dog-tail" data-tail="twist">
            <circle cx={-back + 4} cy={-top + 4} r="3.6" fill={tone(B.coat)} />
            <path
              d={`M${-back + 4} ${-top + 4} m-1.6 0 a1.6 1.6 0 1 1 1.6 1.6 a2.6 2.6 0 1 1 2.6 -2.6`}
              fill="none"
              stroke={tone(B.shade)}
              strokeWidth="0.7"
              strokeLinecap="round"
            />
          </g>
        ) : null}

        <ellipse
          cx="-14"
          cy="-1.4"
          rx="5"
          ry="2.2"
          fill={tone(pawColor)}
          opacity={B.marks === 'solid' ? 0.7 : 1}
        />
        {B.tail === 'plume' || B.tail === 'thin' ? (
          <g className="garden-dog-tail" data-tail={B.tail}>
            <path
              d={
                B.tail === 'plume'
                  ? `M${-back + 1} -11 C${-back - 3} -6 ${-back + 2} -0.6 -20 -0.4 C-14 -0.2 -8 -1.2 -3 -3 C-8 -4.6 -14 -4.4 -19 -4.2 C${-back + 6} -4 ${-back + 3} -7 ${-back + 3.6} -10Z`
                  : `M${-back + 1} -10.4 C${-back - 2} -6 ${-back + 2} -1.6 -20 -1.4 C-15 -1.2 -10 -1.8 -6 -2.8 C-10 -3.6 -15 -3.6 -19.6 -3.4 C${-back + 5} -3.2 ${-back + 3} -6.4 ${-back + 3.4} -9.6Z`
              }
              fill={tone(B.coat)}
              stroke={tone(B.shade)}
              strokeOpacity="0.5"
              strokeWidth="0.6"
            />
            {tailTip ? (
              <path
                d={
                  B.tail === 'plume'
                    ? 'M-8 -1.4 C-6.2 -1.8 -4.4 -2.4 -3 -3 C-4.6 -3.6 -6.4 -3.9 -8.2 -4Z'
                    : 'M-9.4 -2 C-8.2 -2.2 -7 -2.4 -6 -2.8 C-7 -3.2 -8.2 -3.4 -9.4 -3.5Z'
                }
                fill={tone(tailTip)}
              />
            ) : null}
          </g>
        ) : null}
      </g>

      <path
        d="M10 -8 C16 -8.4 23 -7.6 27 -6 C29.4 -5 29.4 -1.4 27 -0.8 C21 -0.2 15 -0.2 10 -1Z"
        fill={tone(B.marks === 'solid' || B.marks === 'saddle' ? B.coat : B.light)}
      />
      <path
        d="M24.6 -5.4 L24.6 -1.8 M26.8 -5 L26.8 -1.6"
        stroke={tone(B.shade)}
        strokeOpacity="0.45"
        strokeWidth="0.6"
        strokeLinecap="round"
      />

      <g transform={headTransform}>
        {B.ears === 'prick' ? (
          <g className="garden-dog-ear" data-ear="back">
            <path
              d="M14.4 -20 C13.6 -25 13.6 -30 14.6 -33 C15.4 -34.6 17 -34.4 18 -33.2 C20 -30 21.6 -26.6 22.6 -23.4Z"
              fill={tone(B.dark === B.shade ? B.shade : B.dark)}
            />
          </g>
        ) : null}
        <path d={HEAD} fill={tone(B.coat)} />
        <g clipPath={`url(#${id('dog-head')})`}>
          {B.marks === 'husky' ? (
            <path
              d="M8 -30 L36 -30 L36 -21 C33 -22 30.6 -20.6 29.4 -18.4 C28 -20.4 25.6 -21.4 22 -20.6 C18 -20 14 -19 8 -17Z"
              fill={tone(B.dark)}
              opacity="0.6"
            />
          ) : null}
          {B.marks === 'husky' ? (
            <path d="M14 -16 C18 -19 26 -19 34 -15 L34 -4 L14 -4Z" fill={tone(B.light)} />
          ) : null}
          {B.marks === 'saddle' ? (
            <path
              d="M8 -30 L36 -30 L36 -22 C30 -23.6 24 -23 18 -21.4 C14 -20.4 10 -19.6 8 -19Z"
              fill={tone(B.dark)}
              opacity="0.55"
            />
          ) : null}
          {whiteFace ? (
            <path
              d="M26.6 -26 C28.6 -23 29.4 -19 29.6 -14 L26 -14 C25 -18 25.2 -22.6 26.6 -26Z"
              fill={tone(B.light)}
            />
          ) : null}
          {B.marks === 'beagle' || B.marks === 'collie' || B.marks === 'chest' ? (
            <path d="M14 -6 C18 -12 26 -12 34 -8 L34 -4 L14 -4Z" fill={tone(B.light)} />
          ) : null}
          <path d={HEAD} fill={`url(#${id('dog-light')})`} />
        </g>

        <path
          d={muzzle}
          fill={tone(masked ? B.dark : B.marks === 'husky' || whiteFace ? B.light : B.coat)}
        />
        {B.muzzle === 'flat' ? (
          <path
            d="M27.4 -19.6 q2 -1 4 0 M28.2 -21.6 q1.6 -0.8 3.2 0"
            fill="none"
            stroke={tone(B.shade)}
            strokeWidth="0.6"
            strokeLinecap="round"
          />
        ) : null}

        <path
          d="M22.4 -17.4 Q24.6 -15.6 26.8 -17.4"
          fill="none"
          stroke={tone(B.eye)}
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <ellipse
          cx={B.muzzle === 'flat' ? 32.6 : tip - 0.8}
          cy={B.muzzle === 'flat' ? -12.4 : -11.8}
          rx={B.muzzle === 'flat' ? 1.8 : 1.6}
          ry="1.2"
          fill={tone(B.nose)}
        />
        <path
          d={`M${tip - 2.6} -9 Q${tip - 4.6} -8.2 ${tip - 6.6} -8.8`}
          fill="none"
          stroke={tone(masked ? B.light : B.eye)}
          strokeOpacity="0.5"
          strokeWidth="0.6"
          strokeLinecap="round"
        />

        {B.ears === 'prick' ? (
          <g className="garden-dog-ear garden-dog-ear-front" data-ear="front">
            <path
              d="M20.6 -23.6 C21.4 -28.6 23 -33 25 -35.6 C26.2 -37 28 -36.6 28.6 -35 C29.6 -31.6 30 -27 29.8 -22.4Z"
              fill={tone(earColor)}
            />
            <path
              d="M23 -24.4 C23.8 -28 25 -31.4 26.4 -33.4 C27.4 -30.6 27.8 -27 27.6 -23.6Z"
              fill={tone(B.earInner)}
            />
          </g>
        ) : null}
        {B.ears === 'fold' ? (
          <g className="garden-dog-ear garden-dog-ear-front garden-dog-ear-drop" data-ear="front">
            <path
              d="M17.6 -23.4 C19.4 -26.2 24 -26.6 26 -24.8 C25 -22.2 22.4 -20.6 19.8 -20.8Z"
              fill={tone(earColor)}
            />
          </g>
        ) : null}
        {B.ears === 'drop' || B.ears === 'long' ? (
          <g className="garden-dog-ear garden-dog-ear-front garden-dog-ear-drop" data-ear="front">
            <path
              d={
                B.ears === 'long'
                  ? 'M17.4 -23.6 C14.8 -22 13.2 -17 13.6 -11 C13.8 -6.6 16.6 -5 19 -6.6 C21.6 -8.8 22.6 -16 22.6 -22.8Z'
                  : 'M17.6 -23.4 C15.4 -22 13.8 -18 14.4 -13.4 C14.8 -10.4 17.4 -9.6 19.4 -11 C21.4 -13 22.6 -18 22.6 -22.6Z'
              }
              fill={tone(earColor)}
            />
            <path
              d="M19.6 -21.4 C18.8 -19 18.6 -16.6 18.8 -14.2"
              fill="none"
              stroke={tone(B.light)}
              strokeOpacity="0.14"
              strokeWidth="0.7"
              strokeLinecap="round"
            />
          </g>
        ) : null}
      </g>
    </g>
  );
}
