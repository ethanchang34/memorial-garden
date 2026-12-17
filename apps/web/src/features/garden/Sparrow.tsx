import {
  BIRD_COLORS as B,
  SONGBIRDS,
  sceneLit,
  type GardenPalette,
  type Songbird,
} from './palette';

type SongbirdProps = {
  species?: Songbird;
  tucked: boolean;
  p: GardenPalette;
  id: (key: string) => string;
};

export function Sparrow({ species = 'sparrow', tucked, p, id }: SongbirdProps) {
  const tone = (hex: string) => sceneLit(hex, p);
  const s = SONGBIRDS[species];
  const body = tucked
    ? 'M-11 -6 C-12 -13 -5 -17 3 -16 C10 -15 14 -11 13 -6 C12 -2 6 0 0 0 C-6 0 -10 -2 -11 -6Z'
    : 'M-10 -7 C-11 -15 -4 -20 4 -19 C10 -18 13 -13 12 -8 C11 -3 5 -1 -1 -1 C-6 -1 -9 -3 -10 -7Z';
  const headY = tucked ? -16 : -19;
  const lift = tucked ? 3 : 0;
  return (
    <g data-bird={species} data-tucked={tucked || undefined} className="garden-bird-body">
      <defs>
        <linearGradient id={id('sparrow-light')} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor={p.shadow} stopOpacity="0.25" />
          <stop offset="0.6" stopColor={p.shadow} stopOpacity="0.03" />
          <stop offset="1" stopColor={p.sun} stopOpacity="0.18" />
        </linearGradient>
        <clipPath id={id('sparrow-body')}>
          <path d={body} />
        </clipPath>
        <clipPath id={id('sparrow-head')}>
          <circle cx="-8" cy={headY} r="6.2" />
        </clipPath>
      </defs>
      <g className="garden-bird-tail" transform={`translate(0 ${lift})`}>
        <path
          d="M8 -10 C13 -9 18 -7 22 -4 L20.5 -2.6 L22.4 -1.4 L19.6 -0.6 C16 -2 11 -4 7 -5Z"
          fill={tone(s.tail)}
        />
        <path
          d="M8 -9 C12 -8 16 -6.4 19.6 -4.2"
          fill="none"
          stroke={tone(s.body)}
          strokeWidth="0.7"
          strokeLinecap="round"
        />
        <path
          d="M8.4 -7 C12 -6 15.6 -4.4 18.6 -2.4"
          fill="none"
          stroke={tone(s.body)}
          strokeWidth="0.6"
          strokeLinecap="round"
        />
      </g>
      <path d={body} fill={tone(s.body)} />
      <g clipPath={`url(#${id('sparrow-body')})`}>
        <path d="M-13 -13 C-6 -12 -2 -8 0 1 L-13 1Z" fill={tone(s.breast)} />
        {s.belly ? (
          <path
            d={`M-12 ${-5 + lift} C-7 ${-4 + lift} -2 ${-2.6 + lift} 3 1 L-12 1Z`}
            fill={tone(s.belly)}
          />
        ) : null}
        {(s.streak
          ? ([
              [-8, -9],
              [-6, -6],
              [-9, -5],
              [-4, -3],
            ] as const)
          : []
        ).map(([x, y]) => (
          <path
            key={`${x}${y}`}
            d={`M${x} ${y + lift} l1.4 1.6`}
            stroke={tone(s.streak ?? s.feather)}
            strokeOpacity="0.35"
            strokeWidth="0.6"
            strokeLinecap="round"
          />
        ))}
        <path d={body} fill={`url(#${id('sparrow-light')})`} />
      </g>
      <g className="garden-bird-wing" transform={`translate(0 ${lift})`}>
        <path d="M-2 -15 C4 -17.5 10 -14.5 13.5 -9 C10 -8 4 -8.5 -1 -11Z" fill={tone(s.wing)} />
        <path
          d="M1 -14.4 C3 -15.4 5 -15.4 7 -14.8 M3 -12.6 C6 -13.4 9 -12.4 11 -10.6"
          fill="none"
          stroke={tone(s.streak ?? s.feather)}
          strokeWidth="0.7"
          strokeLinecap="round"
        />
        {s.wingBar ? (
          <path
            d="M1 -11.8 C3 -11.4 5 -11.3 7 -10.9"
            fill="none"
            stroke={tone(s.wingBar)}
            strokeOpacity="0.8"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        ) : null}
        <path
          d="M6 -10.2 L13.5 -9 M5 -9.4 L12.2 -8.2 M4 -8.8 L10.6 -7.6"
          stroke={tone(s.feather)}
          strokeWidth="0.6"
          strokeLinecap="round"
        />
      </g>
      <g className="garden-bird-head">
        <circle cx="-8" cy={headY} r="6.2" fill={tone(s.cheek)} />
        <g clipPath={`url(#${id('sparrow-head')})`}>
          <path
            d={`M-15 ${headY - 2.2} C-12 ${headY - 8} -2 ${headY - 8} -1 ${headY - 1} C-4 ${headY - 3} -9 ${headY - 3} -15 ${headY - 2.2}Z`}
            fill={tone(s.crown)}
          />
          {s.throat ? (
            <path
              d={`M-15 ${headY + 2.4} C-11 ${headY + 2.6} -6 ${headY + 3.4} -2 ${headY + 7} L-15 ${headY + 7}Z`}
              fill={tone(s.throat)}
            />
          ) : null}
          {s.stripe ? (
            <>
              <path
                d={`M-12.2 ${headY - 0.8} C-9 ${headY - 1.6} -5 ${headY - 1.2} -2 ${headY + 0.6}`}
                fill="none"
                stroke={tone(s.stripe)}
                strokeWidth="1"
                strokeLinecap="round"
              />
              <path
                d={`M-12 ${headY + 3.4} C-10 ${headY + 4.6} -8 ${headY + 5} -6 ${headY + 4.4} L-8 ${headY + 7} L-13 ${headY + 7}Z`}
                fill={tone(s.stripe)}
                opacity="0.75"
              />
            </>
          ) : null}
          <circle cx="-8" cy={headY} r="6.2" fill={`url(#${id('sparrow-light')})`} />
        </g>
        <path
          d={`M-13.6 ${headY - 0.6} L-17.8 ${headY + 0.6} L-13.6 ${headY + 1.8}Z`}
          fill={tone(s.beak)}
        />
        {s.eyeRing ? <circle cx="-10.4" cy={headY - 1.2} r="1.45" fill={tone(s.eyeRing)} /> : null}
        <circle cx="-10.4" cy={headY - 1.2} r="1.05" fill={B.eye} />
        <circle cx="-10.1" cy={headY - 1.5} r="0.32" fill={B.glint} opacity="0.8" />
      </g>
      {tucked ? null : (
        <g stroke={tone(B.leg)} strokeWidth="0.8" strokeLinecap="round" fill="none">
          <path d="M-3 -1 L-3.6 2.4 M-5 2.6 C-4 2 -3 2 -2 2.8" />
          <path d="M1 -1 L1 2.4 M-0.4 2.6 C0.6 2 1.6 2 2.6 2.8" />
        </g>
      )}
    </g>
  );
}
