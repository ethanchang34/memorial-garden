import { Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDateFormat } from '@/app/useDateFormat';
import { SEARCH_MAX_LENGTH, searchQuery, type Memorial } from '@/core/memorial';
import { cn } from '@/lib/utils';
import { CardPicture } from './MemorialCard';
import { useMemorialSearch } from './useBrowse';

export const SEARCH_TYPING_PAUSE_MS = 300;
const DISSOLVE_MS = 240;
const DISSOLVE_STAGGER_MS = 40;
const SUGGESTION_LIMIT = 5;

export function SearchForm({
  initial = '',
  autoFocus = false,
  onSearch,
  suggest = false,
}: {
  initial?: string;
  autoFocus?: boolean;
  onSearch?: (query: string) => void;
  suggest?: boolean;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const inputId = useId();
  const [value, setValue] = useState(initial);
  const sent = useRef(initial);
  const field = useRef<HTMLInputElement>(null);
  const [dissolving, setDissolving] = useState<string | null>(null);
  const listId = useId();
  const [typed, setTyped] = useState(initial);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);
  const found = useMemorialSearch(suggest ? searchQuery(typed) : null);
  const suggestions =
    suggest && searchQuery(typed) !== null ? (found.data ?? []).slice(0, SUGGESTION_LIMIT) : [];
  const open = focused && !dismissed && suggestions.length > 0 && value.trim() !== '';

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
    if (!suggest) return undefined;
    const timer = window.setTimeout(() => setTyped(value.trim()), SEARCH_TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [value, suggest]);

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

  function goTo(memorial: Memorial) {
    void navigate(`/m/${memorial.slug}`);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!suggest) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (suggestions.length === 0) return;
      event.preventDefault();
      setDismissed(false);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => {
        const next = current + step;
        if (next < -1) return suggestions.length - 1;
        if (next >= suggestions.length) return -1;
        return next;
      });
    } else if (event.key === 'Enter' && open && active >= 0) {
      const chosen = suggestions[active];
      if (!chosen) return;
      event.preventDefault();
      goTo(chosen);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setDismissed(true);
      setActive(-1);
    }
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
    <form role="search" onSubmit={onSubmit} className="relative flex w-full max-w-md gap-2">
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
            setDismissed(false);
            setActive(-1);
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setActive(-1);
          }}
          {...(suggest
            ? {
                role: 'combobox',
                'aria-autocomplete': 'list' as const,
                'aria-expanded': open,
                'aria-controls': listId,
                'aria-activedescendant': open && active >= 0 ? `${listId}-${active}` : undefined,
              }
            : {})}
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
      {suggest ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={t('home.suggestionsLabel')}
          hidden={!open}
          className="border-border bg-popover text-popover-foreground shadow-lift absolute top-full right-0 left-0 z-30 mt-2 flex flex-col gap-0.5 rounded-lg border p-1.5"
          data-suggestions=""
        >
          {open
            ? suggestions.map((memorial, index) => (
                <Suggestion
                  key={memorial.id}
                  id={`${listId}-${index}`}
                  memorial={memorial}
                  active={index === active}
                  onChoose={() => goTo(memorial)}
                  onHover={() => setActive(index)}
                />
              ))
            : null}
        </ul>
      ) : null}
      <Button type="submit" variant="secondary">
        <Search aria-hidden="true" />
        <span className="max-[359px]:sr-only">{t('home.findSubmit')}</span>
      </Button>
    </form>
  );
}

function Suggestion({
  id,
  memorial,
  active,
  onChoose,
  onHover,
}: {
  id: string;
  memorial: Memorial;
  active: boolean;
  onChoose: () => void;
  onHover: () => void;
}) {
  const format = useDateFormat();
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onChoose}
      onMouseMove={onHover}
      className={cn(
        'min-h-touch flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5',
        active && 'bg-accent text-accent-foreground',
      )}
      data-suggestion=""
    >
      <CardPicture memorial={memorial} size="small" />
      <span className="flex min-w-0 flex-col">
        <span className="font-display truncate text-lg">{memorial.fullName}</span>
        <span className="text-muted-foreground text-sm">
          {format.lifespan(memorial.born, memorial.died)}
        </span>
      </span>
    </li>
  );
}
