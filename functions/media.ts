export type MediaEnv = {
  MEDIA?: R2Bucket;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
};

export const PHOTO_MAX_BYTES = 3 * 1024 * 1024;
export const THUMB_MAX_BYTES = 64 * 1024;
export const THUMB_MAX_SIDE = 320;
export const MEMO_MAX_BYTES = 2 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}

export function photoKey(id: string): string {
  return `photos/${id}.jpg`;
}

export function thumbKey(id: string): string {
  return `photos/${id}.thumb.jpg`;
}

export function thumbKeyFor(key: string): string | null {
  const match = /^photos\/([0-9a-f-]{36})\.jpg$/.exec(key);
  return match ? thumbKey(match[1]!) : null;
}

export function cleanThumb(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length === 0 || bytes.length > THUMB_MAX_BYTES) return null;
  const clean = stripJpegMetadata(bytes);
  const size = clean ? jpegSize(clean) : null;
  if (!clean || !size || size.width > THUMB_MAX_SIDE || size.height > THUMB_MAX_SIDE) return null;
  return clean;
}

export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export function stripJpegMetadata(bytes: Uint8Array): Uint8Array | null {
  if (!isJpeg(bytes)) return null;
  const kept: Uint8Array[] = [bytes.subarray(0, 2)];
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1]!;
    if (marker === 0xd9) {
      kept.push(bytes.subarray(offset, offset + 2));
      break;
    }
    if (marker === 0xda) {
      kept.push(bytes.subarray(offset));
      break;
    }
    const length = (bytes[offset + 2]! << 8) | bytes[offset + 3]!;
    if (length < 2 || offset + 2 + length > bytes.length) return null;
    const isMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMetadata) kept.push(bytes.subarray(offset, offset + 2 + length));
    offset += 2 + length;
  }
  const size = kept.reduce((total, part) => total + part.length, 0);
  const out = new Uint8Array(size);
  let at = 0;
  for (const part of kept) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

export function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (!isJpeg(bytes)) return null;
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1]!;
    const length = (bytes[offset + 2]! << 8) | bytes[offset + 3]!;
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      const height = (bytes[offset + 5]! << 8) | bytes[offset + 6]!;
      const width = (bytes[offset + 7]! << 8) | bytes[offset + 8]!;
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (marker === 0xda || length < 2) return null;
    offset += 2 + length;
  }
  return null;
}

export type MemoType = 'audio/webm' | 'audio/mp4';

export function memoType(bytes: Uint8Array): MemoType | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3)
    return 'audio/webm';
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70)
    return 'audio/mp4';
  return null;
}

export function parseWaveform(raw: string | null): number[] | null {
  if (!raw) return null;
  const bars = raw.split(',').map(Number);
  if (bars.length < 16 || bars.length > 96) return null;
  return bars.every((bar) => Number.isInteger(bar) && bar >= 0 && bar <= 100) ? bars : null;
}

const MEMO_KEY = /^memos\/[0-9a-f-]{36}\.(webm|m4a)$/;

export function isMemoKey(value: unknown): value is string {
  return typeof value === 'string' && MEMO_KEY.test(value);
}

export function bearerToken(request: Request): string | null {
  const header = request.headers.get('authorization') ?? '';
  const match = /^Bearer ([A-Za-z0-9._-]{20,4096})$/.exec(header);
  return match ? match[1]! : null;
}

export type Rpc = (name: string, args: Record<string, unknown>) => Promise<Response>;

export function supabaseRpc(
  env: MediaEnv,
  token: string | null,
  fetcher: typeof fetch = fetch,
): Rpc | null {
  const base = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) return null;
  return (name, args) =>
    fetcher(new URL(`/rest/v1/rpc/${name}`, base), {
      method: 'POST',
      headers: {
        apikey: key,
        authorization: `Bearer ${token ?? key}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(args),
    });
}

export async function canSeePhoto(
  env: MediaEnv,
  id: string,
  token: string | null,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  const base = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key || !isUuid(id)) return false;
  const url = new URL('/rest/v1/memorial_photos', base);
  url.searchParams.set('select', 'id');
  url.searchParams.set('id', `eq.${id}`);
  const response = await fetcher(url, {
    headers: { apikey: key, authorization: `Bearer ${token ?? key}` },
  });
  if (!response.ok) return false;
  const rows: unknown = await response.json();
  return Array.isArray(rows) && rows.length === 1;
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
