import type { DatePrecision, MemorialInput } from '@memorial-garden/shared';
import {
  MemorialError,
  type Companion,
  type Memorial,
  type MemorialRepository,
  type MemorialStatus,
  knownCompanion,
  knownStoneCarving,
  knownStoneShape,
  type MemorialLook,
} from '@/core/memorial';
import type { AppSupabaseClient } from './client';

const COLUMNS =
  'id, slug, owner_id, full_name, born_date, born_precision, died_date, died_precision, epitaph, life_story, status, stone_photo_id, companion, stone_shape, stone_carving, deleted_at';

type MemorialRow = {
  id: string;
  slug: string;
  owner_id: string | null;
  full_name: string;
  born_date: string | null;
  born_precision: DatePrecision | null;
  died_date: string;
  died_precision: DatePrecision;
  epitaph: string | null;
  life_story: string | null;
  status: MemorialStatus;
  stone_photo_id: string | null;
  companion: Companion;
  stone_shape: string;
  stone_carving: string;
  deleted_at: string | null;
};

function toMemorial(row: MemorialRow): Memorial {
  return {
    id: row.id,
    slug: row.slug,
    ownerId: row.owner_id,
    fullName: row.full_name,
    born:
      row.born_date && row.born_precision
        ? { date: row.born_date, precision: row.born_precision }
        : null,
    died: { date: row.died_date, precision: row.died_precision },
    epitaph: row.epitaph,
    lifeStory: row.life_story,
    status: row.status,
    stonePhotoId: row.stone_photo_id,
    companion: knownCompanion(row.companion),
    stoneShape: knownStoneShape(row.stone_shape),
    stoneCarving: knownStoneCarving(row.stone_carving),
    deletedAt: row.deleted_at ?? null,
  };
}

function toColumns(input: MemorialInput) {
  return {
    full_name: input.fullName,
    born_date: input.born?.date ?? null,
    born_precision: input.born?.precision ?? null,
    died_date: input.died.date,
    died_precision: input.died.precision,
    epitaph: input.epitaph,
  };
}

function toError(error: { hint?: string | null }): MemorialError {
  if (error.hint === 'draft_limit') return new MemorialError('draft_limit');
  if (error.hint === 'sharing_closed') return new MemorialError('sharing_closed');
  if (error.hint === 'not_a_draft') return new MemorialError('not_a_draft');
  if (error.hint === 'name_mismatch') return new MemorialError('name_mismatch');
  return new MemorialError('unknown');
}

const CHECKOUT_ORIGIN = 'https://checkout.stripe.com/';

function checkoutError(code: unknown): MemorialError {
  if (code === 'sharing_closed' || code === 'not_a_draft' || code === 'needs_account')
    return new MemorialError(code);
  return new MemorialError('unknown');
}

export function createSupabaseMemorials(
  client: AppSupabaseClient,
  fetcher: typeof fetch = (...args) => fetch(...args),
): MemorialRepository {
  return {
    async create(ownerId, input) {
      const { data, error } = await client
        .from('memorials')
        .insert({ owner_id: ownerId, ...toColumns(input) })
        .select(COLUMNS)
        .single();
      if (error) throw toError(error);
      return toMemorial(data);
    },

    async update(id, input, look: MemorialLook = {}) {
      const extra = {
        ...(look.companion ? { companion: look.companion } : {}),
        ...(look.stoneShape ? { stone_shape: look.stoneShape } : {}),
        ...(look.stoneCarving ? { stone_carving: look.stoneCarving } : {}),
      };
      const { data, error } = await client
        .from('memorials')
        .update({ ...toColumns(input), ...extra })
        .eq('id', id)
        .select(COLUMNS)
        .single();
      if (error) throw toError(error);
      return toMemorial(data);
    },

    async updateLifeStory(id, story) {
      const { data, error } = await client
        .from('memorials')
        .update({ life_story: story })
        .eq('id', id)
        .select(COLUMNS)
        .single();
      if (error) throw toError(error);
      return toMemorial(data);
    },

    async getBySlug(slug) {
      const { data, error } = await client
        .from('memorials')
        .select(COLUMNS)
        .eq('slug', slug)
        .limit(1);
      if (error) throw toError(error);
      return data[0] ? toMemorial(data[0]) : null;
    },

    async listMine(ownerId) {
      const { data, error } = await client
        .from('memorials')
        .select(COLUMNS)
        .eq('owner_id', ownerId)
        .order('created_at', { ascending: false });
      if (error) throw toError(error);
      return data.map(toMemorial);
    },

    async publish(id) {
      const { data, error } = await client.rpc('publish_memorial', { memorial_id: id });
      if (error) throw toError(error);
      return data;
    },

    async startShareCheckout(id) {
      const { data } = await client.auth.getSession();
      const access = data.session?.access_token;
      if (!access) throw new MemorialError('needs_account');
      const response = await fetcher('/api/share/checkout', {
        method: 'POST',
        headers: { authorization: `Bearer ${access}`, 'content-type': 'application/json' },
        body: JSON.stringify({ memorialId: id }),
      });
      const body = (await response.json().catch(() => ({}))) as { url?: unknown; error?: unknown };
      if (response.ok && typeof body.url === 'string' && body.url.startsWith(CHECKOUT_ORIGIN))
        return body.url;
      throw checkoutError(body.error);
    },

    async setResting(id, resting) {
      const { error } = await client.rpc('set_memorial_resting', { memorial_id: id, resting });
      if (error) throw toError(error);
    },

    async isResting(slug) {
      const { data, error } = await client.rpc('memorial_is_resting', { slug });
      if (error) throw toError(error);
      return data === true;
    },

    async deleteResting(id, confirmName) {
      const { error } = await client.rpc('delete_resting_garden', {
        memorial_id: id,
        confirm_name: confirmName,
      });
      if (error) throw toError(error);
    },

    async restoreDeleted(id) {
      const { error } = await client.rpc('restore_deleted_garden', { memorial_id: id });
      if (error) throw toError(error);
    },

    async deleteDraft(id) {
      const { error } = await client.rpc('delete_draft', { memorial_id: id });
      if (error) throw toError(error);
    },

    async search(query) {
      const { data, error } = await client.rpc('search_memorials', { query }).select(COLUMNS);
      if (error) throw toError(error);
      return (data as MemorialRow[]).map(toMemorial);
    },

    async listNeedingLove(limit) {
      const { data, error } = await client
        .rpc('gardens_needing_love', { max_items: limit })
        .select(COLUMNS);
      if (error) throw toError(error);
      return (data as MemorialRow[]).map(toMemorial);
    },

    async listFavorites() {
      const { data, error } = await client.rpc('my_favorites').select(COLUMNS);
      if (error) throw toError(error);
      return (data as MemorialRow[]).map(toMemorial);
    },

    async isFavorite(memorialId) {
      const { data, error } = await client
        .from('favorites')
        .select('memorial_id')
        .eq('memorial_id', memorialId)
        .limit(1);
      if (error) throw toError(error);
      return data.length > 0;
    },

    async setStonePhoto(memorialId, photoId) {
      const { error } = await client.rpc('set_stone_photo', {
        target_memorial: memorialId,
        photo: photoId,
      });
      if (error) throw toError(error);
    },

    async setFavorite(userId, memorialId, favorite) {
      const { error } = favorite
        ? await client.from('favorites').insert({ user_id: userId, memorial_id: memorialId })
        : await client.from('favorites').delete().eq('memorial_id', memorialId);
      if (error && error.code === '23505') return;
      if (error) throw toError(error);
    },
  };
}
