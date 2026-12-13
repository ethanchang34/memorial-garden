import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useServices } from '@/app/services';
import type { Photo } from '@/core/photos';
import { resizePhoto } from '@/lib/resizePhoto';

const key = (memorialId: string) => ['photos', memorialId] as const;

export function usePhotos(memorialId: string) {
  const services = useServices();
  return useQuery({
    queryKey: key(memorialId),
    queryFn: () => (services ? services.photos.list(memorialId) : []),
    enabled: Boolean(services),
  });
}

export function useUploadPhoto(memorialId: string) {
  const services = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, caption }: { file: File; caption: string | null }) => {
      if (!services) throw new Error('Unavailable');
      const { image, thumb } = await resizePhoto(file);
      await services.photos.upload(memorialId, image, caption, thumb);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key(memorialId) }),
  });
}

export function useDeletePhoto(memorialId: string) {
  const services = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (photoId: string) => {
      if (!services) throw new Error('Unavailable');
      return services.photos.remove(photoId);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key(memorialId) }),
  });
}

export function useSetPhotoHidden(memorialId: string) {
  const services = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ photoId, hidden }: { photoId: string; hidden: boolean }) => {
      if (!services) throw new Error('Unavailable');
      return services.photos.setHidden(photoId, hidden);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key(memorialId) }),
  });
}

export function usePhotoUrl(photo: Photo | null, privateCopy: boolean) {
  const services = useServices();
  const photoId = photo?.id ?? null;
  const [made, setMade] = useState<{ id: string; url: string } | null>(null);

  useEffect(() => {
    if (!privateCopy || !services || !photoId) return undefined;
    let created: string | null = null;
    let cancelled = false;
    services.photos.imageUrl(photoId, true).then(
      (value) => {
        created = value;
        if (cancelled) URL.revokeObjectURL(value);
        else setMade({ id: photoId, url: value });
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [photoId, privateCopy, services]);

  if (!photoId) return null;
  if (!privateCopy) return `/api/photos/${photoId}`;
  return made?.id === photoId ? made.url : null;
}
