import { useQuery } from '@tanstack/react-query';
import { useServices } from '@/app/services';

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

export function useRecentMemorials(limit: number) {
  const services = useServices();
  return useQuery({
    queryKey: ['memorials', 'recent', limit],
    queryFn: () => (services ? services.memorials.listRecent(limit) : []),
    enabled: Boolean(services),
    staleTime: 60_000,
  });
}
