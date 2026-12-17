import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useBlocker, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import type { Companion, Memorial, StoneCarving, StoneShape } from '@/core/memorial';
import { useSession } from '@/features/auth/session';
import { SignInPrompt } from '@/features/auth/SignInPrompt';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';
import { MemorialForm } from './MemorialForm';
import { CompanionPicker } from './companion/CompanionPicker';
import { StonePicker } from './stone/StonePicker';
import {
  useDeleteDraft,
  useDeleteResting,
  useMemorial,
  useSetResting,
  useUpdateMemorial,
} from './useMemorials';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RESTORE_DAYS } from '@/core/memorial';

export function EditMemorialPage() {
  const { slug = '' } = useParams();
  const { t } = useTranslation();
  const session = useSession();
  const memorial = useMemorial(slug);

  if (session.status === 'loading' || memorial.isPending)
    return (
      <p className="text-muted-foreground mx-auto w-[min(100%-2rem,40rem)] py-10">
        {t('common.loading')}
      </p>
    );
  if (session.status !== 'signed-in')
    return (
      <section className="mx-auto flex w-[min(100%-2rem,40rem)] flex-col gap-6 py-10">
        <h1>{t('memorial.edit.heading')}</h1>
        <SignInPrompt message={t('memorial.edit.signInPrompt')} />
      </section>
    );
  if (memorial.isError)
    return (
      <p role="alert" className="mx-auto w-[min(100%-2rem,40rem)] py-10">
        {t('memorial.page.loadFailed')}
      </p>
    );
  if (
    !memorial.data ||
    memorial.data.ownerId !== session.user.id ||
    memorial.data.status === 'deleted'
  )
    return <NotFoundPage />;
  return <EditForm memorial={memorial.data} />;
}

function EditForm({ memorial }: { memorial: Memorial }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const update = useUpdateMemorial(memorial.slug);
  const [companion, setCompanion] = useState<Companion>(memorial.companion);
  const [stoneShape, setStoneShape] = useState<StoneShape>(memorial.stoneShape);
  const [stoneCarving, setStoneCarving] = useState<StoneCarving>(memorial.stoneCarving);
  const [formDirty, setFormDirty] = useState(false);
  const leaving = useRef(false);
  const dirty =
    formDirty ||
    companion !== memorial.companion ||
    stoneShape !== memorial.stoneShape ||
    stoneCarving !== memorial.stoneCarving;
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname,
  );
  const onDirtyChange = useCallback((next: boolean) => setFormDirty(next), []);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  return (
    <section className="mx-auto flex w-[min(100%-2rem,40rem)] flex-col gap-6 py-10">
      <h1>{t('memorial.edit.heading')}</h1>
      {memorial.status === 'published' || memorial.status === 'hidden' ? (
        <p className="text-muted-foreground text-lg leading-relaxed">
          {t('memorial.edit.addressKept')}
        </p>
      ) : null}
      <MemorialForm
        initial={memorial}
        submitLabel={t('memorial.edit.save')}
        savingLabel={t('memorial.create.saving')}
        pending={update.isPending}
        onDirtyChange={onDirtyChange}
        onSubmit={(input) =>
          update.mutate(
            {
              id: memorial.id,
              input,
              look: {
                ...(companion === memorial.companion ? {} : { companion }),
                ...(stoneShape === memorial.stoneShape ? {} : { stoneShape }),
                ...(stoneCarving === memorial.stoneCarving ? {} : { stoneCarving }),
              },
            },
            {
              onSuccess: (saved) => {
                leaving.current = true;
                toast(t('memorial.edit.saved'));
                void navigate(`/m/${saved.slug}`, { replace: true });
              },
              onError: () => toast.error(t('memorial.edit.saveFailed')),
            },
          )
        }
        secondary={
          <Button asChild variant="ghost">
            <Link
              to={`/m/${memorial.slug}`}
              onClick={() => {
                leaving.current = true;
              }}
            >
              {t('common.cancel')}
            </Link>
          </Button>
        }
      >
        <StonePicker
          shape={stoneShape}
          carving={stoneCarving}
          onShapeChange={setStoneShape}
          onCarvingChange={setStoneCarving}
          disabled={update.isPending}
        />
        <CompanionPicker value={companion} onChange={setCompanion} disabled={update.isPending} />
      </MemorialForm>
      <Dialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => {
          if (!open && blocker.state === 'blocked') blocker.reset();
        }}
      >
        <DialogContent data-unsaved-dialog="">
          <DialogHeader>
            <DialogTitle>{t('memorial.edit.unsavedTitle')}</DialogTitle>
            <DialogDescription>{t('memorial.edit.unsavedBody')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                if (blocker.state === 'blocked') blocker.proceed();
              }}
            >
              {t('memorial.edit.unsavedLeave')}
            </Button>
            <DialogClose asChild>
              <Button>{t('memorial.edit.unsavedStay')}</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {memorial.status === 'draft' ? <DeleteDraft memorial={memorial} /> : null}
      {memorial.status === 'published' || memorial.status === 'hidden' ? (
        <RestGarden memorial={memorial} />
      ) : null}
      {memorial.status === 'hidden' ? <DeleteGarden memorial={memorial} /> : null}
    </section>
  );
}

function RestGarden({ memorial }: { memorial: Memorial }) {
  const { t } = useTranslation();
  const resting = useSetResting(memorial.slug);
  const [open, setOpen] = useState(false);
  const isResting = memorial.status === 'hidden';

  function change(next: boolean) {
    resting.mutate(
      { id: memorial.id, resting: next },
      {
        onSuccess: () => {
          setOpen(false);
          toast(next ? t('memorial.edit.rested') : t('memorial.page.sharedAgain'));
        },
        onError: () => toast.error(t('memorial.page.restingFailed')),
      },
    );
  }

  return (
    <section
      aria-labelledby="rest-garden-heading"
      className="border-border mt-4 flex flex-col items-start gap-3 border-t pt-6"
      data-rest-garden=""
    >
      <h2 id="rest-garden-heading" className="text-xl">
        {isResting ? t('memorial.edit.restingHeading') : t('memorial.edit.restHeading')}
      </h2>
      <p className="text-muted-foreground leading-relaxed">
        {isResting ? t('memorial.edit.restingBody') : t('memorial.edit.restBody')}
      </p>
      {isResting ? (
        <Button disabled={resting.isPending} onClick={() => change(false)}>
          {t('memorial.page.shareAgain')}
        </Button>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">{t('memorial.edit.rest')}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {t('memorial.edit.restConfirmTitle', { name: memorial.fullName })}
              </DialogTitle>
              <DialogDescription>{t('memorial.edit.restBody')}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">{t('memorial.edit.restKeep')}</Button>
              </DialogClose>
              <Button disabled={resting.isPending} onClick={() => change(true)}>
                {t('memorial.edit.rest')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}

function DeleteGarden({ memorial }: { memorial: Memorial }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const remove = useDeleteResting(memorial.slug);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const matches = typed.trim() === memorial.fullName;

  return (
    <section
      aria-labelledby="delete-garden-heading"
      className="border-border mt-4 flex flex-col items-start gap-3 border-t pt-6"
      data-delete-garden=""
    >
      <h2 id="delete-garden-heading" className="text-xl">
        {t('memorial.edit.deleteGardenHeading')}
      </h2>
      <p className="text-muted-foreground leading-relaxed">
        {t('memorial.edit.deleteGardenBody', { days: RESTORE_DAYS })}
      </p>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setTyped('');
        }}
      >
        <DialogTrigger asChild>
          <Button variant="outline">{t('memorial.edit.deleteGarden')}</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('memorial.edit.deleteGardenConfirmTitle', { name: memorial.fullName })}
            </DialogTitle>
            <DialogDescription>
              {t('memorial.edit.deleteGardenBody', { days: RESTORE_DAYS })}
            </DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!matches) return;
              remove.mutate(
                { id: memorial.id, confirmName: typed.trim() },
                {
                  onSuccess: () => {
                    setOpen(false);
                    toast(t('memorial.edit.gardenDeleted', { days: RESTORE_DAYS }));
                    void navigate('/memorials', { replace: true });
                  },
                  onError: () => toast.error(t('memorial.edit.deleteGardenFailed')),
                },
              );
            }}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="delete-garden-name">
                {t('memorial.edit.deleteGardenConfirmLabel', { name: memorial.fullName })}
              </Label>
              <Input
                id="delete-garden-name"
                autoComplete="off"
                spellCheck={false}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
              />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="ghost">
                  {t('memorial.edit.deleteGardenKeep')}
                </Button>
              </DialogClose>
              <Button type="submit" variant="destructive" disabled={!matches || remove.isPending}>
                {t('memorial.edit.deleteGarden')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function DeleteDraft({ memorial }: { memorial: Memorial }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const remove = useDeleteDraft();
  const [open, setOpen] = useState(false);

  return (
    <section
      aria-labelledby="delete-draft-heading"
      className="border-border mt-4 flex flex-col items-start gap-3 border-t pt-6"
      data-delete-draft=""
    >
      <h2 id="delete-draft-heading" className="text-xl">
        {t('memorial.edit.deleteHeading')}
      </h2>
      <p className="text-muted-foreground leading-relaxed">{t('memorial.edit.deleteBody')}</p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline">{t('memorial.edit.delete')}</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('memorial.edit.deleteConfirmTitle', { name: memorial.fullName })}
            </DialogTitle>
            <DialogDescription>{t('memorial.edit.deleteConfirmBody')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">{t('memorial.edit.deleteKeep')}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutate(memorial.id, {
                  onSuccess: () => {
                    setOpen(false);
                    toast(t('memorial.edit.deleted'));
                    void navigate('/memorials', { replace: true });
                  },
                  onError: () => toast.error(t('memorial.edit.deleteFailed')),
                })
              }
            >
              {t('memorial.edit.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
