import { Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEARCH_MAX_LENGTH } from '@/core/memorial';
import { cn } from '@/lib/utils';

export const SEARCH_TYPING_PAUSE_MS = 300;
const DISSOLVE_MS = 240;
const DISSOLVE_STAGGER_MS = 40;

export function SearchForm({
  initial = '',
  autoFocus = false,
  onSearch,
}: {
  initial?: string;
  autoFocus?: boolean;
  onSearch?: (query: string) => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const inputId = useId();
  const [value, setValue] = useState(initial);
  const sent = useRef(initial);
  const field = useRef<HTMLInputElement>(null);
  const [dissolving, setDissolving] = useState<string | null>(null);

  useEffect(() => {
    const input = field.current;
    if (!autoFocus || !input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, [autoFocus]);

  useEffect(() => {
    if (initial === sent.current) return;
    sent.current = initial;
    setValue(initial);
  }, [initial]);

  useEffect(() => {
    if (!onSearch) return undefined;
    const next = value.trim();
    if (next === sent.current.trim()) return undefined;
    const timer = window.setTimeout(() => {
      sent.current = next;
      onSearch(next);
    }, SEARCH_TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [value, onSearch]);

  useEffect(() => {
    if (dissolving === null) return undefined;
    const words = dissolving.split(/\s+/).filter(Boolean).length;
    const timer = window.setTimeout(
      () => setDissolving(null),
      DISSOLVE_MS + DISSOLVE_STAGGER_MS * Math.max(0, words - 1),
    );
    return () => window.clearTimeout(timer);
  }, [dissolving]);

  function clear() {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setDissolving(value);
    setValue('');
    field.current?.focus();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = value.trim();
    if (onSearch) {
      sent.current = next;
      onSearch(next);
    } else void navigate(`/browse?q=${encodeURIComponent(next)}`);
  }

  return (
    <form role="search" onSubmit={onSubmit} className="flex w-full max-w-md gap-2">
      <label htmlFor={inputId} className="sr-only">
        {t('home.findLabel')}
      </label>
      <div className="relative min-w-0 flex-1">
        <Input
          ref={field}
          id={inputId}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={SEARCH_MAX_LENGTH}
          placeholder={t('home.findPlaceholder')}
          value={value}
          onChange={(event) => {
            setDissolving(null);
            setValue(event.target.value);
          }}
          className={cn(
            'pr-12 [&::-webkit-search-cancel-button]:appearance-none',
            dissolving !== null && 'placeholder:text-transparent',
          )}
        />
        {dissolving !== null ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-px right-12 left-px flex items-center overflow-hidden px-4 text-base whitespace-pre"
            data-dissolve=""
          >
            {dissolving.split(/(\s+)/).map((part, index) =>
              /^\s*$/.test(part) ? (
                part
              ) : (
                <span
                  key={index}
                  className="ui-dissolve inline-block"
                  style={{ animationDelay: `${(index / 2) * DISSOLVE_STAGGER_MS}ms` }}
                >
                  {part}
                </span>
              ),
            )}
          </span>
        ) : null}
        {value ? (
          <button
            type="button"
            onClick={clear}
            aria-label={t('home.findClear')}
            className="text-muted-foreground hover:text-foreground focus-visible:outline-ring absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md focus-visible:outline-3 [&_svg]:size-5"
          >
            <X aria-hidden="true" data-icon-swap="" />
          </button>
        ) : null}
      </div>
      <Button type="submit" variant="secondary">
        <Search aria-hidden="true" />
        <span className="max-[359px]:sr-only">{t('home.findSubmit')}</span>
      </Button>
    </form>
  );
}
