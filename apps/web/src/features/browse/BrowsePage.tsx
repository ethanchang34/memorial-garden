import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useSearchParams } from 'react-router';
import { cn } from '@/lib/utils';
import { searchQuery } from '@/core/memorial';
import { MemorialCard } from './MemorialCard';
import { SearchForm } from './SearchForm';
import { useMemorialSearch } from './useBrowse';

export function BrowsePage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const typing = (location.state as { typing?: boolean } | null)?.typing === true;
  const raw = params.get('q') ?? '';
  const query = searchQuery(raw);
  const results = useMemorialSearch(query);
  const onSearch = useCallback(
    (next: string) => setParams(next === '' ? {} : { q: next }, { replace: true }),
    [setParams],
  );

  return (
    <section className="mx-auto flex w-[min(100%-2rem,44rem)] flex-col gap-6 py-10">
      <h1>{t('browse.heading')}</h1>
      <p className="text-muted-foreground text-lg">{t('browse.intro')}</p>
      <SearchForm initial={raw} autoFocus={raw === '' || typing} onSearch={onSearch} />
      <div aria-live="polite" className="flex flex-col gap-4">
        {raw.trim() === '' ? null : query === null ? (
          <p className="text-muted-foreground">{t('browse.tooShort')}</p>
        ) : results.isPending ? (
          <p className="text-muted-foreground">{t('common.loading')}</p>
        ) : results.isError ? (
          <p role="alert">{t('browse.failed')}</p>
        ) : results.data.length === 0 ? (
          <p className="text-muted-foreground">{t('browse.none', { query })}</p>
        ) : (
          <>
            <h2 className="text-xl">{t('browse.resultsFor', { query })}</h2>
            <ul
              data-reveal-list=""
              className={cn(
                'flex flex-col gap-3 transition-opacity',
                results.isPlaceholderData && 'opacity-60',
              )}
              aria-busy={results.isPlaceholderData || undefined}
            >
              {results.data.map((memorial) => (
                <li key={memorial.id}>
                  <MemorialCard memorial={memorial} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
