export const STONE_PHOTO = {
  x: 382,
  base: 398,
  maxWidth: 38,
  maxHeight: 40,
  border: 4,
  tilt: -3,
  lean: -7,
  foreshorten: 0.94,
} as const;

export type CardSize = { width: number; height: number; photoWidth: number; photoHeight: number };

export function cardSize(width: number, height: number): CardSize {
  const { maxWidth, maxHeight, border } = STONE_PHOTO;
  const scale = Math.min(maxWidth / Math.max(width, 1), maxHeight / Math.max(height, 1));
  const photoWidth = Math.round(width * scale * 10) / 10;
  const photoHeight = Math.round(height * scale * 10) / 10;
  return {
    width: photoWidth + border * 2,
    height: photoHeight + border * 2,
    photoWidth,
    photoHeight,
  };
}

export function deckledRect(width: number, height: number, step = 2.2, depth = 0.75): string {
  const left = -width / 2;
  const top = -height;
  const corners: [number, number][] = [
    [left, top],
    [left + width, top],
    [left + width, 0],
    [left, 0],
  ];
  const round = (value: number) => Math.round(value * 100) / 100;
  let d = `M${round(left)} ${round(top)}`;
  for (let side = 0; side < 4; side += 1) {
    const [ax, ay] = corners[side]!;
    const [bx, by] = corners[(side + 1) % 4]!;
    const length = Math.hypot(bx - ax, by - ay);
    const count = Math.max(2, Math.round(length / step));
    const nx = (by - ay) / length;
    const ny = -(bx - ax) / length;
    for (let index = 1; index <= count; index += 1) {
      const t0 = (index - 1) / count;
      const t1 = index / count;
      const mid = (t0 + t1) / 2;
      const cx = ax + (bx - ax) * mid + nx * depth * 2;
      const cy = ay + (by - ay) * mid + ny * depth * 2;
      const ex = ax + (bx - ax) * t1;
      const ey = ay + (by - ay) * t1;
      d += ` Q${round(cx)} ${round(cy)} ${round(ex)} ${round(ey)}`;
    }
  }
  return `${d}Z`;
}

export function cardTransform(): string {
  const { x, base, tilt, lean, foreshorten } = STONE_PHOTO;
  return `translate(${x} ${base}) rotate(${tilt}) skewX(${lean}) scale(1 ${foreshorten})`;
}

export function cardBounds(size: CardSize) {
  const { x, base, lean, foreshorten } = STONE_PHOTO;
  const height = size.height * foreshorten;
  const shift = Math.tan((-lean * Math.PI) / 180) * height;
  return {
    x: x - size.width / 2 - 3,
    y: base - height - 3,
    width: size.width + shift + 6,
    height: height + 6,
  };
}
