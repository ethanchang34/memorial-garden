import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fadeOutOnUnmount } from '@/lib/fadeOutOnClose';
import { Link, useParams, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { useDateFormat } from '@/app/useDateFormat';
import { useGardenPage } from '@/features/garden/useGardenPage';
import { useGardenStates } from '@/features/garden/useGardenStates';
import { Button } from '@/components/ui/button';
import type { HoldState } from '@/components/ui/hold-button';
import { NO_CANDLES } from '@/core/candles';
import { NO_FLOWERS } from '@/core/flowers';
import { NO_INCENSE } from '@/core/incense';
import { eraseDate, MemorialError, type Memorial } from '@/core/memorial';
import { visibleCount } from '@/core/notes';
import { companionSound } from '@/core/sound';
import { UNKNOWN_STONE } from '@/core/stone';
import { grimeLevel } from '@/core/weathering';
import { useSession } from '@/features/auth/session';
import { CLUSTER_CENTER } from '@/features/garden/candleSlots';
import { nextVase } from '@/features/garden/flowers';
import { INCENSE_AREA } from '@/features/garden/incense';
import { GardenScene, type SceneOverlay } from '@/features/garden/GardenScene';
import { STONE } from '@/features/garden/moss';
import { cardBounds, cardSize } from '@/features/garden/stonePhoto';
import { companionBox } from '@/features/garden/companion';
import { PetCompanion } from './companion/PetCompanion';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';
import { playSound, useGardenSound } from '@/features/sound/sound';
import { LightCandle } from './candles/LightCandle';
import { useCandles, useLightCandle } from './candles/useCandles';
import { PlaceFlower } from './flowers/PlaceFlower';
import { useFlowers, usePlaceFlower } from './flowers/useFlowers';
import { LightIncense } from './incense/LightIncense';
import { useIncense, useLightIncense } from './incense/useIncense';
import { useNotes } from './notes/useNotes';
import { useMemos } from './memos/useMemos';
import { PhotoViewer } from './photos/PhotosString';
import { StonePhotoButton } from './photos/StonePhotoButton';
import { usePhotos, usePhotoUrl } from './photos/usePhotos';
import { FavoriteButton } from './FavoriteButton';
import { ReportGarden } from './report/ReportGarden';
import { ShareMemorial } from './ShareMemorial';
import { CleanStone } from './stone/CleanStone';
import { useCleanStone, useStone } from './stone/useStone';
import { MemorialObjects } from './objects/MemorialObjects';
import { RestingPage } from './RestingPage';
import {
  useMemorial,
  useMemorialResting,
  useRestoreDeleted,
  useRefreshMemorial,
  useSetResting,
  useShareMemorial,
} from './useMemorials';

export function MemorialPage() {
  const { slug = '' } = useParams();
  const { t } = useTranslation();
  const memorial = useMemorial(slug);

  if (memorial.isPending) return <GardenSkeleton label={t('common.loading')} />;
  if (memorial.isError)
    return (
      <p role="alert" className="mx-auto w-[min(100%-2rem,40rem)] py-10">
        {t('memorial.page.loadFailed')}
      </p>
    );
  if (!memorial.data) return <MissingMemorial slug={slug} />;
  return <MemorialView memorial={memorial.data} />;
}

function MissingMemorial({ slug }: { slug: string }) {
  const resting = useMemorialResting(slug, true);
  if (resting.isPending) return null;
  return resting.data ? <RestingPage /> : <NotFoundPage />;
}

const PAYMENT_POLL_MS = 1500;
const PAYMENT_POLLS = 20;

function MemorialView({ memorial }: { memorial: Memorial }) {
  useGardenPage();
  const gardenFrame = useRef<HTMLElement>(null);
  useGardenStates(gardenFrame);
  const { t } = useTranslation();
  const format = useDateFormat();
  const session = useSession();
  const publish = useShareMemorial(memorial.slug);
  const resting = useSetResting(memorial.slug);
  const restoreGarden = useRestoreDeleted(memorial.slug);
  const refreshMemorial = useRefreshMemorial(memorial.slug);
  const [searchParams, setSearchParams] = useSearchParams();
  const [leavingForCheckout, setLeavingForCheckout] = useState(false);
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) setLeavingForCheckout(false);
    };
    window.addEventListener('pageshow', restored);
    return () => window.removeEventListener('pageshow', restored);
  }, []);
  useGardenSound(companionSound(memorial.companion));
  const isOwner = session.status === 'signed-in' && session.user.id === memorial.ownerId;
  const candles = useCandles(memorial.id);
  const light = useLightCandle(memorial.id);
  const candleState = candles.data ?? NO_CANDLES;
  const notes = useNotes(memorial.id);
  const noteList = notes.data ?? [];
  const photos = usePhotos(memorial.id);
  const photoList = photos.data ?? [];
  const memos = useMemos(memorial.id);
  const memoList = memos.data ?? [];
  const stonePhoto =
    photoList.find((photo) => photo.id === memorial.stonePhotoId && !photo.hidden) ?? null;
  const stonePhotoUrl = usePhotoUrl(stonePhoto, isOwner && memorial.status !== 'published');
  const [viewingStonePhoto, setViewingStonePhoto] = useState(false);
  const [petting, setPetting] = useState(0);
  const [petCount, setPetCount] = useState(0);
  const companion = memorial.companion;
  const canLight =
    memorial.status === 'published' && session.status !== 'unavailable' && candles.isSuccess;
  const flowers = useFlowers(memorial.id);
  const placeFlower = usePlaceFlower(memorial.id);
  const flowerState = flowers.data ?? NO_FLOWERS;
  const canPlaceFlower =
    memorial.status === 'published' && session.status !== 'unavailable' && flowers.isSuccess;
  const vase = nextVase(flowerState.types.length);
  const incense = useIncense(memorial.id);
  const lightIncense = useLightIncense(memorial.id);
  const incenseState = incense.data ?? NO_INCENSE;
  const canLightIncense =
    memorial.status === 'published' && session.status !== 'unavailable' && incense.isSuccess;
  const [sharing, setSharing] = useState(false);
  const [justShared, setJustShared] = useState(false);
  const [now] = useState(() => new Date());
  const stone = useStone(memorial.id);
  const clean = useCleanStone(memorial.id);
  const stoneState = stone.data ?? UNKNOWN_STONE;
  const grime = grimeLevel(stoneState.dirtySince, now);
  const [wipeFrom, setWipeFrom] = useState<number | null>(null);
  const [candleCatchSlot, setCandleCatchSlot] = useState<number | null>(null);
  const [stoneHold, setStoneHold] = useState<HoldState>('idle');
  const canClean =
    memorial.status === 'published' && session.status !== 'unavailable' && stone.isSuccess;

  useEffect(() => {
    if (petting === 0) return undefined;
    const timer = window.setTimeout(() => setPetting(0), 1600);
    return () => window.clearTimeout(timer);
  }, [petting]);

  useEffect(() => {
    if (wipeFrom === null) return undefined;
    const timer = window.setTimeout(() => setWipeFrom(null), 2200);
    return () => window.clearTimeout(timer);
  }, [wipeFrom]);

  const overlays: SceneOverlay[] = [];
  if (canClean)
    overlays.push({
      key: 'stone',
      x: STONE.left,
      y: STONE.top,
      width: STONE.right - STONE.left,
      height: STONE.base - STONE.top,
      children: (
        <CleanStone
          name={memorial.fullName}
          level={grime}
          cleanedToday={stoneState.cleanedToday}
          pending={clean.isPending}
          onHoldStateChange={setStoneHold}
          onClean={() => {
            setWipeFrom(grime);
            return clean.mutateAsync().catch((error: unknown) => {
              setWipeFrom(null);
              throw error;
            });
          }}
        />
      ),
    });
  if (stonePhoto && stonePhotoUrl)
    overlays.push({
      key: 'photo',
      ...cardBounds(cardSize(stonePhoto.width, stonePhoto.height)),
      children: (
        <StonePhotoButton caption={stonePhoto.caption} onOpen={() => setViewingStonePhoto(true)} />
      ),
    });
  if (companion !== 'none')
    overlays.push({
      key: 'companion',
      x: 0,
      y: 0,
      at: (view) => companionBox(view, companion),
      children: (
        <PetCompanion
          companion={companion}
          onPet={() => {
            setPetting((count) => count + 1);
            setPetCount((count) => count + 1);
            const sound = companionSound(companion);
            if (sound) playSound(sound);
          }}
        />
      ),
    });
  if (canPlaceFlower)
    overlays.push({
      key: 'flower',
      x: vase.x - 36 * vase.scale,
      y: vase.base - 160 * vase.scale,
      width: 72 * vase.scale,
      height: 160 * vase.scale,
      children: (
        <PlaceFlower
          memorialId={memorial.id}
          ownerId={memorial.ownerId}
          name={memorial.fullName}
          state={flowerState}
          pending={placeFlower.isPending}
          onPlace={(input) => placeFlower.mutateAsync(input)}
        />
      ),
    });
  if (canLightIncense)
    overlays.push({
      key: 'incense',
      ...INCENSE_AREA,
      children: (
        <LightIncense
          name={memorial.fullName}
          state={incenseState}
          pending={lightIncense.isPending}
          onLight={() => lightIncense.mutateAsync()}
        />
      ),
    });
  if (canLight)
    overlays.push({
      key: 'candle',
      x: CLUSTER_CENTER.x,
      y: CLUSTER_CENTER.y,
      children: (
        <LightCandle
          name={memorial.fullName}
          state={candleState}
          pending={light.isPending}
          onLight={() => light.mutateAsync()}
          onHoldStateChange={(hold: HoldState) => {
            if (hold === 'holding') setCandleCatchSlot(candleState.lit);
            else if (hold === 'idle') setCandleCatchSlot(null);
          }}
        />
      ),
    });

  const paidReturn = isOwner && searchParams.get('shared') === 'paid';
  const [paymentSlow, setPaymentSlow] = useState(false);
  const status = memorial.status;
  const [paidShareShown, setPaidShareShown] = useState(false);
  if (paidReturn && status === 'published' && !paidShareShown) {
    setPaidShareShown(true);
    setJustShared(true);
    setSharing(true);
  }
  useEffect(() => {
    if (!paidReturn) return undefined;
    if (status !== 'draft') {
      setSearchParams(
        (params) => {
          params.delete('shared');
          return params;
        },
        { replace: true },
      );
      return undefined;
    }
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (tries > PAYMENT_POLLS) {
        window.clearInterval(timer);
        setPaymentSlow(true);
        return;
      }
      void refreshMemorial();
    }, PAYMENT_POLL_MS);
    return () => window.clearInterval(timer);
  }, [paidReturn, status, setSearchParams, refreshMemorial]);

  function onShare() {
    publish.mutate(memorial.id, {
      onSuccess: ({ checkoutUrl }) => {
        if (checkoutUrl) {
          setLeavingForCheckout(true);
          window.location.assign(checkoutUrl);
          return;
        }
        setJustShared(true);
        setSharing(true);
      },
      onError: (error) =>
        toast.error(
          error instanceof MemorialError && error.code === 'sharing_closed'
            ? t('memorial.page.sharingClosed')
            : t('memorial.page.publishFailed'),
        ),
    });
  }

  return (
    <article className="flex flex-col" data-reveal="fade">
      {memorial.status === 'draft' && isOwner ? (
        <div
          role="status"
          data-draft-notice=""
          className="border-border bg-muted mx-auto my-4 flex w-[min(100%-2rem,48rem)] flex-col gap-3 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          {paidReturn ? (
            <p className="text-base">
              {paymentSlow ? t('memorial.page.paymentSlow') : t('memorial.page.paymentPending')}
            </p>
          ) : (
            <>
              <p className="text-base">{t('memorial.page.draftNotice')}</p>
              <Button onClick={onShare} disabled={publish.isPending || leavingForCheckout}>
                {t('memorial.page.share')}
              </Button>
            </>
          )}
        </div>
      ) : null}
      {memorial.status === 'deleted' && isOwner ? (
        <div
          role="status"
          data-deleted-notice=""
          className="border-border bg-muted mx-auto my-4 flex w-[min(100%-2rem,48rem)] flex-col gap-3 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-base">
            {t('memorial.page.deletedNotice', {
              date: memorial.deletedAt ? format.timestamp(eraseDate(memorial.deletedAt)) : '',
            })}
          </p>
          <Button
            disabled={restoreGarden.isPending}
            onClick={() =>
              restoreGarden.mutate(memorial.id, {
                onSuccess: () => toast(t('memorial.page.restored')),
                onError: () => toast.error(t('memorial.page.restoreFailed')),
              })
            }
          >
            {t('memorial.page.restore')}
          </Button>
        </div>
      ) : null}
      {memorial.status === 'hidden' && isOwner ? (
        <div
          role="status"
          data-resting-notice=""
          className="border-border bg-muted mx-auto my-4 flex w-[min(100%-2rem,48rem)] flex-col gap-3 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-base">{t('memorial.page.restingNotice')}</p>
          <Button
            disabled={resting.isPending}
            onClick={() =>
              resting.mutate(
                { id: memorial.id, resting: false },
                {
                  onSuccess: () => toast(t('memorial.page.sharedAgain')),
                  onError: () => toast.error(t('memorial.page.restingFailed')),
                },
              )
            }
          >
            {t('memorial.page.shareAgain')}
          </Button>
        </div>
      ) : null}
      {memorial.status === 'removed' && isOwner ? (
        <div
          role="status"
          data-removed-notice=""
          className="border-border bg-muted mx-auto my-4 flex w-[min(100%-2rem,48rem)] flex-col gap-2 rounded-xl border p-5"
        >
          <p className="text-base">{t('memorial.page.removedNotice')}</p>
          <Button asChild variant="secondary" size="small" className="self-start">
            <Link to="/contact">{t('memorial.page.removedContact')}</Link>
          </Button>
        </div>
      ) : null}
      <figure
        ref={gardenFrame}
        className="garden-frame relative min-h-72 w-full overflow-hidden"
        data-garden=""
      >
        <GardenScene
          name={memorial.fullName}
          dates={format.lifespan(memorial.born, memorial.died)}
          label={t('memorial.page.gardenLabel', { name: memorial.fullName })}
          candlesLit={candleState.lit}
          justLit={light.isPending || light.isSuccess}
          candleCatchSlot={candleCatchSlot}
          flowers={flowerState.types}
          justPlaced={placeFlower.isPending || placeFlower.isSuccess}
          incenseLit={incenseState.lit}
          justLitIncense={lightIncense.isPending || lightIncense.isSuccess}
          grime={wipeFrom ?? grime}
          wiping={wipeFrom !== null}
          companion={companion}
          stoneShape={memorial.stoneShape}
          stoneCarving={memorial.stoneCarving}
          petting={petting > 0}
          petCount={petCount}
          stonePhoto={
            stonePhoto && stonePhotoUrl
              ? { href: stonePhotoUrl, width: stonePhoto.width, height: stonePhoto.height }
              : null
          }
          stoneCatching={stoneHold !== 'idle'}
          seed={memorial.id}
          overlays={overlays}
        />
        <MemorialObjects
          memorial={memorial}
          counts={{
            photos: photoList.filter((photo) => !photo.hidden).length,
            notes: visibleCount(noteList),
            memos: memoList.filter((memo) => !memo.hidden).length,
          }}
          notes={noteList}
          notesLoading={notes.isPending}
          photos={photoList}
          photosLoading={photos.isPending && photos.fetchStatus !== 'idle'}
          memos={memoList}
          memosLoading={memos.isPending && memos.fetchStatus !== 'idle'}
        />
        <PhotoViewer
          memorial={memorial}
          photo={viewingStonePhoto ? stonePhoto : null}
          isOwner={isOwner}
          privateCopy={isOwner && memorial.status !== 'published'}
          onClose={() => setViewingStonePhoto(false)}
        />
      </figure>
      <header
        data-memorial-heading=""
        data-text-reveal=""
        className="mx-auto flex w-[min(100%-2rem,48rem)] flex-col items-center gap-2 py-8 text-center"
      >
        <h1 className="max-w-full [overflow-wrap:anywhere]">{memorial.fullName}</h1>
        <p className="font-display text-muted-foreground text-xl">
          {format.lifespan(memorial.born, memorial.died)}
        </p>
        {memorial.epitaph ? (
          <p className="max-w-prose text-lg leading-relaxed">{memorial.epitaph}</p>
        ) : null}
        {memorial.status === 'published' || isOwner ? (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            {memorial.status === 'published' ? (
              <ShareMemorial
                memorial={memorial}
                open={sharing}
                justShared={justShared}
                onOpenChange={(open) => {
                  setSharing(open);
                  if (!open) setJustShared(false);
                }}
              />
            ) : null}
            {memorial.status === 'published' ? <FavoriteButton memorial={memorial} /> : null}
            {isOwner && memorial.status !== 'removed' && memorial.status !== 'deleted' ? (
              <Button asChild variant="ghost" size="small">
                <Link to={`/m/${memorial.slug}/edit`}>{t('memorial.edit.link')}</Link>
              </Button>
            ) : null}
          </div>
        ) : null}
        {memorial.status === 'published' && !isOwner && session.status !== 'unavailable' ? (
          <ReportGarden memorialId={memorial.id} />
        ) : null}
      </header>
    </article>
  );
}

function GardenSkeleton({ label }: { label: string }) {
  useGardenPage();
  return (
    <div ref={fadeOutOnUnmount} className="flex flex-col" data-garden-loading="">
      <div
        aria-hidden="true"
        className="garden-frame from-accent to-muted relative w-full overflow-hidden bg-gradient-to-b"
      >
        <div className="bg-muted absolute inset-x-0 bottom-0 h-[30%]" />
        <div className="bg-card/70 absolute bottom-[24%] left-1/2 aspect-[0.68] w-[min(34%,11rem)] -translate-x-1/2 rounded-t-full motion-safe:animate-pulse" />
      </div>
      <div className="mx-auto flex w-[min(100%-2rem,48rem)] flex-col items-center gap-3 py-8">
        <div className="bg-muted h-9 w-2/3 max-w-80 rounded-full motion-safe:animate-pulse" />
        <div className="bg-muted h-5 w-1/3 max-w-40 rounded-full motion-safe:animate-pulse" />
      </div>
      <p role="status" className="sr-only">
        {label}
      </p>
    </div>
  );
}
