import { MemoError, memoErrorCode, type MemoRepository, type VoiceMemo } from '@/core/memos';
import type { AppSupabaseClient } from './client';

type MemoRow = {
  id: string;
  memorial_id: string;
  author_id: string;
  duration_ms: number;
  waveform: number[] | null;
  status: string;
  created_at: string;
};

export function createSupabaseMemos(
  client: AppSupabaseClient,
  fetcher: typeof fetch = (...args) => fetch(...args),
): MemoRepository {
  async function token() {
    const { data } = await client.auth.getSession();
    const access = data.session?.access_token;
    if (!access) throw new MemoError('needs_account');
    return access;
  }

  return {
    async list(memorialId) {
      const { data, error } = await client
        .from('voice_memos')
        .select('id, memorial_id, author_id, duration_ms, waveform, status, created_at')
        .eq('memorial_id', memorialId)
        .order('created_at', { ascending: true });
      if (error) throw new MemoError('unknown');
      const rows = data as MemoRow[];
      const ids = [...new Set(rows.map((row) => row.author_id))];
      const names = new Map<string, string>();
      if (ids.length > 0) {
        const { data: found } = await client.rpc('public_display_names', { user_ids: ids });
        for (const row of found ?? []) names.set(row.id, row.display_name);
      }
      return rows.map((row): VoiceMemo => ({
        id: row.id,
        memorialId: row.memorial_id,
        authorId: row.author_id,
        authorName: names.get(row.author_id) ?? null,
        durationMs: row.duration_ms,
        waveform: row.waveform,
        hidden: row.status === 'hidden_by_owner',
        createdAt: row.created_at,
      }));
    },

    async upload(memorialId, recording, durationMs, waveform) {
      const query = new URLSearchParams({
        memorial: memorialId,
        duration: String(Math.round(durationMs)),
      });
      if (waveform) query.set('waveform', waveform.join(','));
      const response = await fetcher(`/api/memos?${query.toString()}`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${await token()}`,
          'content-type': recording.type || 'application/octet-stream',
        },
        body: recording,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new MemoError(memoErrorCode(body.error));
      }
    },

    async remove(memoId) {
      const response = await fetcher(`/api/memos/${memoId}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${await token()}` },
      });
      if (!response.ok) throw new MemoError('unknown');
    },

    async setHidden(memoId, hidden) {
      const { error } = await client.rpc('set_memo_hidden', { memo: memoId, hidden });
      if (error) throw new MemoError('unknown');
    },

    async audioUrl(memoId, privateCopy) {
      const path = `/api/memos/${memoId}`;
      if (!privateCopy) return path;
      const response = await fetcher(path, {
        headers: { authorization: `Bearer ${await token()}` },
      });
      if (!response.ok) throw new MemoError('unknown');
      return URL.createObjectURL(await response.blob());
    },
  };
}
