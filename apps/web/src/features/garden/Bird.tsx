import { BIRD_COLORS as B, sceneLit, type GardenPalette } from './palette';

export function BranchPerch({ p, children }: { p: GardenPalette; children: React.ReactNode }) {
  const tone = (hex: string) => sceneLit(hex, p);
  return (
    <>
      <ellipse cx="-3" cy="1" rx="18" ry="3" fill={p.shadow} opacity="0.22" />
      <path d="M-2.5 0 L-1.8 -46 L1.8 -46 L2.5 0Z" fill={tone(B.perch)} />
      <path d="M-2.5 0 L-1.8 -46 L-0.4 -46 L-0.8 0Z" fill={tone(B.perchShade)} opacity="0.7" />
      <path
        d="M-22 -47 C-12 -49 -2 -47 8 -48 C14 -48.5 19 -50 23 -52"
        fill="none"
        stroke={tone(B.perch)}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M-22 -46 C-12 -48 -2 -46 8 -47"
        fill="none"
        stroke={tone(B.perchShade)}
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path
        d="M15 -49.5 C17 -55 21 -58 25 -58"
        fill="none"
        stroke={tone(B.perch)}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path d="M25 -58 C28 -62 33 -61 33 -59 C31 -56 27 -56 25 -58Z" fill={tone(B.leaf)} />
      <path d="M21 -56.5 C20 -61 22 -64 25 -64 C26 -61 24 -58 21 -56.5Z" fill={tone(B.leafLight)} />
      <path
        d="M-18 -47 C-21 -52 -26 -53 -28 -51 C-26 -48 -21 -47 -18 -47Z"
        fill={tone(B.leafLight)}
      />
      <path d="M-6 0 L0 -3 L6 0Z" fill={tone(B.perchShade)} />
      <g transform="translate(2 -51)">{children}</g>
    </>
  );
}
