import { Bell, ChevronDown, Flag, Flower2, LogOut, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { unreadCount } from '@/core/notifications';
import { useNotifications } from '@/features/notifications/useNotifications';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { useSession } from './session';
import { GOOGLE_CLIENT_ID } from '@/adapters/google/config';
import { GoogleSignInButton } from './GoogleSignInButton';
import { useAuthActions } from './useAuthActions';

export function AccountMenu() {
  const { t } = useTranslation();
  const session = useSession();
  const { signIn, signOut, pending } = useAuthActions();
  const profile = useMyProfile();
  const notifications = useNotifications();
  const unread = notifications.data ? unreadCount(notifications.data) : 0;

  if (session.status === 'unavailable' || session.status === 'loading') return null;

  if (session.status === 'signed-out' || session.status === 'visitor') {
    if (GOOGLE_CLIENT_ID) return <GoogleSignInButton short />;
    return (
      <Button variant="secondary" size="small" onClick={() => void signIn()} disabled={pending}>
        {t('auth.signIn')}
      </Button>
    );
  }

  const displayName = profile.data?.displayName;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="small"
          className="relative min-w-0 shrink sm:max-w-[16rem]"
          aria-description={unread > 0 ? t('notifications.unread', { count: unread }) : undefined}
        >
          <span className="min-w-0 truncate">{displayName ?? t('auth.account')}</span>
          <ChevronDown aria-hidden="true" />
          {unread > 0 ? (
            <span
              aria-hidden="true"
              data-unread-dot=""
              className="bg-primary ring-background absolute top-1.5 right-1.5 size-2.5 rounded-full ring-2"
            />
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {displayName ? (
          <DropdownMenuLabel>{t('auth.signedInAs', { name: displayName })}</DropdownMenuLabel>
        ) : null}
        <DropdownMenuItem asChild>
          <Link to="/memorials">
            <Flower2 aria-hidden="true" />
            {t('memorial.mine.heading')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/notifications">
            <Bell aria-hidden="true" />
            {t('notifications.heading')}
            {unread > 0 ? (
              <span className="bg-primary text-primary-foreground ml-auto rounded-full px-2 text-xs font-bold">
                {unread}
              </span>
            ) : null}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/settings/profile">
            <UserRound aria-hidden="true" />
            {t('profile.settingsLink')}
          </Link>
        </DropdownMenuItem>
        {profile.data?.isAdmin ? (
          <DropdownMenuItem asChild>
            <Link to="/admin/reports">
              <Flag aria-hidden="true" />
              {t('admin.menuLink')}
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={pending} onSelect={() => void signOut()}>
          <LogOut aria-hidden="true" />
          {t('auth.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
