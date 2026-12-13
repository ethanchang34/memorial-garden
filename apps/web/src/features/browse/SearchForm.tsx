import { Search } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEARCH_MAX_LENGTH } from '@/core/memorial';

export const SEARCH_TYPING_PAUSE_MS = 300;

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
      <Input
        ref={field}
        id={inputId}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={SEARCH_MAX_LENGTH}
        placeholder={t('home.findPlaceholder')}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <Button type="submit" variant="secondary">
        <Search aria-hidden="true" />
        <span className="max-[359px]:sr-only">{t('home.findSubmit')}</span>
      </Button>
    </form>
  );
}
