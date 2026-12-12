import type { NotificationSettings } from './notifications';

export type MyProfile = {
  id: string;
  displayName: string;
  timeZone: string;
  locale: string;
  isAdmin: boolean;
  notifications: NotificationSettings;
};

export interface ProfileRepository {
  getMine(userId: string): Promise<MyProfile>;
  updateDisplayName(userId: string, displayName: string): Promise<MyProfile>;
  setTimeZone(timeZone: string): Promise<string>;
  updateNotificationSettings(
    userId: string,
    settings: Partial<NotificationSettings>,
  ): Promise<MyProfile>;
  deleteMyAccount(): Promise<void>;
}

export class ProfileError extends Error {
  constructor(readonly code: 'admin' | 'name_limit' | 'unknown') {
    super(code);
  }
}
