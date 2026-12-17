import { useTranslation } from 'react-i18next';
import { fadeOutOnUnmount } from '@/lib/fadeOutOnClose';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useSession } from '@/features/auth/session';
import { SignInPrompt } from '@/features/auth/SignInPrompt';
import { MemorialCard } from '@/features/browse/MemorialCard';
import { toast } from 'sonner';
import { useDateFormat } from '@/app/useDateFormat';
import { eraseDate, type Memorial } from '@/core/memorial';
import { useMyMemorials, useRestoreDeleted } from './useMemorials';

export function MyGardensPage() {
  const { t } = useTranslation();
  const session = useSession();

  return (
    <section className="mx-auto flex w-[min(100%-2rem,48rem)] flex-col gap-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1>{t('memorial.mine.heading')}</h1>
        {session.status === 'signed-in' ? (
          <Button asChild>
            <Link to="/memorials/new">{t('home.createAction')}</Link>
          </Button>
        ) : null}
      </div>
      {session.status === 'signed-in' ? (
        <GardenList />
      ) : session.status === 'loading' ? null : (
        <SignInPrompt message={t('memorial.mine.signInPrompt')} />
      )}
    </section>
  );
}

function GardenList() {
  const { t } = useTranslation();
  const memorials = useMyMemorials();

  if (memorials.isPending)
    return (
      <div ref={fadeOutOnUnmount} className="flex flex-col gap-3" data-loading="" data-late="">
        {[0, 1].map((index) => (
          <div
            key={index}
            aria-hidden="true"
            className="border-border bg-card h-24 rounded-xl border motion-safe:animate-pulse"
          />
        ))}
        <p role="status" className="sr-only">
          {t('common.loading')}
        </p>
      </div>
    );
  if (memorials.isError) return <p role="alert">{t('memorial.mine.loadFailed')}</p>;
  const active = memorials.data.filter((memorial) => memorial.status !== 'deleted');
  const deleted = memorials.data.filter((memorial) => memorial.status === 'deleted');

  return (
    <>
      {active.length === 0 ? (
        <p className="text-muted-foreground text-lg">{t('memorial.mine.empty')}</p>
      ) : (
        <ActiveGardens memorials={active} />
      )}
      {deleted.length > 0 ? <DeletedGardens memorials={deleted} /> : null}
    </>
  );
}

function ActiveGardens({ memorials }: { memorials: Memorial[] }) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-col gap-3" data-reveal-list="">
      {memorials.map((memorial) => (
        <li key={memorial.id}>
          <MemorialCard
            memorial={memorial}
            badge={
              memorial.status === 'published' ? undefined : t(`memorial.status.${memorial.status}`)
            }
          />
        </li>
      ))}
    </ul>
  );
}

function DeletedGardens({ memorials }: { memorials: Memorial[] }) {
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby="recently-deleted"
      className="mt-6 flex flex-col gap-3"
      data-deleted-gardens=""
    >
      <h2 id="recently-deleted" className="text-xl">
        {t('memorial.mine.recentlyDeleted')}
      </h2>
      <ul className="flex flex-col gap-3">
        {memorials.map((memorial) => (
          <li key={memorial.id}>
            <DeletedGarden memorial={memorial} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function DeletedGarden({ memorial }: { memorial: Memorial }) {
  const { t } = useTranslation();
  const format = useDateFormat();
  const restore = useRestoreDeleted(memorial.slug);
  return (
    <div className="paper-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <p className="font-display text-lg">{memorial.fullName}</p>
        {memorial.deletedAt ? (
          <p className="text-muted-foreground text-sm">
            {t('memorial.mine.erasedOn', { date: format.timestamp(eraseDate(memorial.deletedAt)) })}
          </p>
        ) : null}
      </div>
      <Button
        variant="secondary"
        disabled={restore.isPending}
        onClick={() =>
          restore.mutate(memorial.id, {
            onSuccess: () => toast(t('memorial.page.restored')),
            onError: () => toast.error(t('memorial.page.restoreFailed')),
          })
        }
      >
        {t('memorial.page.restore')}
      </Button>
    </div>
  );
}
