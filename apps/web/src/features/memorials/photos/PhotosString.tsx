import { ImagePlus } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Memorial } from '@/core/memorial';
import { PHOTO_CAPTION_MAX, PhotoError, photoCaption, type Photo } from '@/core/photos';
import { useSession } from '@/features/auth/session';
import { cn } from '@/lib/utils';
import { KeepsakeString, PaperSlip, type StringItem } from '../objects/KeepsakeString';
import { ReportForm } from '../report/ReportForm';
import { useArrival } from '../objects/useArrival';
import { useGrowFrom } from '../objects/useGrowFrom';
import { useSetStonePhoto } from '../useMemorials';
import { useDeletePhoto, usePhotoUrl, useSetPhotoHidden, useUploadPhoto } from './usePhotos';

const slipFocus =
  'group/slip focus-visible:outline-ring block w-full cursor-pointer rounded-sm text-left focus-visible:outline-3 focus-visible:outline-offset-4';
const slipLift =
  'transition-transform duration-300 ease-out can-hover:group-hover/slip:-translate-y-1.5 can-hover:group-hover/slip:scale-[1.03] group-focus-visible/slip:-translate-y-1.5 group-focus-visible/slip:scale-[1.03] group-active/slip:translate-y-0 group-active/slip:scale-[0.98] motion-reduce:transform-none';

type PhotosStringProps = {
  memorial: Memorial;
  photos: Photo[];
  loading: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: 'left' | 'right';
  title: string;
  onCloseAutoFocus: (event: Event) => void;
};

export function PhotosString({
  memorial,
  photos,
  loading,
  open,
  onOpenChange,
  side,
  title,
  onCloseAutoFocus,
}: PhotosStringProps) {
  const { t } = useTranslation();
  const session = useSession();
  const isOwner = session.status === 'signed-in' && session.user.id === memorial.ownerId;
  const privateCopy = isOwner && memorial.status !== 'published';
  const picker = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<File | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const viewing = photos.find((photo) => photo.id === viewingId) ?? null;
  const photoIds = useMemo(() => photos.map((photo) => photo.id), [photos]);
  const arrival = useArrival(photoIds);
  const grow = useGrowFrom();

  const items: StringItem[] =
    loading || photos.length === 0
      ? [
          {
            key: 'empty',
            node: (
              <PaperSlip className="pb-3">
                <span
                  aria-hidden="true"
                  className="bg-muted block aspect-[4/3] w-full rounded-[2px]"
                />
                <p className="text-muted-foreground text-center">
                  {loading
                    ? t('common.loading')
                    : isOwner
                      ? t('memorial.objects.photos.ownerEmpty')
                      : t('memorial.objects.photos.empty')}
                </p>
              </PaperSlip>
            ),
          },
        ]
      : photos.map((photo) => ({
          key: photo.id,
          arriving: photo.id === arrival.arrived,
          node: (
            <button
              type="button"
              className={slipFocus}
              onClick={(event) => {
                grow.remember(event.currentTarget);
                setViewingId(photo.id);
              }}
              data-photo={photo.id}
              aria-label={
                photo.caption
                  ? t('memorial.photos.photoOf', { caption: photo.caption })
                  : t('memorial.photos.untitled')
              }
            >
              <PaperSlip className={cn(slipLift, 'gap-2 pb-3', photo.hidden && 'opacity-75')}>
                <PhotoImage
                  photo={photo}
                  privateCopy={privateCopy || photo.hidden}
                  className="aspect-[4/3] w-full rounded-[2px] object-cover"
                />
                {photo.caption ? (
                  <span className="font-display line-clamp-2 text-center leading-snug">
                    {photo.caption}
                  </span>
                ) : null}
                {photo.hidden ? (
                  <span className="bg-muted text-foreground self-start rounded-full px-2 py-0.5 text-xs">
                    {t('memorial.photos.hiddenLabel')}
                  </span>
                ) : null}
              </PaperSlip>
            </button>
          ),
        }));

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (file) setChosen(file);
  }

  return (
    <KeepsakeString
      open={open}
      onOpenChange={onOpenChange}
      kind="photos"
      side={side}
      title={title}
      items={items}
      onCloseAutoFocus={onCloseAutoFocus}
      showPager={photos.length > 0}
      action={
        isOwner ? (
          <>
            <Button size="small" onClick={() => picker.current?.click()}>
              <ImagePlus className="size-4" aria-hidden="true" />
              {t('memorial.photos.add')}
            </Button>
            <input
              ref={picker}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-label={t('memorial.photos.choose')}
              onChange={onPick}
              data-photo-picker=""
            />
          </>
        ) : null
      }
    >
      <AddPhotoDialog
        memorial={memorial}
        file={chosen}
        onAdded={arrival.expect}
        onDone={() => setChosen(null)}
      />
      <PhotoViewer
        memorial={memorial}
        photo={viewing}
        isOwner={isOwner}
        privateCopy={privateCopy}
        contentRef={grow.contentRef}
        onClose={() => grow.close(() => setViewingId(null))}
      />
    </KeepsakeString>
  );
}

function PhotoImage({
  photo,
  privateCopy,
  className,
  alt = '',
}: {
  photo: Photo;
  privateCopy: boolean;
  className?: string;
  alt?: string;
}) {
  const src = usePhotoUrl(photo, privateCopy);
  if (!src) return <span aria-hidden="true" className={cn('bg-muted block', className)} />;
  return (
    <img
      src={src}
      alt={alt}
      width={photo.width}
      height={photo.height}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={className}
    />
  );
}

function AddPhotoDialog({
  memorial,
  file,
  onAdded,
  onDone,
}: {
  memorial: Memorial;
  file: File | null;
  onAdded: () => void;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const upload = useUploadPhoto(memorial.id);
  const captionId = useId();
  const helpId = useId();
  const [caption, setCaption] = useState('');
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  function close() {
    setCaption('');
    onDone();
  }

  function submit() {
    if (!file) return;
    upload.mutate(
      { file, caption: photoCaption(caption) },
      {
        onSuccess: () => {
          onAdded();
          toast(t('memorial.photos.added'));
          close();
        },
        onError: (error) =>
          toast.error(
            t(`memorial.photos.errors.${error instanceof PhotoError ? error.code : 'invalid'}`),
          ),
      },
    );
  }

  return (
    <Dialog open={file !== null} onOpenChange={(next) => (next ? undefined : close())}>
      <DialogContent aria-describedby={undefined} data-keep-open="">
        <DialogHeader>
          <DialogTitle>{t('memorial.photos.add')}</DialogTitle>
        </DialogHeader>
        {preview ? (
          <img
            src={preview}
            alt={t('memorial.photos.preview')}
            className="max-h-72 w-full rounded-md object-contain"
          />
        ) : null}
        <div className="flex flex-col gap-2">
          <Label htmlFor={captionId}>{t('memorial.photos.caption')}</Label>
          <Input
            id={captionId}
            maxLength={PHOTO_CAPTION_MAX}
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            aria-describedby={helpId}
          />
          <p id={helpId} className="text-muted-foreground text-sm">
            {t('memorial.photos.captionHelp', { max: PHOTO_CAPTION_MAX })}
          </p>
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={upload.isPending}>
            {upload.isPending ? t('memorial.photos.uploading') : t('memorial.photos.upload')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PhotoViewer({
  memorial,
  photo,
  isOwner,
  privateCopy,
  contentRef,
  onClose,
}: {
  memorial: Memorial;
  photo: Photo | null;
  isOwner: boolean;
  privateCopy: boolean;
  contentRef?: (element: HTMLElement | null) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const remove = useDeletePhoto(memorial.id);
  const hide = useSetPhotoHidden(memorial.id);
  const place = useSetStonePhoto(memorial);
  const [confirming, setConfirming] = useState(false);
  const [reporting, setReporting] = useState(false);

  return (
    <Dialog
      open={photo !== null}
      onOpenChange={(next) => {
        if (!next) {
          setConfirming(false);
          setReporting(false);
          onClose();
        }
      }}
    >
      {photo ? (
        <DialogContent ref={contentRef} className="max-w-3xl" data-keep-open="">
          <DialogHeader>
            <DialogTitle>{photo.caption ?? t('memorial.photos.untitled')}</DialogTitle>
            <DialogDescription className="sr-only">
              {t('memorial.photos.untitled')}
            </DialogDescription>
          </DialogHeader>
          <PhotoImage
            photo={photo}
            privateCopy={privateCopy || photo.hidden}
            alt={photo.caption ?? t('memorial.photos.untitled')}
            className="max-h-[70svh] w-full rounded-md object-contain"
          />
          {!isOwner && reporting ? (
            <ReportForm target="photo" targetId={photo.id} onDone={() => setReporting(false)} />
          ) : null}
          {!isOwner && !reporting ? (
            <DialogFooter>
              <Button variant="ghost" size="small" onClick={() => setReporting(true)}>
                {t('memorial.report.button')}
              </Button>
            </DialogFooter>
          ) : null}
          {isOwner ? (
            <DialogFooter>
              {confirming ? (
                <>
                  <p className="mr-auto self-center">{t('memorial.photos.deleteConfirm')}</p>
                  <Button variant="ghost" onClick={() => setConfirming(false)}>
                    {t('memorial.photos.deleteKeep')}
                  </Button>
                  <Button
                    variant="destructive"
                    disabled={remove.isPending}
                    onClick={() =>
                      remove.mutate(photo.id, {
                        onSuccess: () => {
                          toast(t('memorial.photos.deleted'));
                          setConfirming(false);
                          onClose();
                        },
                        onError: () => toast.error(t('memorial.photos.failed')),
                      })
                    }
                  >
                    {t('memorial.photos.delete')}
                  </Button>
                </>
              ) : (
                <>
                  {!photo.hidden ? (
                    <Button
                      variant="secondary"
                      disabled={place.isPending}
                      data-place-photo=""
                      onClick={() => {
                        const placed = memorial.stonePhotoId === photo.id;
                        place.mutate(placed ? null : photo.id, {
                          onSuccess: () =>
                            toast(
                              t(placed ? 'memorial.photos.takenBack' : 'memorial.photos.placed'),
                            ),
                          onError: () => toast.error(t('memorial.photos.failed')),
                        });
                      }}
                    >
                      {memorial.stonePhotoId === photo.id
                        ? t('memorial.photos.takeBack')
                        : t('memorial.photos.place')}
                    </Button>
                  ) : null}
                  <Button
                    variant="secondary"
                    disabled={hide.isPending}
                    onClick={() =>
                      hide.mutate(
                        { photoId: photo.id, hidden: !photo.hidden },
                        {
                          onSuccess: () =>
                            toast(
                              photo.hidden
                                ? t('memorial.photos.shown')
                                : t('memorial.photos.hidden'),
                            ),
                          onError: () => toast.error(t('memorial.photos.failed')),
                        },
                      )
                    }
                  >
                    {photo.hidden ? t('memorial.photos.show') : t('memorial.photos.hide')}
                  </Button>
                  <Button variant="outline" onClick={() => setConfirming(true)}>
                    {t('memorial.photos.delete')}
                  </Button>
                </>
              )}
            </DialogFooter>
          ) : null}
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
