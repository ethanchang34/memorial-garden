import { describe, expect, it } from 'vitest';
import { summaryParts, unreadCount, type OwnerNotification } from './notifications';

const base: OwnerNotification = {
  id: '1',
  kind: 'note',
  memorialSlug: 'rosa',
  memorialName: 'Rosa',
  actorName: 'Maria L.',
  counts: null,
  createdAt: '2026-12-09T10:00:00Z',
  read: false,
};

describe('notifications', () => {
  it('counts unread notifications', () => {
    expect(unreadCount([base, { ...base, id: '2', read: true }, { ...base, id: '3' }])).toBe(2);
  });

  it('lists only the gestures that happened', () => {
    expect(summaryParts({ candles: 3, flowers: 0, incense: 1, cleanings: 0 })).toEqual([
      'candles',
      'incense',
    ]);
  });
});
