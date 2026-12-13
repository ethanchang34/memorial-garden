export const PHOTO_CAPTION_MAX = 200;
export const PHOTO_MAX_SIDE = 2048;
export const PHOTO_QUALITY = 0.85;
export const THUMB_SIDE = 240;
export const THUMB_QUALITY = 0.78;

export type Photo = {
  id: string;
  memorialId: string;
  caption: string | null;
  width: number;
  height: number;
  hidden: boolean;
  createdAt: string;
};

export type PhotoErrorCode =
  | 'needs_account'
  | 'too_large'
  | 'memorial_limit'
  | 'daily_limit'
  | 'storage_full'
  | 'invalid'
  | 'unknown';

export class PhotoError extends Error {
  constructor(readonly code: PhotoErrorCode) {
    super(code);
  }
}

const HINT_CODES: Record<string, PhotoErrorCode> = {
  photo_needs_account: 'needs_account',
  photo_too_large: 'too_large',
  photo_memorial_limit: 'memorial_limit',
  photo_daily_limit: 'daily_limit',
  storage_full: 'storage_full',
  photo_invalid: 'invalid',
};

export function photoErrorCode(hint: unknown): PhotoErrorCode {
  return typeof hint === 'string' ? (HINT_CODES[hint] ?? 'unknown') : 'unknown';
}

export function fitWithin(width: number, height: number, max = PHOTO_MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function photoCaption(raw: string): string | null {
  const caption = raw.trim().replace(/\s+/g, ' ');
  return caption === '' ? null : caption.slice(0, PHOTO_CAPTION_MAX);
}

export interface PhotoRepository {
  list(memorialId: string): Promise<Photo[]>;
  upload(
    memorialId: string,
    image: Blob,
    caption: string | null,
    thumb?: Blob | null,
  ): Promise<void>;
  thumbUrl(photoId: string): string;
  remove(photoId: string): Promise<void>;
  setHidden(photoId: string, hidden: boolean): Promise<void>;
  imageUrl(photoId: string, privateCopy: boolean): Promise<string>;
}
