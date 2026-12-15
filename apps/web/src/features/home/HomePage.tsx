import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import type { FlowerType } from '@/core/flowers';
import { MemorialCard } from '@/features/browse/MemorialCard';
import { SearchForm } from '@/features/browse/SearchForm';
import { GardenScene } from '@/features/garden/GardenScene';
import { searchQuery, type Memorial } from '@/core/memorial';
import { useFavorites, useGardensNeedingLove } from '@/features/browse/useBrowse';
import { useScrollReveal } from '@/lib/useScrollReveal';

const STEPS = ['create', 'visit', 'tend'] as const;
const PROMISES = ['free', 'quiet', 'private'] as const;
const HERO_FLOWERS: readonly FlowerType[] = ['rose', 'daisy', 'tulip'];
const SECTION_HEADING = 'font-display text-3xl sm:text-4xl';

export function HomePage() {
  const { t } = useTranslation();
  const [finding, setFinding] = useState(false);
  const navigate = useNavigate();
  const revealHow = useScrollReveal<HTMLElement>();
  const revealPromise = useScrollReveal<HTMLElement>();

  return (
    <>
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-copy" data-text-reveal="">
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1 id="hero-heading">{t('home.heading')}</h1>
          <p className="hero-description">{t('home.description')}</p>
          <div className="hero-actions">
            <Button asChild>
              <Link to="/memorials/new">{t('home.createAction')}</Link>
            </Button>
            {finding ? (
              <SearchForm
                autoFocus
                onSearch={(next) => {
                  if (searchQuery(next) !== null)
                    void navigate(`/browse?q=${encodeURIComponent(next)}`, {
                      state: { typing: true },
                    });
                }}
              />
            ) : (
              <Button variant="secondary" onClick={() => setFinding(true)}>
                {t('home.findAction')}
              </Button>
            )}
          </div>
        </div>
        <div className="garden-card" aria-hidden="true" data-hero-garden="">
          <GardenScene
            name={t('home.heroStone')}
            dates=""
            label=""
            seed="home"
            candlesLit={3}
            flowers={HERO_FLOWERS}
            incenseLit={1}
          />
        </div>
      </section>
      <Favorites />
      <NeedsLove />
      <section
        ref={revealHow}
        data-scroll-reveal=""
        aria-labelledby="how-heading"
        className="mx-auto flex w-[min(100%-2rem,1280px)] flex-col gap-5 py-10"
      >
        <h2 id="how-heading" className={SECTION_HEADING}>
          {t('home.howHeading')}
        </h2>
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
      <section
        ref={revealPromise}
        data-scroll-reveal=""
        aria-labelledby="promise-heading"
        className="mx-auto flex w-[min(100%-2rem,1280px)] flex-col gap-5 py-10"
      >
        <h2 id="promise-heading" className={SECTION_HEADING}>
          {t('home.promiseHeading')}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-3">
          {PROMISES.map((promise) => (
            <li key={promise} className="flex flex-col gap-2">
              <h3 className="text-xl">{t(`home.promise.${promise}.title`)}</h3>
              <p className="text-muted-foreground leading-relaxed">
                {t(`home.promise.${promise}.body`)}
              </p>
            </li>
          ))}
        </ul>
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
  intro?: string;
  memorials: Memorial[];
  scroll?: boolean;
}) {
  const reveal = useScrollReveal<HTMLElement>();
  return (
    <section
      ref={reveal}
      data-scroll-reveal=""
      aria-labelledby={id}
      className="mx-auto flex w-[min(100%-2rem,1280px)] flex-col gap-5 py-10"
    >
      <div className="flex flex-col gap-1">
        <h2 id={id} className={SECTION_HEADING}>
          {heading}
        </h2>
        {intro ? <p className="text-muted-foreground">{intro}</p> : null}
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
      memorials={favorites.data}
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
