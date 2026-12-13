import { describe, expect, it, vi } from 'vitest';
import {
  bearerToken,
  canSeePhoto,
  cleanThumb,
  isUuid,
  jpegSize,
  photoKey,
  stripJpegMetadata,
  thumbKey,
  thumbKeyFor,
} from './media';

const segment = (marker: number, payload: number[]) => [
  0xff,
  marker,
  (payload.length + 2) >> 8,
  (payload.length + 2) & 0xff,
  ...payload,
];
const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

function sampleJpeg() {
  return new Uint8Array([
    0xff,
    0xd8,
    ...segment(0xe0, ascii('JFIF\0')),
    ...segment(0xe1, ascii('Exif\0\0GPS 51.5N 0.1W')),
    ...segment(0xc0, [8, 0x02, 0x58, 0x03, 0x20, 1, 1, 0x11, 0]),
    ...segment(0xfe, ascii('camera comment')),
    ...segment(0xda, [1, 1, 0, 0, 0x3f, 0]),
    0x12,
    0x34,
    0x56,
    0xff,
    0xd9,
  ]);
}

const text = (bytes: Uint8Array) => String.fromCharCode(...bytes);

describe('stripJpegMetadata', () => {
  it('removes EXIF (location) and comments but keeps the image', () => {
    const clean = stripJpegMetadata(sampleJpeg())!;
    expect(text(clean)).not.toContain('GPS');
    expect(text(clean)).not.toContain('camera comment');
    expect(text(clean)).toContain('JFIF');
    expect(jpegSize(clean)).toEqual({ width: 800, height: 600 });
    expect([...clean.slice(-5)]).toEqual([0x12, 0x34, 0x56, 0xff, 0xd9]);
  });

  it('refuses anything that is not a JPEG', () => {
    expect(stripJpegMetadata(new TextEncoder().encode('<svg onload="x">'))).toBeNull();
    expect(stripJpegMetadata(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0]))).toBeNull();
  });

  it('refuses a JPEG whose segments run past the end', () => {
    expect(stripJpegMetadata(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x40, 0x00, 1]))).toBeNull();
  });
});

describe('helpers', () => {
  it('only builds keys from real ids', () => {
    expect(isUuid('00000000-0000-0000-0000-0000000000a1')).toBe(true);
    expect(isUuid('../secrets')).toBe(false);
    expect(photoKey('00000000-0000-0000-0000-0000000000a1')).toBe(
      'photos/00000000-0000-0000-0000-0000000000a1.jpg',
    );
  });

  it('reads a bearer token and ignores anything else', () => {
    const request = (value: string) =>
      new Request('https://x.test', { headers: { authorization: value } });
    expect(bearerToken(request('Bearer abc.def.ghi-jkl_mno.pqrstu'))).toBe(
      'abc.def.ghi-jkl_mno.pqrstu',
    );
    expect(bearerToken(request('Basic abc'))).toBeNull();
  });

  it('asks the database with the visitor’s own token whether a photo is visible', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('[{"id":"x"}]'));
    const env = { VITE_SUPABASE_URL: 'https://p.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'pk' };
    const id = '00000000-0000-0000-0000-0000000000a1';
    expect(await canSeePhoto(env, id, 'user.token.value-xxxxxxxx', fetcher)).toBe(true);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(String(url)).toContain(`id=eq.${id}`);
    expect((init as RequestInit).headers).toMatchObject({
      authorization: 'Bearer user.token.value-xxxxxxxx',
    });
    fetcher.mockResolvedValue(new Response('[]'));
    expect(await canSeePhoto(env, id, null, fetcher)).toBe(false);
  });
});

describe('photo previews', () => {
  it('keeps each preview next to its photo', () => {
    const id = '00000000-0000-0000-0000-0000000000a1';
    expect(thumbKey(id)).toBe(`photos/${id}.thumb.jpg`);
    expect(thumbKeyFor(`photos/${id}.jpg`)).toBe(`photos/${id}.thumb.jpg`);
    expect(thumbKeyFor(`memos/${id}.webm`)).toBeNull();
    expect(thumbKeyFor(`photos/${id}.thumb.jpg`)).toBeNull();
  });

  it('accepts only a small, clean JPEG preview', () => {
    const jpeg = (w: number, h: number, extra = 0) =>
      new Uint8Array([
        0xff,
        0xd8,
        0xff,
        0xe1,
        0x00,
        0x06,
        0x45,
        0x78,
        0x69,
        0x66,
        0xff,
        0xc0,
        0x00,
        0x0b,
        0x08,
        h >> 8,
        h & 255,
        w >> 8,
        w & 255,
        0x01,
        0x01,
        0x11,
        0x00,
        0xff,
        0xda,
        0x00,
        0x08,
        0x01,
        0x01,
        0x00,
        0x00,
        0x3f,
        0x00,
        ...new Array(extra).fill(0),
        0xff,
        0xd9,
      ]);
    const small = cleanThumb(jpeg(240, 180));
    expect(small).not.toBeNull();
    expect(Array.from(small!).includes(0xe1)).toBe(false);
    expect(cleanThumb(jpeg(800, 600))).toBeNull();
    expect(cleanThumb(jpeg(240, 180, 70 * 1024))).toBeNull();
    expect(cleanThumb(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});

describe('memo recordings', () => {
  it('recognises WebM and MP4 audio and nothing else', async () => {
    const { memoType, isMemoKey } = await import('./media');
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
    const mp4 = new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20]);
    expect(memoType(webm)).toBe('audio/webm');
    expect(memoType(mp4)).toBe('audio/mp4');
    expect(memoType(new TextEncoder().encode('<html><script>x</script>'))).toBeNull();
    expect(isMemoKey('memos/00000000-0000-0000-0000-0000000000a1.webm')).toBe(true);
    expect(isMemoKey('photos/00000000-0000-0000-0000-0000000000a1.jpg')).toBe(false);
    expect(isMemoKey('memos/../../secrets.webm')).toBe(false);
  });
});

describe('waveforms', () => {
  it('accepts 16 to 96 bars from 0 to 100 and nothing else', async () => {
    const { parseWaveform } = await import('./media');
    const ok = Array.from({ length: 48 }, (_, i) => i % 101).join(',');
    expect(parseWaveform(ok)).toHaveLength(48);
    expect(parseWaveform('1,2,3')).toBeNull();
    expect(parseWaveform(Array.from({ length: 48 }, () => 101).join(','))).toBeNull();
    expect(parseWaveform(Array.from({ length: 48 }, () => 'x').join(','))).toBeNull();
    expect(parseWaveform(null)).toBeNull();
  });
});
