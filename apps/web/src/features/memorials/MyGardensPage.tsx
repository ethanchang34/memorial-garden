import { useTranslation } from 'react-i18next';
import { fadeOutOnUnmount } from '@/lib/fadeOutOnClose';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useSession } from '@/features/auth/session';
import { SignInPrompt } from '@/features/auth/SignInPrompt';
import { MemorialCard } from '@/features/browse/MemorialCard';
import { useMyMemorials } from './useMemorials';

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
  if (memorials.data.length === 0)
    return <p className="text-muted-foreground text-lg">{t('memorial.mine.empty')}</p>;

  return (
    <ul className="flex flex-col gap-3" data-reveal-list="">
      {memorials.data.map((memorial) => (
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
