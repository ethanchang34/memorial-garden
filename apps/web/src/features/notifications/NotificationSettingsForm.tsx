import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { NOTIFICATION_SETTING_KEYS, type NotificationSettings } from '@/core/notifications';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { cn } from '@/lib/utils';
import { useUpdateNotificationSettings } from './useNotifications';

export function NotificationSettingsForm() {
  const { t } = useTranslation();
  const profile = useMyProfile();
  const update = useUpdateNotificationSettings();

  if (!profile.data) return null;
  const settings = profile.data.notifications;

  function toggle(key: keyof NotificationSettings) {
    update.mutate(
      { [key]: !settings[key] },
      { onError: () => toast.error(t('notifications.settings.saveFailed')) },
    );
  }

  return (
    <section
      id="notifications"
      aria-labelledby="notification-settings-heading"
      className="border-border bg-card shadow-soft flex scroll-mt-24 flex-col gap-4 rounded-xl border p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="notification-settings-heading" className="text-xl">
          {t('notifications.settings.heading')}
        </h2>
        <p className="text-muted-foreground leading-relaxed">{t('notifications.settings.intro')}</p>
      </div>
      <div className="flex flex-col">
        {NOTIFICATION_SETTING_KEYS.map((key) => (
          <label
            key={key}
            className="min-h-touch border-border flex cursor-pointer items-center justify-between gap-4 border-t py-3 first:border-t-0"
          >
            <span className="flex flex-col">
              <span className="font-bold">{t(`notifications.settings.${key}.label`)}</span>
              <span className="text-muted-foreground text-sm">
                {t(`notifications.settings.${key}.help`)}
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="peer sr-only"
              checked={settings[key]}
              disabled={update.isPending}
              onChange={() => toggle(key)}
              data-setting={key}
            />
            <span
              aria-hidden="true"
              className={cn(
                'peer-focus-visible:outline-ring relative h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2',
                settings[key] ? 'bg-primary' : 'bg-muted border-border border',
              )}
            >
              <span
                className={cn(
                  'bg-card shadow-soft absolute top-1 size-5 rounded-full transition-[left] motion-reduce:transition-none',
                  settings[key] ? 'left-6' : 'left-1',
                )}
              />
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
