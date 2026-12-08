import {
  bearerToken,
  isUuid,
  json,
  MEMO_MAX_BYTES,
  memoType,
  parseWaveform,
  supabaseRpc,
  type MediaEnv,
} from '../../media';
import { emptyTrash } from '../photos/trash';

const HINTS = new Set([
  'memo_needs_account',
  'memo_invalid',
  'memo_too_large',
  'memo_too_long',
  'memo_limit',
  'memo_memorial_limit',
  'memo_daily_limit',
  'storage_full',
]);

export const onRequestPost: PagesFunction<MediaEnv> = async (context) => {
  const { request, env } = context;
  const token = bearerToken(request);
  const rpc = supabaseRpc(env, token);
  if (!token || !rpc || !env.MEDIA) return json({ error: 'unavailable' }, token ? 503 : 401);

  const url = new URL(request.url);
  const memorial = url.searchParams.get('memorial');
  const duration = Number(url.searchParams.get('duration'));
  if (!isUuid(memorial) || !Number.isInteger(duration)) return json({ error: 'memo_invalid' }, 400);
  if (Number(request.headers.get('content-length') ?? '0') > MEMO_MAX_BYTES)
    return json({ error: 'memo_too_large' }, 413);

  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MEMO_MAX_BYTES) return json({ error: 'memo_too_large' }, 413);
  const type = memoType(bytes);
  if (!type) return json({ error: 'memo_invalid' }, 400);

  const reserved = await rpc('reserve_memo_upload', {
    target_memorial: memorial,
    memo_bytes: bytes.length,
    memo_duration_ms: duration,
    memo_type: type,
  });
  if (!reserved.ok) {
    const failure = (await reserved.json().catch(() => ({}))) as { hint?: string };
    const hint = failure.hint && HINTS.has(failure.hint) ? failure.hint : 'unknown';
    return json({ error: hint }, reserved.status === 401 ? 401 : 400);
  }
  const [row] = (await reserved.json()) as { memo_id: string; storage_key: string }[];
  if (!row || !isUuid(row.memo_id)) return json({ error: 'unknown' }, 500);
  const key = `memos/${row.memo_id}.${type === 'audio/mp4' ? 'm4a' : 'webm'}`;

  try {
    await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: type } });
  } catch {
    await rpc('delete_memo', { memo: row.memo_id });
    return json({ error: 'unknown' }, 502);
  }
  const waveform = parseWaveform(url.searchParams.get('waveform'));
  if (waveform) await rpc('set_memo_waveform', { memo: row.memo_id, bars: waveform });
  const confirmed = await rpc('confirm_memo_upload', { memo: row.memo_id });
  if (!confirmed.ok) return json({ error: 'unknown' }, 502);

  context.waitUntil(emptyTrash(env.MEDIA, rpc));
  return json({ id: row.memo_id }, 201);
};
