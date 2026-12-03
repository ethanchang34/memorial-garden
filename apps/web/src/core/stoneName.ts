export type MeasureText = (text: string, size: number) => number;

export type StoneNameLayout = {
  lines: string[];
  size: number;
  abbreviated: boolean;
  truncated: boolean;
};

export type StoneNameOptions = {
  maxWidth: number;
  maxSize: number;
  minSize: number;
  comfortableSize: number;
  maxLines: number;
};

const ELLIPSIS = '…';
const PARTICLES = new Set([
  'de',
  'del',
  'della',
  'di',
  'da',
  'van',
  'von',
  'der',
  'den',
  'la',
  'le',
  'du',
  'dos',
  'das',
  'y',
  'e',
  'bin',
  'ibn',
  'al',
]);

function tokens(name: string): string[] {
  return name
    .trim()
    .split(/\s+/)
    .flatMap((word) => word.split(/(?<=-)/))
    .filter(Boolean);
}

function joinTokens(parts: string[]): string {
  return parts.reduce(
    (text, part) => (text === '' || text.endsWith('-') ? text + part : `${text} ${part}`),
    '',
  );
}

function splits(parts: string[], lines: number): string[][] {
  if (lines === 1) return [[joinTokens(parts)]];
  const out: string[][] = [];
  for (let i = 1; i <= parts.length - lines + 1; i += 1) {
    const head = joinTokens(parts.slice(0, i));
    for (const rest of splits(parts.slice(i), lines - 1)) out.push([head, ...rest]);
  }
  return out;
}

function bestSplit(
  parts: string[],
  lines: number,
  measure: MeasureText,
): { lines: string[]; widest: number } {
  let best: { lines: string[]; widest: number } | null = null;
  for (const candidate of splits(parts, lines)) {
    const widths = candidate.map((line) => measure(line, 1));
    const widest = Math.max(...widths);
    const spread = widest - Math.min(...widths);
    const bestSpread = best
      ? best.widest - Math.min(...best.lines.map((line) => measure(line, 1)))
      : Infinity;
    if (
      !best ||
      widest < best.widest - 1e-6 ||
      (Math.abs(widest - best.widest) < 1e-6 && spread < bestSpread)
    ) {
      best = { lines: candidate, widest };
    }
  }
  return best!;
}

function fit(parts: string[], measure: MeasureText, options: StoneNameOptions) {
  let chosen: { lines: string[]; size: number } | null = null;
  const most = Math.min(options.maxLines, parts.length);
  for (let count = 1; count <= most; count += 1) {
    const { lines, widest } = bestSplit(parts, count, measure);
    const size = Math.min(options.maxSize, options.maxWidth / widest);
    if (!chosen || size > chosen.size + 1e-6) chosen = { lines, size };
    if (size >= options.comfortableSize) return { lines, size };
  }
  return chosen!;
}

function words(name: string): string[] {
  return name.trim().split(/\s+/).filter(Boolean);
}

function canShorten(word: string, hyphenated: boolean): boolean {
  if (PARTICLES.has(word.toLowerCase()) || word.endsWith('.')) return false;
  return word.includes('-') === hyphenated;
}

function initials(word: string): string {
  return word
    .split('-')
    .map((piece) => `${Array.from(piece)[0] ?? ''}.`)
    .join('-');
}

function truncate(line: string, size: number, maxWidth: number, measure: MeasureText): string {
  const chars = Array.from(line);
  while (chars.length > 1 && measure(`${chars.join('').trimEnd()}${ELLIPSIS}`, size) > maxWidth)
    chars.pop();
  return `${chars.join('').trimEnd()}${ELLIPSIS}`;
}

export function layoutStoneName(
  name: string,
  measure: MeasureText,
  options: StoneNameOptions,
): StoneNameLayout {
  const parts = tokens(name);
  if (parts.length === 0) {
    return { lines: [], size: options.maxSize, abbreviated: false, truncated: false };
  }

  let layout = fit(parts, measure, options);
  if (layout.size >= options.minSize) return { ...layout, abbreviated: false, truncated: false };

  const shortened = words(name);
  let abbreviated = false;
  for (const hyphenated of [false, true]) {
    for (let index = 1; index < shortened.length - 1; index += 1) {
      const word = shortened[index]!;
      if (!canShorten(word, hyphenated)) continue;
      shortened[index] = initials(word);
      abbreviated = true;
      layout = fit(tokens(shortened.join(' ')), measure, options);
      if (layout.size >= options.minSize) return { ...layout, abbreviated, truncated: false };
    }
  }

  const size = options.minSize;
  const lines = layout.lines.map((line) =>
    measure(line, size) > options.maxWidth ? truncate(line, size, options.maxWidth, measure) : line,
  );
  return { lines, size, abbreviated, truncated: true };
}
