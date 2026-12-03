export const HEADSTONE = {
  depth: { x: 6, y: -5 },
  face: 'M332 392 L332 246 Q332 188 400 188 Q468 188 468 246 L468 392Z',
  side: 'M468 246 L474 241 L474 387 L468 392Z',
  groove: 'M343 389 L343 248 Q343 199 400 199 Q457 199 457 248 L457 389',
  crown: 'M332 300 L332 246 Q332 188 400 188 Q468 188 468 246 L468 286',
  foot: 'M331 391 L469 391',
  ledge: 'M302 399.5 L478 399.5 L497 385',
  baseLine: 'M332 392 L468 392 L474 387',
  plinth: {
    top: 'M300 400 L480 400 L500 384 L320 384Z',
    front: 'M300 400 L480 400 L480 416 L300 416Z',
    side: 'M480 400 L500 384 L500 400 L480 416Z',
    lip: 'M300 400 L480 400 L480 402.5 L300 402.5Z',
    cast: 'M332 392 L468 392 L452 399.5 L306 399.5Z',
  },
  nameCenter: 290,
  nameBox: { maxWidth: 96, maxSize: 17, minSize: 10, comfortableSize: 14, maxLines: 3 },
} as const;

export type Point = { x: number; y: number };
export type PathSample = Point & { nx: number; ny: number; t: number };

export function flattenPath(d: string): Point[][] {
  const tokens = d.match(/[MLQZ]|-?\d*\.?\d+/g) ?? [];
  const runs: Point[][] = [];
  let run: Point[] = [];
  let cur: Point = { x: 0, y: 0 };
  let start: Point = cur;
  let cmd = 'M';
  let i = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[MLQZ]/.test(tokens[i]!)) cmd = tokens[i++]!;
    if (cmd === 'M') {
      if (run.length > 1) runs.push(run);
      cur = { x: num(), y: num() };
      start = cur;
      run = [cur];
      cmd = 'L';
    } else if (cmd === 'L') {
      cur = { x: num(), y: num() };
      run.push(cur);
    } else if (cmd === 'Q') {
      const c = { x: num(), y: num() };
      const e = { x: num(), y: num() };
      for (let k = 1; k <= 12; k += 1) {
        const t = k / 12;
        const a = (1 - t) * (1 - t);
        const b = 2 * (1 - t) * t;
        run.push({ x: a * cur.x + b * c.x + t * t * e.x, y: a * cur.y + b * c.y + t * t * e.y });
      }
      cur = e;
    } else {
      run.push(start);
      cur = start;
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

export function resample(points: Point[], step: number): PathSample[] {
  const out: PathSample[] = [];
  const lengths = [0];
  for (let k = 1; k < points.length; k += 1) {
    lengths.push(
      lengths[k - 1]! +
        Math.hypot(points[k]!.x - points[k - 1]!.x, points[k]!.y - points[k - 1]!.y),
    );
  }
  const total = lengths[lengths.length - 1]!;
  let seg = 1;
  for (let s = 0; s <= total; s += step) {
    while (seg < points.length - 1 && lengths[seg]! < s) seg += 1;
    const a = points[seg - 1]!;
    const b = points[seg]!;
    const len = lengths[seg]! - lengths[seg - 1]! || 1;
    const f = (s - lengths[seg - 1]!) / len;
    const dx = (b.x - a.x) / len;
    const dy = (b.y - a.y) / len;
    out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, nx: dy, ny: -dx, t: s / total });
  }
  return out;
}

export function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function wave(t: number, seed: number): number {
  return (
    0.5 +
    0.28 * Math.sin(t * 9.1 + seed) +
    0.16 * Math.sin(t * 23.7 + seed * 2.3) +
    0.08 * Math.sin(t * 51.3 + seed * 0.7)
  );
}

export const MOSS_START_DAYS = 5;

export function mossGrowth(grime: number, startLevel: number): number {
  if (grime <= startLevel) return 0;
  return Math.min(1, (grime - startLevel) / (1 - startLevel));
}

export type MossClump = { x: number; y: number; r: number; k: number };

export function mossClumps(
  d: string,
  level: number,
  seed: number,
  size: number,
  { rise = false, fromEnds = false }: { rise?: boolean; fromEnds?: boolean } = {},
): MossClump[] {
  if (level <= 0) return [];
  const clumps: MossClump[] = [];
  flattenPath(d).forEach((run, runIndex) => {
    resample(run, Math.max(1.2, size * 0.32)).forEach((pt, j) => {
      const edge = fromEnds ? Math.max(1 - pt.t, pt.t) ** 3 : 1;
      const amount = wave(pt.t * (1 + runIndex * 0.37), seed + runIndex) * edge;
      const grow = amount - (1 - level) * 1.05;
      if (grow <= 0) return;
      const k = seed * 1000 + runIndex * 100 + j;
      const r = size * Math.min(1, grow * 1.6) * (0.65 + hash(k) * 0.55);
      if (r < 0.6) return;
      const out = rise ? -r * 0.35 : r * (0.15 + hash(k + 1) * 0.25);
      clumps.push({
        x: pt.x + pt.nx * out + (hash(k + 2) - 0.5) * r * 0.5,
        y: pt.y + pt.ny * out + (hash(k + 3) - 0.5) * r * 0.3 - (rise ? r * 0.25 : 0),
        r,
        k,
      });
    });
  });
  return clumps;
}

export function mossSpecks(paths: readonly string[], level: number, seed: number): MossClump[] {
  const specks: MossClump[] = [];
  paths.forEach((d, di) => {
    flattenPath(d).forEach((run) => {
      resample(run, 2.2).forEach((pt, j) => {
        const k = seed * 7 + di * 500 + j;
        if (hash(k) > level * 0.9) return;
        const depth = 3 + hash(k + 1) * (6 + level * 14);
        specks.push({
          x: pt.x - pt.nx * depth + (hash(k + 2) - 0.5) * 3,
          y: pt.y - pt.ny * depth,
          r: Math.max(0.3, 0.35 + hash(k + 3) * 0.8 * (1 - depth / 24)),
          k,
        });
      });
    });
  });
  return specks;
}
