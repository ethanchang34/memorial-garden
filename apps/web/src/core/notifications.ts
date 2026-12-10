export type NotificationKind = 'note' | 'voice_memo' | 'flower_message' | 'daily_summary';

export type GestureCounts = {
  candles: number;
  flowers: number;
  incense: number;
  cleanings: number;
};

export type OwnerNotification = {
  id: string;
  kind: NotificationKind;
  memorialSlug: string;
  memorialName: string;
  actorName: string | null;
  counts: GestureCounts | null;
  createdAt: string;
  read: boolean;
};

export type NotificationSettings = {
  notes: boolean;
  voiceMemos: boolean;
  flowerMessages: boolean;
  dailySummary: boolean;
};

export const NOTIFICATION_SETTING_KEYS = [
  'notes',
  'voiceMemos',
  'flowerMessages',
  'dailySummary',
] as const satisfies readonly (keyof NotificationSettings)[];

export interface NotificationRepository {
  list(): Promise<OwnerNotification[]>;
  markAllRead(): Promise<void>;
}

export function unreadCount(notifications: readonly OwnerNotification[]): number {
  return notifications.filter((notification) => !notification.read).length;
}

export function summaryParts(counts: GestureCounts): (keyof GestureCounts)[] {
  return (['candles', 'flowers', 'incense', 'cleanings'] as const).filter((key) => counts[key] > 0);
}
