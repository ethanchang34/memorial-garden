import { Bell } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useDateFormat } from '@/app/useDateFormat';
import { Button } from '@/components/ui/button';
import { summaryParts, unreadCount, type OwnerNotification } from '@/core/notifications';
import { useSession } from '@/features/auth/session';
import { SignInPrompt } from '@/features/auth/SignInPrompt';
import { cn } from '@/lib/utils';
import { useMarkNotificationsRead, useNotifications } from './useNotifications';

export function NotificationsPage() {
  const { t } = useTranslation();
  const session = useSession();

  return (
    <section className="mx-auto flex w-[min(100%-2rem,40rem)] flex-col gap-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{t('notifications.heading')}</h1>
        {session.status === 'signed-in' ? (
          <Button asChild variant="ghost" size="small">
            <Link to="/settings/profile#notifications">{t('notifications.settingsLink')}</Link>
          </Button>
        ) : null}
      </div>
      {session.status === 'signed-in' ? (
        <NotificationList />
      ) : session.status === 'loading' ? null : (
        <SignInPrompt message={t('notifications.signInPrompt')} />
      )}
    </section>
  );
}

function NotificationList() {
  const { t } = useTranslation();
  const notifications = useNotifications();
  const markRead = useMarkNotificationsRead();
  const marked = useRef(false);
  const unread = notifications.data ? unreadCount(notifications.data) : 0;

  useEffect(() => {
    if (marked.current || unread === 0) return;
    marked.current = true;
    markRead.mutate();
  }, [unread, markRead]);

  if (notifications.isPending)
    return <p className="text-muted-foreground">{t('common.loading')}</p>;
  if (notifications.isError) return <p role="alert">{t('notifications.loadFailed')}</p>;
  if (notifications.data.length === 0)
    return (
      <div className="border-border bg-card text-muted-foreground flex flex-col items-center gap-3 rounded-xl border p-8 text-center">
        <Bell aria-hidden="true" className="size-8" />
        <p className="leading-relaxed">{t('notifications.empty')}</p>
      </div>
    );

  return (
    <ul className="flex flex-col gap-2" data-reveal-list="">
      {notifications.data.map((notification) => (
        <li key={notification.id}>
          <NotificationRow notification={notification} />
        </li>
      ))}
    </ul>
  );
}

function NotificationRow({ notification }: { notification: OwnerNotification }) {
  const { t } = useTranslation();
  const format = useDateFormat();
  const values = {
    actor: notification.actorName ?? t('notifications.someone'),
    name: notification.memorialName,
    interpolation: { escapeValue: false },
  };
  const text =
    notification.kind === 'daily_summary' && notification.counts
      ? t('notifications.summary', {
          ...values,
          parts: summaryParts(notification.counts)
            .map((part) => t(`notifications.parts.${part}`, { count: notification.counts![part] }))
            .join(', '),
        })
      : t(`notifications.kinds.${notification.kind}`, values);

  return (
    <Link
      to={`/m/${notification.memorialSlug}`}
      className={cn(
        'border-border focus-visible:outline-ring can-hover:hover:shadow-lift min-h-touch flex flex-col gap-1 rounded-xl border p-4 transition-shadow focus-visible:outline-3 focus-visible:outline-offset-2',
        notification.read ? 'bg-background' : 'bg-card shadow-soft',
      )}
      data-notification={notification.kind}
      data-unread={notification.read ? undefined : ''}
    >
      <span className="leading-relaxed">
        {notification.read ? null : <span className="sr-only">{t('notifications.new')} </span>}
        {text}
      </span>
      <span className="text-muted-foreground text-sm">
        {format.timestamp(notification.createdAt)}
      </span>
    </Link>
  );
}
