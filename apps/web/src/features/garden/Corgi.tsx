import { CORGI_COATS, sceneLit, type CorgiCoat, type GardenPalette } from './palette';

export function SleepingCorgi({
  coat = 'red',
  p,
  id,
}: {
  coat?: CorgiCoat;
  p: GardenPalette;
  id: (key: string) => string;
}) {
  const tone = (hex: string) => sceneLit(hex, p);
  const K = CORGI_COATS[coat];
  const saddle = K.saddle ?? K.coat;
  const body =
    'M-30 -9 C-32 -23 -17 -29 0 -28 C15 -27.5 24 -21.5 23 -11 C22 -4 9 -1 -6 -1 C-19 -1 -29 -3 -30 -9Z';
  const head =
    'M11 -14 C11 -22 18 -26 25 -25 C31 -24 34 -19 34 -14 C33 -9 28 -7 22 -7 C16 -7 11 -9 11 -14Z';
  return (
    <g data-dog="corgi" data-corgi={coat}>
      <defs>
        <linearGradient id={id('corgi-light')} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={p.shadow} stopOpacity="0.28" />
          <stop offset="0.6" stopColor={p.shadow} stopOpacity="0.04" />
          <stop offset="1" stopColor={p.sun} stopOpacity="0.16" />
        </linearGradient>
        <clipPath id={id('corgi-body')}>
          <path d={body} />
        </clipPath>
        <clipPath id={id('corgi-head')}>
          <path d={head} />
        </clipPath>
      </defs>
      <g className="garden-dog-rump">
        <path d={body} fill={tone(K.coat)} />
        <g clipPath={`url(#${id('corgi-body')})`}>
          {K.saddle ? (
            <path
              d="M-34 -32 L28 -32 L28 -14 C16 -11 2 -10 -12 -11 C-21 -11.6 -28 -13.4 -34 -16Z"
              fill={tone(K.saddle)}
            />
          ) : null}
          <path d="M13 -27 C7 -19 6 -9 9 -1 L26 -1 L26 -27Z" fill={tone(K.white)} />
          <path d="M-32 -13 C-28 -9 -25 -5 -23 0 L-33 0Z" fill={tone(K.white)} />
          <path d={body} fill={`url(#${id('corgi-light')})`} />
        </g>
        <ellipse cx="-14" cy="-1.4" rx="5" ry="2.2" fill={tone(K.white)} />
        <path
          d="M-25.4 -20.6 C-27 -23.8 -30.6 -23.6 -31.2 -20.8 C-31.6 -18.8 -30 -17.6 -28.4 -17.8Z"
          fill={tone(K.saddle ?? K.shade)}
        />
      </g>
      <path
        d="M10 -8 C16 -8.4 23 -7.6 27 -6 C29.4 -5 29.4 -1.4 27 -0.8 C21 -0.2 15 -0.2 10 -1Z"
        fill={tone(K.white)}
      />
      <path
        d="M24.6 -5.4 L24.6 -1.8 M26.8 -5 L26.8 -1.6"
        stroke={tone(K.shade)}
        strokeOpacity="0.45"
        strokeWidth="0.6"
        strokeLinecap="round"
      />
      <g className="garden-dog-ear" data-ear="back">
        <path
          d="M14.4 -20 C13.6 -25 13.6 -30 14.6 -33 C15.4 -34.6 17 -34.4 18 -33.2 C20 -30 21.6 -26.6 22.6 -23.4Z"
          fill={tone(K.shade)}
        />
      </g>
      <path d={head} fill={tone(K.coat)} />
      <g clipPath={`url(#${id('corgi-head')})`}>
        {K.saddle ? (
          <>
            <path
              d="M8 -30 L36 -30 L36 -19.4 C32.6 -20.6 29.6 -20 27.6 -18.6 C24.6 -20.6 18.6 -20.6 8 -17.4Z"
              fill={tone(K.saddle)}
            />
            <ellipse cx="23.4" cy="-20.2" rx="1.3" ry="0.8" fill={tone(K.coat)} />
          </>
        ) : null}
        <path
          d="M26.6 -26 C28.6 -23 29.4 -19 29.6 -14 L26 -14 C25 -18 25.2 -22.6 26.6 -26Z"
          fill={tone(K.white)}
        />
        <path d="M14 -6 C18 -12 26 -12 34 -8 L34 -4 L14 -4Z" fill={tone(K.white)} />
        <path d={head} fill={`url(#${id('corgi-light')})`} />
      </g>
      <g className="garden-dog-ear garden-dog-ear-front" data-ear="front">
        <path
          d="M20.6 -23.6 C21.4 -28.6 23 -33 25 -35.6 C26.2 -37 28 -36.6 28.6 -35 C29.6 -31.6 30 -27 29.8 -22.4Z"
          fill={tone(saddle)}
        />
        <path
          d="M23 -24.4 C23.8 -28 25 -31.4 26.4 -33.4 C27.4 -30.6 27.8 -27 27.6 -23.6Z"
          fill={tone(K.earInner)}
        />
      </g>
      <path
        d="M27 -14 C32 -15 38 -13 40 -11 C40 -8.6 36 -7.4 31 -7.4 C28 -7.4 26.6 -10.6 27 -14Z"
        fill={tone(K.white)}
      />
      <path
        d="M22.4 -17.4 Q24.6 -15.6 26.8 -17.4"
        fill="none"
        stroke={tone(K.eye)}
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <ellipse cx="39.2" cy="-11.8" rx="1.6" ry="1.2" fill={tone(K.nose)} />
      <path
        d="M37.4 -9 Q35.4 -8.2 33.4 -8.8"
        fill="none"
        stroke={tone(K.eye)}
        strokeOpacity="0.5"
        strokeWidth="0.6"
        strokeLinecap="round"
      />
    </g>
  );
}
