import { PHOTO_CARD_COLORS as C, sceneLit, type GardenPalette } from './palette';
import { cardSize, cardTransform, deckledRect, STONE_PHOTO } from './stonePhoto';

export type StonePhotoImage = { href: string; width: number; height: number };

type StonePhotoCardProps = {
  image: StonePhotoImage;
  p: GardenPalette;
  id: (key: string) => string;
};

export function StonePhotoCard({ image, p, id }: StonePhotoCardProps) {
  const size = cardSize(image.width, image.height);
  const edge = deckledRect(size.width, size.height);
  const tone = (hex: string) => sceneLit(hex, p);
  const px = -size.photoWidth / 2;
  const py = -size.height + STONE_PHOTO.border;

  return (
    <g aria-hidden="true" data-slot="photo" data-stone-photo="">
      <defs>
        <linearGradient id={id('photo-paper')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone(C.paperShade)} />
          <stop offset="0.55" stopColor={tone(C.paper)} />
          <stop offset="1" stopColor={tone(C.paperLight)} />
        </linearGradient>
        <linearGradient id={id('photo-light')} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor={p.shadow} stopOpacity="0.28" />
          <stop offset="0.6" stopColor={p.shadow} stopOpacity="0.06" />
          <stop offset="1" stopColor={p.sun} stopOpacity="0.12" />
        </linearGradient>
        <clipPath id={id('photo-clip')}>
          <rect x={px} y={py} width={size.photoWidth} height={size.photoHeight} />
        </clipPath>
      </defs>
      <ellipse
        cx={STONE_PHOTO.x - 1}
        cy={STONE_PHOTO.base + 0.5}
        rx={size.width / 2 + 3}
        ry="2"
        fill={p.shadow}
        opacity="0.28"
      />
      <g transform={cardTransform()}>
        <path d={edge} transform="translate(-3.5 1)" fill={p.shadow} opacity="0.16" />
        <path d={edge} transform="translate(0.5 0.6)" fill={tone(C.edge)} />
        <path d={edge} fill={`url(#${id('photo-paper')})`} />
        <g clipPath={`url(#${id('photo-clip')})`}>
          <image
            href={image.href}
            x={px}
            y={py}
            width={size.photoWidth}
            height={size.photoHeight}
            preserveAspectRatio="xMidYMid slice"
          />
          <rect
            x={px}
            y={py}
            width={size.photoWidth}
            height={size.photoHeight}
            fill={p.shadow}
            opacity={p.dusk}
          />
          <rect
            x={px}
            y={py}
            width={size.photoWidth}
            height={size.photoHeight}
            fill={`url(#${id('photo-light')})`}
          />
        </g>
        <rect
          x={px}
          y={py}
          width={size.photoWidth}
          height={size.photoHeight}
          fill="none"
          stroke={p.shadow}
          strokeOpacity="0.18"
          strokeWidth="0.4"
        />
      </g>
    </g>
  );
}
