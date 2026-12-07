import { Search } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEARCH_MAX_LENGTH } from '@/core/memorial';

export function SearchForm({
  initial = '',
  autoFocus = false,
}: {
  initial?: string;
  autoFocus?: boolean;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const inputId = useId();
  const [value, setValue] = useState(initial);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void navigate(`/browse?q=${encodeURIComponent(value.trim())}`);
  }

  return (
    <form role="search" onSubmit={onSubmit} className="flex w-full max-w-md gap-2">
      <label htmlFor={inputId} className="sr-only">
        {t('home.findLabel')}
      </label>
      <Input
        id={inputId}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        autoFocus={autoFocus}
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
