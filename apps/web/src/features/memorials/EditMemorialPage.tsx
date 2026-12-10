import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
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
import type { Memorial } from '@/core/memorial';
import { useSession } from '@/features/auth/session';
import { SignInPrompt } from '@/features/auth/SignInPrompt';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';
import { MemorialForm } from './MemorialForm';
import { CompanionPicker } from './companion/CompanionPicker';
import { useDeleteDraft, useMemorial, useUpdateMemorial } from './useMemorials';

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
  if (!memorial.data || memorial.data.ownerId !== session.user.id) return <NotFoundPage />;
  return <EditForm memorial={memorial.data} />;
}

function EditForm({ memorial }: { memorial: Memorial }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const update = useUpdateMemorial(memorial.slug);

  return (
    <section className="mx-auto flex w-[min(100%-2rem,40rem)] flex-col gap-6 py-10">
      <h1>{t('memorial.edit.heading')}</h1>
      {memorial.status === 'published' ? (
        <p className="text-muted-foreground text-lg leading-relaxed">
          {t('memorial.edit.addressKept')}
        </p>
      ) : null}
      <MemorialForm
        initial={memorial}
        submitLabel={t('memorial.edit.save')}
        savingLabel={t('memorial.create.saving')}
        pending={update.isPending}
        onSubmit={(input) =>
          update.mutate(
            { id: memorial.id, input },
            {
              onSuccess: (saved) => {
                toast(t('memorial.edit.saved'));
                void navigate(`/m/${saved.slug}`, { replace: true });
              },
              onError: () => toast.error(t('memorial.edit.saveFailed')),
            },
          )
        }
        secondary={
          <Button asChild variant="ghost">
            <Link to={`/m/${memorial.slug}`}>{t('common.cancel')}</Link>
          </Button>
        }
      />
      <CompanionPicker memorial={memorial} />
      {memorial.status === 'draft' ? <DeleteDraft memorial={memorial} /> : null}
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
