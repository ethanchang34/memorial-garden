import {
  HAY_COLORS as H,
  RABBIT_COATS,
  sceneLit,
  type GardenPalette,
  type RabbitCoat,
} from './palette';

export function SleepingRabbit({
  coat = 'brown',
  p,
  id,
}: {
  coat?: RabbitCoat;
  p: GardenPalette;
  id: (key: string) => string;
}) {
  const tone = (hex: string) => sceneLit(hex, p);
  const R = RABBIT_COATS[coat];
  const body =
    'M-22 -10 C-24 -24 -8 -30 6 -28 C18 -27 24 -20 23 -12 C22 -5 12 -2 0 -2 C-12 -2 -20 -4 -22 -10Z';
  const head =
    'M10 -12 C9 -21 15 -26 22 -25 C29 -24 32 -18 31 -12 C30 -7 25 -5 19 -5 C14 -5 10 -8 10 -12Z';
  return (
    <g data-rabbit={coat} className="garden-rabbit-body">
      <defs>
        <linearGradient id={id('rabbit-light')} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={p.shadow} stopOpacity="0.28" />
          <stop offset="0.6" stopColor={p.shadow} stopOpacity="0.04" />
          <stop offset="1" stopColor={p.sun} stopOpacity="0.16" />
        </linearGradient>
        <clipPath id={id('rabbit-body')}>
          <path d={body} />
        </clipPath>
        <clipPath id={id('rabbit-head')}>
          <path d={head} />
        </clipPath>
      </defs>
      <circle cx="-21.6" cy="-13" r="4.6" fill={tone(R.tail)} className="garden-rabbit-tail" />
      <path d={body} fill={tone(R.coat)} />
      <g clipPath={`url(#${id('rabbit-body')})`}>
        {R.band ? <path d="M4 -32 C9 -22 9 -10 6 0 L28 0 L28 -32Z" fill={tone(R.band)} /> : null}
        <path d="M-24 -8 C-10 -5 8 -5 26 -9 L26 0 L-24 0Z" fill={tone(R.belly)} />
        <path
          d="M-16 -6 C-20 -12 -16 -20 -6 -21"
          fill="none"
          stroke={tone(R.shade)}
          strokeOpacity="0.55"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path d={body} fill={`url(#${id('rabbit-light')})`} />
      </g>
      <ellipse cx="21.6" cy="-4.2" rx="4.6" ry="2.6" fill={tone(R.paw)} />
      <ellipse cx="17" cy="-3.4" rx="4.2" ry="2.4" fill={tone(R.paw)} />
      <path d={head} fill={tone(R.coat)} />
      <g clipPath={`url(#${id('rabbit-head')})`}>
        <path d="M18 -11 C22 -8 28 -8 32 -10 L32 -4 L18 -4Z" fill={tone(R.belly)} />
        {R.blaze ? (
          <path
            d="M26.4 -25.6 C27 -20.6 28.4 -16.4 31 -13.4 L31 -4 L21 -4 C24.4 -10 25.6 -18 26.4 -25.6Z"
            fill={tone(R.blaze)}
          />
        ) : null}
        <path d={head} fill={`url(#${id('rabbit-light')})`} />
      </g>
      <g className="garden-rabbit-ear" data-ear="back">
        <path
          d="M15 -24.6 C9 -29.6 -1 -32.4 -9 -30.6 C-12 -29.8 -11.6 -27.2 -8.6 -26.6 C0 -25.6 8 -23.6 13.6 -21Z"
          fill={tone(R.shade)}
        />
      </g>
      <g className="garden-rabbit-ear garden-rabbit-ear-front" data-ear="front">
        <path
          d="M19 -23 C13 -27 3 -29 -5 -27.4 C-8.4 -26.6 -8 -23.8 -4.6 -23.4 C4 -22.6 11 -21 16.6 -18.6Z"
          fill={tone(R.coat)}
        />
        <path
          d="M15.6 -21.4 C10 -24.2 3 -25.6 -3.4 -25 C3 -24 9.6 -22.4 15.6 -21.4Z"
          fill={tone(R.earInner)}
        />
      </g>
      <path
        d="M21 -15.4 Q23.2 -13.6 25.4 -15.4"
        fill="none"
        stroke={tone(R.eye)}
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <path
        d="M27.8 -12.6 L29.4 -12.6 L28.6 -11.5Z M28.6 -11.5 L28.6 -10.5 M28.6 -10.5 Q27.9 -9.8 27.2 -10.1 M28.6 -10.5 Q29.2 -9.8 29.9 -10.1"
        fill={tone(R.nose)}
        stroke={tone(R.nose)}
        strokeWidth="0.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

export function HayNest({
  p,
  id,
  children,
}: {
  p: GardenPalette;
  id: (key: string) => string;
  children: React.ReactNode;
}) {
  const tone = (hex: string) => sceneLit(hex, p);
  const straws = [
    'M-33 -12 L-38 -17',
    'M-28 -6 L-35 -4',
    'M-18 -1 L-21 4',
    'M-4 1 L-2 6',
    'M10 1 L14 5',
    'M24 -3 L31 0',
    'M31 -10 L38 -14',
  ];
  const backStraws = 'M-24 -17 L-28 -23 M22 -17 L27 -23 M-6 -20 L-5 -25';
  return (
    <>
      <defs>
        <linearGradient id={id('hay-rim')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone(H.shade)} />
          <stop offset="0.6" stopColor={tone(H.hay)} />
          <stop offset="1" stopColor={tone(H.hay)} />
        </linearGradient>
      </defs>
      <ellipse cx="-2" cy="1.5" rx="38" ry="4" fill={p.shadow} opacity="0.22" />
      <ellipse cx="0" cy="-11" rx="34" ry="10" fill={tone(H.shade)} />
      <ellipse cx="0" cy="-11" rx="26" ry="6.5" fill={tone(H.inner)} />
      <path
        d={backStraws}
        fill="none"
        stroke={tone(H.line)}
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {children}
      <path
        d="M-34 -11 C-37 -2 -22 3 0 3 C22 3 37 -2 34 -11 C30 -5 18 -3.5 0 -3.5 C-18 -3.5 -30 -5 -34 -11Z"
        fill={`url(#${id('hay-rim')})`}
      />
      <path
        d={straws.join(' ')}
        fill="none"
        stroke={tone(H.line)}
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M-30 -8 C-20 -3 -8 -1.6 2 -2 M6 -2.2 C16 -2.6 26 -4.6 31 -8 M-26 -4.6 C-16 -0.4 -4 0.6 4 0.4"
        fill="none"
        stroke={tone(H.light)}
        strokeOpacity="0.8"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
      <path
        d="M-22 -6 L-16 -2.4 M-6 -3 L0 0.6 M12 -3 L18 -0.6 M22 -5.6 L27 -2.6"
        fill="none"
        stroke={tone(H.line)}
        strokeOpacity="0.7"
        strokeWidth="0.7"
        strokeLinecap="round"
      />
    </>
  );
}
