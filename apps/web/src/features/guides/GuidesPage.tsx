import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { GUIDES, guideBySlug } from '@/core/guides';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';

function useTitle(title: string) {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = `${title} · ${t('brand.name')}`;
    return () => {
      document.title = t('brand.name');
    };
  }, [title, t]);
}

export function GuidesPage() {
  const { t } = useTranslation();
  useTitle(t('guides.heading'));

  return (
    <section className="mx-auto flex w-[min(100%-2rem,44rem)] flex-col gap-6 py-10">
      <h1>{t('guides.heading')}</h1>
      <p className="text-muted-foreground text-lg leading-relaxed">{t('guides.intro')}</p>
      <ul className="flex flex-col gap-3">
        {GUIDES.map((guide) => (
          <li key={guide.key}>
            <Link
              to={`/guides/${guide.slug}`}
              className="border-border bg-card shadow-soft focus-visible:outline-ring can-hover:hover:shadow-lift min-h-touch flex flex-col gap-1 rounded-xl border p-5 transition-shadow focus-visible:outline-3 focus-visible:outline-offset-2"
              data-guide={guide.key}
            >
              <span className="font-display text-xl">{t(`guides.items.${guide.key}.title`)}</span>
              <span className="text-muted-foreground leading-relaxed">
                {t(`guides.items.${guide.key}.summary`)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function GuidePage() {
  const { slug = '' } = useParams();
  const guide = guideBySlug(slug);
  if (!guide) return <NotFoundPage />;
  return <GuideArticle guideKey={guide.key} sections={guide.sections} />;
}

function GuideArticle({ guideKey, sections }: { guideKey: string; sections: readonly number[] }) {
  const { t } = useTranslation();
  const base = `guides.items.${guideKey}`;
  useTitle(t(`${base}.title`));

  return (
    <article className="mx-auto flex w-[min(100%-2rem,40rem)] flex-col gap-6 py-10">
      <Link
        to="/guides"
        className="text-muted-foreground can-hover:hover:underline min-h-touch inline-flex items-center self-start underline-offset-4"
      >
        {t('guides.back')}
      </Link>
      <header className="flex flex-col gap-3">
        <h1>{t(`${base}.title`)}</h1>
        <p className="text-muted-foreground text-lg leading-relaxed">{t(`${base}.summary`)}</p>
      </header>
      {sections.map((paragraphs, index) => (
        <section key={index} className="flex flex-col gap-3">
          <h2 className="font-display text-2xl">{t(`${base}.sections.s${index + 1}.heading`)}</h2>
          {Array.from({ length: paragraphs }, (_, paragraph) => (
            <p key={paragraph} className="text-lg leading-relaxed">
              {t(`${base}.sections.s${index + 1}.p${paragraph + 1}`)}
            </p>
          ))}
        </section>
      ))}
      <aside className="border-border bg-card shadow-soft flex flex-col items-start gap-4 rounded-xl border p-6">
        <p className="text-muted-foreground leading-relaxed">{t('guides.closing')}</p>
        <Button asChild variant="secondary">
          <Link to="/memorials/new">{t('guides.create')}</Link>
        </Button>
      </aside>
    </article>
  );
}
