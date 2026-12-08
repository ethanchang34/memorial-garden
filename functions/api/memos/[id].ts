import { bearerToken, isMemoKey, isUuid, json, supabaseRpc, type MediaEnv } from '../../media';
import { emptyTrash } from '../photos/trash';

export const onRequestGet: PagesFunction<MediaEnv, 'id'> = async (context) => {
  const { env, params, request } = context;
  const id = params.id;
  const token = bearerToken(request);
  const rpc = supabaseRpc(env, token);
  if (!isUuid(id) || !rpc || !env.MEDIA) return new Response('Not found', { status: 404 });
  const lookup = await rpc('memo_storage_key', { memo: id });
  const key: unknown = lookup.ok ? await lookup.json() : null;
  if (!isMemoKey(key)) return new Response('Not found', { status: 404 });

  const object = await env.MEDIA.get(key, { range: request.headers });
  if (!object) return new Response('Not found', { status: 404 });
  const headers = new Headers({
    'content-type': key.endsWith('.m4a') ? 'audio/mp4' : 'audio/webm',
    'cache-control': token ? 'private, max-age=300' : 'public, max-age=300',
    'accept-ranges': 'bytes',
    'x-content-type-options': 'nosniff',
    etag: object.httpEtag,
  });
  const range = object.range as { offset?: number; length?: number } | undefined;
  if (request.headers.has('range') && range && range.offset !== undefined) {
    const length = range.length ?? object.size - range.offset;
    headers.set(
      'content-range',
      `bytes ${range.offset}-${range.offset + length - 1}/${object.size}`,
    );
    headers.set('content-length', String(length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set('content-length', String(object.size));
  return new Response(object.body, { headers });
};

export const onRequestDelete: PagesFunction<MediaEnv, 'id'> = async (context) => {
  const { env, params, request } = context;
  const id = params.id;
  const token = bearerToken(request);
  const rpc = supabaseRpc(env, token);
  if (!isUuid(id) || !token || !rpc || !env.MEDIA) return json({ error: 'not_found' }, 404);
  const deleted = await rpc('delete_memo', { memo: id });
  if (!deleted.ok) return json({ error: 'not_found' }, 404);
  context.waitUntil(emptyTrash(env.MEDIA, rpc));
  return new Response(null, { status: 204 });
};
