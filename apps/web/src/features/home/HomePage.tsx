import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { MemorialCard } from '@/features/browse/MemorialCard';
import { SearchForm } from '@/features/browse/SearchForm';
import type { Memorial } from '@/core/memorial';
import {
  useFavorites,
  useGardensNeedingLove,
  useRecentlyTended,
} from '@/features/browse/useBrowse';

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
            {finding ? (
              <SearchForm autoFocus />
            ) : (
              <Button variant="secondary" onClick={() => setFinding(true)}>
                {t('home.findAction')}
              </Button>
            )}
          </div>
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
      <Favorites />
      <RecentlyTended />
      <NeedsLove />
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

function MemorialRow({
  id,
  heading,
  intro,
  memorials,
  scroll = false,
}: {
  id: string;
  heading: string;
  intro: string;
  memorials: Memorial[];
  scroll?: boolean;
}) {
  return (
    <section
      aria-labelledby={id}
      className="mx-auto flex w-[min(100%-2rem,1280px)] flex-col gap-5 py-10"
    >
      <div className="flex flex-col gap-1">
        <h2 id={id}>{heading}</h2>
        <p className="text-muted-foreground">{intro}</p>
      </div>
      <ul
        className={
          scroll
            ? '-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-3'
            : 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3'
        }
        data-scroll-row={scroll ? '' : undefined}
      >
        {memorials.map((memorial) => (
          <li
            key={memorial.id}
            className={scroll ? 'w-[min(18rem,80vw)] shrink-0 snap-start' : undefined}
          >
            <MemorialCard memorial={memorial} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Favorites() {
  const { t } = useTranslation();
  const favorites = useFavorites();
  if (!favorites.data || favorites.data.length === 0) return null;
  return (
    <MemorialRow
      id="favorites-heading"
      heading={t('home.favoritesHeading')}
      intro={t('home.favoritesIntro')}
      memorials={favorites.data}
    />
  );
}

function RecentlyTended() {
  const { t } = useTranslation();
  const tended = useRecentlyTended(6);
  if (!tended.data || tended.data.length === 0) return null;
  return (
    <MemorialRow
      id="tended-heading"
      heading={t('home.tendedHeading')}
      intro={t('home.tendedIntro')}
      memorials={tended.data}
    />
  );
}

function NeedsLove() {
  const { t } = useTranslation();
  const quiet = useGardensNeedingLove(10);
  if (!quiet.data || quiet.data.length === 0) return null;
  return (
    <MemorialRow
      id="love-heading"
      heading={t('home.loveHeading')}
      intro={t('home.loveIntro')}
      memorials={quiet.data}
      scroll
    />
  );
}
