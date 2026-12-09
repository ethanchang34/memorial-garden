import { useQuery } from '@tanstack/react-query';
import { useServices } from '@/app/services';
import { useSession } from '@/features/auth/session';

export const favoritesKey = (userId: string) => ['memorials', 'favorites', userId] as const;

export function useMemorialSearch(query: string | null) {
  const services = useServices();
  return useQuery({
    queryKey: ['memorials', 'search', query],
    queryFn: () => (services && query ? services.memorials.search(query) : []),
    enabled: Boolean(services && query),
    staleTime: 30_000,
  });
}

export function useRecentlyTended(limit: number) {
  const services = useServices();
  return useQuery({
    queryKey: ['memorials', 'tended', limit],
    queryFn: () => (services ? services.memorials.listRecentlyTended(limit) : []),
    enabled: Boolean(services),
    staleTime: 5 * 60_000,
  });
}

export function useGardensNeedingLove(limit: number) {
  const services = useServices();
  return useQuery({
    queryKey: ['memorials', 'love', limit],
    queryFn: () => (services ? services.memorials.listNeedingLove(limit) : []),
    enabled: Boolean(services),
    staleTime: 10 * 60_000,
  });
}

export function useFavorites() {
  const services = useServices();
  const session = useSession();
  const userId = session.status === 'signed-in' ? session.user.id : null;
  return useQuery({
    queryKey: favoritesKey(userId ?? 'none'),
    queryFn: () => (services ? services.memorials.listFavorites() : []),
    enabled: Boolean(services && userId),
  });
}
