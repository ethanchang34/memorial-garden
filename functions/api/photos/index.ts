import {
  bearerToken,
  cleanThumb,
  jpegSize,
  json,
  PHOTO_MAX_BYTES,
  photoKey,
  stripJpegMetadata,
  supabaseRpc,
  isUuid,
  THUMB_MAX_BYTES,
  thumbKey,
  type MediaEnv,
} from '../../media';
import { emptyTrash } from './trash';

const HINTS = new Set([
  'photo_needs_account',
  'photo_too_large',
  'photo_memorial_limit',
  'photo_daily_limit',
  'storage_full',
  'photo_invalid',
]);

export const onRequestPost: PagesFunction<MediaEnv> = async (context) => {
  const { request, env } = context;
  const token = bearerToken(request);
  const rpc = supabaseRpc(env, token);
  if (!token || !rpc || !env.MEDIA) return json({ error: 'unavailable' }, token ? 503 : 401);

  const url = new URL(request.url);
  const memorial = url.searchParams.get('memorial');
  const caption = (url.searchParams.get('caption') ?? '').slice(0, 400);
  if (!isUuid(memorial)) return json({ error: 'photo_invalid' }, 400);
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > PHOTO_MAX_BYTES + THUMB_MAX_BYTES + 4096)
    return json({ error: 'photo_too_large' }, 413);

  let raw: Uint8Array;
  let thumb: Uint8Array | null = null;
  if ((request.headers.get('content-type') ?? '').startsWith('multipart/form-data')) {
    const form = await request.formData().catch(() => null);
    const photo = form?.get('photo');
    const small = form?.get('thumb');
    if (!(photo instanceof File)) return json({ error: 'photo_invalid' }, 400);
    raw = new Uint8Array(await photo.arrayBuffer());
    if (small instanceof File) {
      thumb = cleanThumb(new Uint8Array(await small.arrayBuffer()));
      if (!thumb) return json({ error: 'photo_invalid' }, 400);
    }
  } else {
    raw = new Uint8Array(await request.arrayBuffer());
  }
  if (raw.length > PHOTO_MAX_BYTES) return json({ error: 'photo_too_large' }, 413);
  const clean = stripJpegMetadata(raw);
  const size = clean ? jpegSize(clean) : null;
  if (!clean || !size || size.width > 4096 || size.height > 4096)
    return json({ error: 'photo_invalid' }, 400);

  const reserved = await rpc('reserve_photo_upload', {
    target_memorial: memorial,
    photo_bytes: clean.length + (thumb?.length ?? 0),
    photo_width: size.width,
    photo_height: size.height,
    photo_caption: caption === '' ? null : caption,
  });
  if (!reserved.ok) {
    const failure = (await reserved.json().catch(() => ({}))) as { hint?: string };
    const hint = failure.hint && HINTS.has(failure.hint) ? failure.hint : 'unknown';
    return json({ error: hint }, reserved.status === 401 ? 401 : 400);
  }
  const [row] = (await reserved.json()) as { photo_id: string }[];
  if (!row || !isUuid(row.photo_id)) return json({ error: 'unknown' }, 500);

  try {
    await env.MEDIA.put(photoKey(row.photo_id), clean, {
      httpMetadata: { contentType: 'image/jpeg' },
    });
    if (thumb)
      await env.MEDIA.put(thumbKey(row.photo_id), thumb, {
        httpMetadata: { contentType: 'image/jpeg' },
      });
  } catch {
    await rpc('delete_photo', { photo: row.photo_id });
    return json({ error: 'unknown' }, 502);
  }
  const confirmed = await rpc('confirm_photo_upload', { photo: row.photo_id });
  if (!confirmed.ok) return json({ error: 'unknown' }, 502);

  context.waitUntil(emptyTrash(env.MEDIA, rpc));
  return json({ id: row.photo_id, width: size.width, height: size.height }, 201);
};
