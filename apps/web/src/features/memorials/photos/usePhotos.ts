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
      const image = await resizePhoto(file);
      await services.photos.upload(memorialId, image, caption);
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

export function usePhotoUrl(photo: Photo, privateCopy: boolean) {
  const services = useServices();
  const [url, setUrl] = useState<string | null>(privateCopy ? null : `/api/photos/${photo.id}`);

  useEffect(() => {
    if (!privateCopy || !services) return undefined;
    let made: string | null = null;
    let cancelled = false;
    services.photos.imageUrl(photo.id, true).then(
      (value) => {
        made = value;
        if (cancelled) URL.revokeObjectURL(value);
        else setUrl(value);
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [photo.id, privateCopy, services]);

  return privateCopy ? url : `/api/photos/${photo.id}`;
}
