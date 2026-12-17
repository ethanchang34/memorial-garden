import { mixHex } from '@/core/timeOfDay';
import type { StoneCarving, StoneShape } from '@/core/memorial';
import { depthFaces, HEADSTONE } from './headstone';
import { Emblem } from './Headstone';
import { ORCHARD } from './palette';
import { STONE_SHAPES } from './stoneShapes';

const P = ORCHARD.day;

export function CarvingMark({ carving, className }: { carving: StoneCarving; className?: string }) {
  const ink = mixHex(P.engraving, P.shadow, 0.2);
  return (
    <svg
      viewBox="-17 -17 34 34"
      aria-hidden="true"
      className={className}
      data-carving-mark={carving}
    >
      <circle r="16.5" fill={mixHex(P.stone, P.stoneShade, 0.25)} />
      {carving === 'none' ? (
        <path d="M-6 0 L6 0" stroke={ink} strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
      ) : (
        <g fill={ink} stroke={ink} strokeLinecap="round">
          <Emblem kind={carving} />
        </g>
      )}
    </svg>
  );
}

export function StoneThumb({
  shape,
  carving,
  className,
}: {
  shape: StoneShape;
  carving: StoneCarving;
  className?: string;
}) {
  const S = STONE_SHAPES[shape];
  const { depth, plinth } = HEADSTONE;
  const ink = mixHex(P.engraving, P.shadow, 0.2);
  const face = mixHex(P.stone, P.stoneShade, 0.35);
  const lineY = S.nameCenter;
  return (
    <svg
      viewBox="296 172 208 248"
      aria-hidden="true"
      className={className}
      data-stone-thumb={shape}
      data-stone-thumb-carving={S.emblem && carving !== 'none' ? carving : 'none'}
    >
      <path d={plinth.top} fill={mixHex(P.stone, P.sun, 0.2)} />
      <path d={plinth.front} fill={mixHex(P.stone, P.stoneShade, 0.5)} />
      <path d={plinth.side} fill={mixHex(P.stone, P.sun, 0.1)} />
      <path
        d={S.face}
        transform={`translate(${depth.x} ${depth.y})`}
        fill={mixHex(P.stone, P.stoneShade, 0.3)}
      />
      {depthFaces(S.face, depth).map((side) => {
        const fill = mixHex(
          mixHex(P.stone, P.stoneShade, 0.32),
          mixHex(P.stone, P.sun, 0.3),
          side.light,
        );
        return (
          <path
            key={side.light}
            d={side.d}
            fill={fill}
            stroke={fill}
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        );
      })}
      <path
        d={S.face}
        fill={face}
        stroke={mixHex(P.stoneShade, P.shadow, 0.45)}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {S.groove ? (
        <path
          d={S.groove}
          fill="none"
          stroke={mixHex(P.stoneShade, P.shadow, 0.2)}
          strokeWidth="2.4"
          opacity="0.5"
        />
      ) : null}
      {S.emblem && carving !== 'none' ? (
        <g
          fill={ink}
          stroke={ink}
          strokeLinecap="round"
          opacity="0.95"
          transform={`translate(${S.emblem.x} ${S.emblem.y}) scale(${S.emblem.scale * 1.7})`}
        >
          <Emblem kind={carving} />
        </g>
      ) : null}
      <g stroke={ink} strokeWidth="3.2" strokeLinecap="round" opacity="0.45">
        <path
          d={`M${400 - S.nameBox.maxWidth * 0.32} ${lineY} L${400 + S.nameBox.maxWidth * 0.32} ${lineY}`}
        />
        <path
          d={`M${400 - S.nameBox.maxWidth * 0.2} ${lineY + 14} L${400 + S.nameBox.maxWidth * 0.2} ${lineY + 14}`}
        />
      </g>
    </svg>
  );
}
