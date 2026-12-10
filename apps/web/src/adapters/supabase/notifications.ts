import type {
  GestureCounts,
  NotificationKind,
  NotificationRepository,
  OwnerNotification,
} from '@/core/notifications';
import type { AppSupabaseClient } from './client';

type NotificationRow = {
  id: string;
  kind: NotificationKind;
  memorial_slug: string;
  memorial_name: string;
  actor_name: string | null;
  counts: GestureCounts | null;
  created_at: string;
  read_at: string | null;
};

export function createSupabaseNotifications(client: AppSupabaseClient): NotificationRepository {
  return {
    async list() {
      const { data, error } = await client.rpc('my_notifications');
      if (error) throw error;
      return (data as NotificationRow[]).map((row): OwnerNotification => ({
        id: row.id,
        kind: row.kind,
        memorialSlug: row.memorial_slug,
        memorialName: row.memorial_name,
        actorName: row.actor_name,
        counts: row.counts,
        createdAt: row.created_at,
        read: row.read_at !== null,
      }));
    },

    async markAllRead() {
      const { error } = await client.rpc('mark_notifications_read');
      if (error) throw error;
    },
  };
}
