export const HEADSTONE = {
  depth: { x: 6, y: -5 },
  face: 'M332 392 L332 246 Q332 188 400 188 Q468 188 468 246 L468 392Z',
  groove: 'M343 389 L343 248 Q343 199 400 199 Q457 199 457 248 L457 389',
  crown: 'M332 300 L332 246 Q332 188 400 188 Q468 188 468 246 L468 286',
  foot: 'M331 391 L469 391',
  ledge: 'M302 399.5 L478 399.5 L497 385',
  plinth: {
    top: 'M300 400 L480 400 L500 384 L320 384Z',
    front: 'M300 400 L480 400 L480 416 L300 416Z',
    side: 'M480 400 L500 384 L500 400 L480 416Z',
    lip: 'M300 400 L480 400 L480 402.5 L300 402.5Z',
  },
  nameCenter: 290,
  nameBox: { maxWidth: 96, maxSize: 17, minSize: 10, comfortableSize: 14, maxLines: 3 },
} as const;

export type Point = { x: number; y: number };
export type PathSample = Point & { nx: number; ny: number; t: number };

function arcPoints(from: Point, to: Point, radius: number, large: boolean, sweep: boolean) {
  const mx = (from.x - to.x) / 2;
  const my = (from.y - to.y) / 2;
  const r = Math.max(radius, Math.hypot(mx, my));
  const k =
    (large === sweep ? -1 : 1) *
    Math.sqrt(Math.max(0, (r * r - mx * mx - my * my) / (mx * mx + my * my || 1)));
  const cx = (from.x + to.x) / 2 + k * my;
  const cy = (from.y + to.y) / 2 - k * mx;
  const start = Math.atan2(from.y - cy, from.x - cx);
  let span = Math.atan2(to.y - cy, to.x - cx) - start;
  if (sweep && span < 0) span += Math.PI * 2;
  if (!sweep && span > 0) span -= Math.PI * 2;
  const steps = Math.max(4, Math.ceil(Math.abs(span) / (Math.PI / 16)));
  const points: Point[] = [];
  for (let k2 = 1; k2 <= steps; k2 += 1) {
    const a = start + (span * k2) / steps;
    points.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return points;
}

export function flattenPath(d: string): Point[][] {
  const tokens = d.match(/[MLQAZ]|-?\d*\.?\d+/g) ?? [];
  const runs: Point[][] = [];
  let run: Point[] = [];
  let cur: Point = { x: 0, y: 0 };
  let start: Point = cur;
  let cmd = 'M';
  let i = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[MLQAZ]/.test(tokens[i]!)) cmd = tokens[i++]!;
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
    } else if (cmd === 'A') {
      const r = num();
      num();
      num();
      const large = num();
      const sweep = num();
      const e = { x: num(), y: num() };
      run.push(...arcPoints(cur, e, r, large === 1, sweep === 1));
      cur = e;
    } else {
      run.push(start);
      cur = start;
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

export type DepthFace = { d: string; light: number };

const LIGHT_STEPS = 10;

function signedArea(run: Point[]): number {
  let area = 0;
  for (let k = 0; k < run.length - 1; k += 1)
    area += run[k]!.x * run[k + 1]!.y - run[k + 1]!.x * run[k]!.y;
  return area / 2;
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

const depthCache = new Map<string, DepthFace[]>();

export function depthFaces(face: string, depth: Point): DepthFace[] {
  const key = `${depth.x},${depth.y} ${face}`;
  const cached = depthCache.get(key);
  if (cached) return cached;
  const groups = new Map<number, string[]>();
  for (const run of flattenPath(face)) {
    const turn = signedArea(run) > 0 ? -1 : 1;
    for (let k = 0; k < run.length - 1; k += 1) {
      const a = run[k]!;
      const b = run[k + 1]!;
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      if (length < 0.01) continue;
      const nx = (-(b.y - a.y) / length) * turn;
      const ny = ((b.x - a.x) / length) * turn;
      if (nx * depth.x + ny * depth.y <= 0.001) continue;
      const up = Math.max(0, -ny);
      const light = Math.round((up / (up + Math.max(0, nx) || 1)) * LIGHT_STEPS) / LIGHT_STEPS;
      const quad = `M${round(a.x)} ${round(a.y)} L${round(b.x)} ${round(b.y)} L${round(b.x + depth.x)} ${round(b.y + depth.y)} L${round(a.x + depth.x)} ${round(a.y + depth.y)}Z`;
      const list = groups.get(light) ?? [];
      list.push(quad);
      groups.set(light, list);
    }
  }
  const faces = [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([light, quads]) => ({ light, d: quads.join(' ') }));
  depthCache.set(key, faces);
  return faces;
}

export function castShadow(face: string): string {
  const points = flattenPath(face).flat();
  const bottom = Math.max(...points.map((pt) => pt.y));
  const row = points.filter((pt) => Math.abs(pt.y - bottom) < 0.5);
  const left = Math.min(...row.map((pt) => pt.x));
  const right = Math.max(...row.map((pt) => pt.x));
  return `M${left} ${bottom} L${right} ${bottom} L${right - 16} 399.5 L${left - 26} 399.5Z`;
}

export function baseLine(face: string, depth: Point): string {
  const points = flattenPath(face).flat();
  const bottom = Math.max(...points.map((pt) => pt.y));
  const row = points.filter((pt) => Math.abs(pt.y - bottom) < 0.5);
  const left = Math.min(...row.map((pt) => pt.x));
  const right = Math.max(...row.map((pt) => pt.x));
  return `M${left} ${bottom} L${right} ${bottom} L${right + depth.x} ${bottom + depth.y}`;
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
