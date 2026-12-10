import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServices } from '@/app/services';
import type { NotificationSettings } from '@/core/notifications';
import { useSession } from '@/features/auth/session';
import { myProfileQueryKey } from '@/features/profile/useMyProfile';

const notificationsKey = (userId: string) => ['notifications', userId] as const;

function useSignedInUser() {
  const session = useSession();
  return session.status === 'signed-in' ? session.user.id : null;
}

export function useNotifications() {
  const services = useServices();
  const userId = useSignedInUser();
  return useQuery({
    queryKey: notificationsKey(userId ?? 'none'),
    queryFn: () => (services ? services.notifications.list() : []),
    enabled: Boolean(services && userId),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useMarkNotificationsRead() {
  const services = useServices();
  const userId = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => (services ? services.notifications.markAllRead() : Promise.resolve()),
    onSettled: () =>
      userId ? queryClient.invalidateQueries({ queryKey: notificationsKey(userId) }) : undefined,
  });
}

export function useUpdateNotificationSettings() {
  const services = useServices();
  const userId = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (settings: Partial<NotificationSettings>) => {
      if (!services || !userId) throw new Error('Not signed in');
      return services.profiles.updateNotificationSettings(userId, settings);
    },
    onSuccess: (profile) => queryClient.setQueryData(myProfileQueryKey(profile.id), profile),
  });
}
