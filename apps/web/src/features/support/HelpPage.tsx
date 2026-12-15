import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

const QUESTIONS = [
  'cost',
  'account',
  'deleteNote',
  'hideNote',
  'report',
  'ownership',
  'deleteGarden',
  'privacy',
  'sounds',
] as const;

export function HelpPage() {
  const { t } = useTranslation();

  return (
    <section className="mx-auto flex w-[min(100%-2rem,44rem)] flex-col gap-6 py-10">
      <h1>{t('help.heading')}</h1>
      <p className="text-muted-foreground text-lg leading-relaxed">{t('help.intro')}</p>
      <div className="flex flex-col gap-3">
        {QUESTIONS.map((key) => (
          <details
            key={key}
            className="help-answer border-border bg-card shadow-soft group rounded-xl border"
            data-question={key}
          >
            <summary className="min-h-touch focus-visible:outline-ring flex cursor-pointer list-none items-center gap-3 rounded-xl px-5 py-3 font-bold focus-visible:outline-3 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
              <span className="flex-1">{t(`help.questions.${key}.q`)}</span>
              <ChevronDown
                aria-hidden="true"
                className="text-muted-foreground ease-soft size-5 shrink-0 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <p className="text-muted-foreground px-5 pb-4 leading-relaxed">
              {t(`help.questions.${key}.a`)}
            </p>
          </details>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <p>{t('help.guidesPrompt')}</p>
        <Button asChild variant="secondary">
          <Link to="/guides">{t('help.guidesLink')}</Link>
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <p>{t('help.contactPrompt')}</p>
        <Button asChild variant="secondary">
          <Link to="/contact">{t('help.contactLink')}</Link>
        </Button>
      </div>
    </section>
  );
}
