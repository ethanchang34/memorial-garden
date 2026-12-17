import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useServices } from '@/app/services';
import { Button } from '@/components/ui/button';
import type { Memorial } from '@/core/memorial';
import { useSession } from '@/features/auth/session';
import { useAuthActions } from '@/features/auth/useAuthActions';
import { favoritesKey } from '@/features/browse/useBrowse';
import { cn } from '@/lib/utils';

export function FavoriteButton({ memorial }: { memorial: Memorial }) {
  const { t } = useTranslation();
  const services = useServices();
  const session = useSession();
  const { signIn } = useAuthActions();
  const queryClient = useQueryClient();
  const userId = session.status === 'signed-in' ? session.user.id : null;
  const key = ['favorite', memorial.id, userId] as const;

  const favorite = useQuery({
    queryKey: key,
    queryFn: () => (services ? services.memorials.isFavorite(memorial.id) : false),
    enabled: Boolean(services && userId),
  });

  const toggle = useMutation({
    mutationFn: (next: boolean) => {
      if (!services || !userId) throw new Error('Not signed in');
      return services.memorials.setFavorite(userId, memorial.id, next);
    },
    onMutate: (next) => {
      queryClient.setQueryData(key, next);
    },
    onSuccess: (_, next) => {
      toast(t(next ? 'memorial.favorite.added' : 'memorial.favorite.removed'));
    },
    onError: (_, next) => {
      queryClient.setQueryData(key, !next);
      toast.error(t('memorial.favorite.failed'));
    },
    onSettled: () => {
      if (userId) void queryClient.invalidateQueries({ queryKey: favoritesKey(userId) });
    },
  });

  if (session.status === 'unavailable' || session.status === 'loading') return null;

  const on = Boolean(userId && favorite.data);

  function onClick() {
    if (!userId) {
      toast(t('memorial.favorite.signInPrompt'), {
        action: { label: t('auth.signIn'), onClick: () => void signIn() },
      });
      return;
    }
    if (toggle.isPending) return;
    toggle.mutate(!on);
  }

  return (
    <Button
      variant="secondary"
      size="small"
      aria-pressed={on}
      onClick={onClick}
      disabled={Boolean(userId) && favorite.isPending}
      data-favorite=""
    >
      <span className="relative grid size-5 place-items-center" aria-hidden="true">
        <Heart className={cn('col-start-1 row-start-1', on && 'text-rose')} />
        {on ? (
          <Heart data-heart-on="" className="fill-rose text-rose col-start-1 row-start-1" />
        ) : null}
      </span>
      {t('memorial.favorite.button')}
    </Button>
  );
}
