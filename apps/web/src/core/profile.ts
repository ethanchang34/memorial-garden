export type MyProfile = {
  id: string;
  displayName: string;
  timeZone: string;
  locale: string;
  isAdmin: boolean;
};

export interface ProfileRepository {
  getMine(userId: string): Promise<MyProfile>;
  updateDisplayName(userId: string, displayName: string): Promise<MyProfile>;
  setTimeZone(timeZone: string): Promise<string>;
  deleteMyAccount(): Promise<void>;
}

export class ProfileError extends Error {
  constructor(readonly code: 'admin' | 'unknown') {
    super(code);
  }
}
