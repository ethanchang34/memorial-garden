import { CAT_COATS, sceneLit, type CatCoat, type GardenPalette } from './palette';

const TABBY_BODY = [
  'M-19 -27 C-21 -22 -20 -16 -17 -12',
  'M-12 -29.4 C-14.6 -23 -13.6 -16 -10.4 -12',
  'M-4.6 -29.6 C-6.6 -24 -6 -18.4 -3.4 -15',
  'M2.6 -29 C1.2 -25 1.4 -21.4 3 -19',
];
const TABBY_HEAD = 'M18.6 -26.4 L19.4 -22.4 M22.4 -27 L22.4 -22.8 M26.2 -26.6 L25.4 -22.6';

export function SleepingCat({
  coat = 'calico',
  p,
  id,
}: {
  coat?: CatCoat;
  p: GardenPalette;
  id: (key: string) => string;
}) {
  const tone = (hex: string) => sceneLit(hex, p);
  const c = CAT_COATS[coat];
  const body =
    'M-24 -10 C-27 -24 -10 -31 6 -29 C19 -28 26 -20 24 -11 C22 -4 10 -2 -2 -2 C-14 -2 -22 -4 -24 -10Z';
  const head =
    'M8 -14 C8 -24 15 -28 22 -27 C30 -26 34 -20 32 -13 C30 -7 24 -5 18 -6 C12 -7 8 -9 8 -14Z';
  const tail = 'M-22 -8 C-24 -1 -12 3 2 1 C10 0 14 -2 16 -5';
  return (
    <g data-cat={coat} className="garden-cat-body">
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
      <path d={body} fill={tone(c.base)} />
      <g clipPath={`url(#${id('cat-body')})`}>
        {c.bodyPatches.map((patch) => (
          <path key={patch.d} d={patch.d} fill={tone(patch.color)} />
        ))}
        {c.stripes
          ? TABBY_BODY.map((d) => (
              <path
                key={d}
                d={d}
                fill="none"
                stroke={tone(c.stripes!)}
                strokeOpacity="0.7"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            ))
          : null}
        <path d={body} fill={`url(#${id('cat-light')})`} />
      </g>
      <g className="garden-cat-tail">
        <path d={tail} fill="none" stroke={tone(c.tail)} strokeWidth="6" strokeLinecap="round" />
        {c.stripes ? (
          <path
            d={tail}
            fill="none"
            stroke={tone(c.stripes)}
            strokeOpacity="0.7"
            strokeWidth="6"
            strokeDasharray="1.6 4.4"
          />
        ) : null}
        <path
          d="M6 0 C10 -1 13 -2 16 -5"
          fill="none"
          stroke={tone(c.tailTip)}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      <g className="garden-cat-ear" data-ear="left">
        <path d="M10.5 -23 Q11 -31 13 -34 Q16 -31 19 -27Z" fill={tone(c.earLeft)} />
      </g>
      <g className="garden-cat-ear garden-cat-ear-right" data-ear="right">
        <path d="M24 -27 Q27 -31 30.5 -34 Q31.5 -29 31 -23Z" fill={tone(c.earRight)} />
      </g>
      <path d={head} fill={tone(c.base)} />
      <g clipPath={`url(#${id('cat-head')})`}>
        {c.headPatches.map((patch) => (
          <path key={patch.d} d={patch.d} fill={tone(patch.color)} />
        ))}
        {c.stripes ? (
          <path
            d={TABBY_HEAD}
            fill="none"
            stroke={tone(c.stripes)}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        ) : null}
        <path d={head} fill={`url(#${id('cat-light')})`} />
      </g>
      <path
        d="M17 -16 Q19 -14 21 -16 M25 -16 Q27 -14 29 -16"
        fill="none"
        stroke={tone(c.eye)}
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <path d="M22.4 -12.4 L24 -12.4 L23.2 -11.4Z" fill={tone(c.nose)} />
    </g>
  );
}
