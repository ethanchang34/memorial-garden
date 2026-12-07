import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { MemorialCard } from '@/features/browse/MemorialCard';
import { SearchForm } from '@/features/browse/SearchForm';
import { useRecentMemorials } from '@/features/browse/useBrowse';

const STEPS = ['create', 'visit', 'tend'] as const;

export function HomePage() {
  const { t } = useTranslation();
  const [finding, setFinding] = useState(false);

  return (
    <>
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1 id="hero-heading">{t('home.heading')}</h1>
          <p className="hero-description">{t('home.description')}</p>
          <div className="hero-actions">
            <Button asChild>
              <Link to="/memorials/new">{t('home.createAction')}</Link>
            </Button>
            {finding ? null : (
              <Button variant="secondary" onClick={() => setFinding(true)}>
                {t('home.findAction')}
              </Button>
            )}
          </div>
          {finding ? <SearchForm autoFocus /> : null}
        </div>
        <div className="garden-card" aria-hidden="true">
          <div className="garden-sky" />
          <div className="garden-hill" />
          <div className="garden-stone">
            <span className="stone-flower">✿</span>
            <span className="stone-line" />
            <span className="stone-line stone-line-short" />
          </div>
          <span className="garden-flower flower-one">✿</span>
          <span className="garden-flower flower-two">✿</span>
          <span className="garden-flower flower-three">✿</span>
        </div>
      </section>
      <NewGardens />
      <section
        aria-labelledby="how-heading"
        className="mx-auto flex w-[min(100%-2rem,1280px)] flex-col gap-5 py-10"
      >
        <h2 id="how-heading">{t('home.howHeading')}</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step}
              className="border-border bg-card shadow-soft flex flex-col gap-2 rounded-xl border p-5"
            >
              <span className="text-primary font-display text-2xl" aria-hidden="true">
                {index + 1}
              </span>
              <h3 className="text-xl">{t(`home.how.${step}.title`)}</h3>
              <p className="text-muted-foreground leading-relaxed">{t(`home.how.${step}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function NewGardens() {
  const { t } = useTranslation();
  const recent = useRecentMemorials(6);

  return (
    <section
      aria-labelledby="new-heading"
      className="mx-auto flex w-[min(100%-2rem,1280px)] flex-col gap-5 py-10"
    >
      <h2 id="new-heading">{t('home.newHeading')}</h2>
      {recent.isPending && recent.fetchStatus === 'idle' ? (
        <p className="text-muted-foreground">{t('home.newEmpty')}</p>
      ) : recent.isPending ? (
        <p className="text-muted-foreground">{t('common.loading')}</p>
      ) : recent.isError ? (
        <p role="alert">{t('home.newFailed')}</p>
      ) : recent.data.length === 0 ? (
        <p className="text-muted-foreground">{t('home.newEmpty')}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recent.data.map((memorial) => (
            <li key={memorial.id}>
              <MemorialCard memorial={memorial} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
