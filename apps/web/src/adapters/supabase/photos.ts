import { PhotoError, photoErrorCode, type Photo, type PhotoRepository } from '@/core/photos';
import type { AppSupabaseClient } from './client';

type PhotoRow = {
  id: string;
  memorial_id: string;
  caption: string | null;
  width: number;
  height: number;
  status: string;
  created_at: string;
};

const COLUMNS = 'id, memorial_id, caption, width, height, status, created_at';

function toPhoto(row: PhotoRow): Photo {
  return {
    id: row.id,
    memorialId: row.memorial_id,
    caption: row.caption,
    width: row.width,
    height: row.height,
    hidden: row.status === 'hidden',
    createdAt: row.created_at,
  };
}

export function createSupabasePhotos(
  client: AppSupabaseClient,
  fetcher: typeof fetch = (...args) => fetch(...args),
): PhotoRepository {
  async function token() {
    const { data } = await client.auth.getSession();
    const access = data.session?.access_token;
    if (!access) throw new PhotoError('needs_account');
    return access;
  }

  return {
    async list(memorialId) {
      const { data, error } = await client
        .from('memorial_photos')
        .select(COLUMNS)
        .eq('memorial_id', memorialId)
        .order('created_at', { ascending: true });
      if (error) throw new PhotoError('unknown');
      return (data as PhotoRow[]).map(toPhoto);
    },

    async upload(memorialId, image, caption, thumb) {
      const query = new URLSearchParams({ memorial: memorialId });
      if (caption) query.set('caption', caption);
      let body: Blob | FormData = image;
      const headers: Record<string, string> = { authorization: `Bearer ${await token()}` };
      if (thumb) {
        body = new FormData();
        body.append('photo', image, 'photo.jpg');
        body.append('thumb', thumb, 'thumb.jpg');
      } else headers['content-type'] = 'image/jpeg';
      const response = await fetcher(`/api/photos?${query.toString()}`, {
        method: 'POST',
        headers,
        body,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new PhotoError(photoErrorCode(body.error));
      }
    },

    async remove(photoId) {
      const response = await fetcher(`/api/photos/${photoId}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${await token()}` },
      });
      if (!response.ok) throw new PhotoError('unknown');
    },

    async setHidden(photoId, hidden) {
      const { error } = await client.rpc('set_photo_hidden', { photo: photoId, hidden });
      if (error) throw new PhotoError('unknown');
    },

    thumbUrl(photoId) {
      return `/api/photos/${photoId}?size=thumb`;
    },

    async imageUrl(photoId, privateCopy) {
      const path = `/api/photos/${photoId}`;
      if (!privateCopy) return path;
      const response = await fetcher(path, {
        headers: { authorization: `Bearer ${await token()}` },
      });
      if (!response.ok) throw new PhotoError('unknown');
      return URL.createObjectURL(await response.blob());
    },
  };
}
