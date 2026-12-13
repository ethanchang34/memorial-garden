import {
  bearerToken,
  canSeePhoto,
  isUuid,
  json,
  photoKey,
  thumbKey,
  supabaseRpc,
  type MediaEnv,
} from '../../media';
import { emptyTrash } from './trash';

export const onRequestGet: PagesFunction<MediaEnv, 'id'> = async (context) => {
  const { env, params, request } = context;
  const id = params.id;
  if (!isUuid(id) || !env.MEDIA) return new Response('Not found', { status: 404 });
  const token = bearerToken(request);
  if (!(await canSeePhoto(env, id, token))) return new Response('Not found', { status: 404 });
  const small = new URL(request.url).searchParams.get('size') === 'thumb';
  const object =
    (small ? await env.MEDIA.get(thumbKey(id)) : null) ?? (await env.MEDIA.get(photoKey(id)));
  if (!object) return new Response('Not found', { status: 404 });
  return new Response(object.body, {
    headers: {
      'content-type': 'image/jpeg',
      'cache-control': token ? 'private, max-age=300' : 'public, max-age=300',
      'x-content-type-options': 'nosniff',
      etag: object.httpEtag,
    },
  });
};

export const onRequestDelete: PagesFunction<MediaEnv, 'id'> = async (context) => {
  const { env, params, request } = context;
  const id = params.id;
  const token = bearerToken(request);
  const rpc = supabaseRpc(env, token);
  if (!isUuid(id) || !token || !rpc || !env.MEDIA) return json({ error: 'not_found' }, 404);
  const deleted = await rpc('delete_photo', { photo: id });
  if (!deleted.ok) return json({ error: 'not_found' }, 404);
  context.waitUntil(emptyTrash(env.MEDIA, rpc));
  return new Response(null, { status: 204 });
};
