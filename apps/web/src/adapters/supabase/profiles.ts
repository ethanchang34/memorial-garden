import { ProfileError, type MyProfile, type ProfileRepository } from '@/core/profile';
import type { AppSupabaseClient } from './client';

const MY_PROFILE_COLUMNS =
  'id, display_name, time_zone, locale, is_admin, notify_notes, notify_voice_memos, notify_flower_messages, notify_daily_summary';

type MyProfileRow = {
  id: string;
  display_name: string;
  time_zone: string;
  locale: string;
  is_admin: boolean;
  notify_notes: boolean;
  notify_voice_memos: boolean;
  notify_flower_messages: boolean;
  notify_daily_summary: boolean;
};

function toMyProfile(row: MyProfileRow): MyProfile {
  return {
    id: row.id,
    displayName: row.display_name,
    timeZone: row.time_zone,
    locale: row.locale,
    isAdmin: row.is_admin,
    notifications: {
      notes: row.notify_notes,
      voiceMemos: row.notify_voice_memos,
      flowerMessages: row.notify_flower_messages,
      dailySummary: row.notify_daily_summary,
    },
  };
}

export function createSupabaseProfiles(client: AppSupabaseClient): ProfileRepository {
  return {
    async getMine(userId) {
      const { data, error } = await client
        .from('profiles')
        .select(MY_PROFILE_COLUMNS)
        .eq('id', userId)
        .single();
      if (error) throw error;
      return toMyProfile(data);
    },

    async updateDisplayName(userId, displayName) {
      const { data, error } = await client
        .from('profiles')
        .update({ display_name: displayName })
        .eq('id', userId)
        .select(MY_PROFILE_COLUMNS)
        .single();
      if (error)
        throw new ProfileError(error.hint === 'display_name_rate_limit' ? 'name_limit' : 'unknown');
      return toMyProfile(data);
    },

    async updateNotificationSettings(userId, settings) {
      const columns = {
        ...(settings.notes === undefined ? {} : { notify_notes: settings.notes }),
        ...(settings.voiceMemos === undefined ? {} : { notify_voice_memos: settings.voiceMemos }),
        ...(settings.flowerMessages === undefined
          ? {}
          : { notify_flower_messages: settings.flowerMessages }),
        ...(settings.dailySummary === undefined
          ? {}
          : { notify_daily_summary: settings.dailySummary }),
      };
      const { data, error } = await client
        .from('profiles')
        .update(columns)
        .eq('id', userId)
        .select(MY_PROFILE_COLUMNS)
        .single();
      if (error) throw error;
      return toMyProfile(data);
    },

    async setTimeZone(timeZone) {
      const { data, error } = await client.rpc('set_time_zone', {
        requested_time_zone: timeZone,
      });
      if (error) throw error;
      return data;
    },

    async deleteMyAccount() {
      const { error } = await client.rpc('delete_my_account');
      if (error) throw new ProfileError(error.hint === 'admin' ? 'admin' : 'unknown');
    },
  };
}
