import { Lightbulb, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { MEMORY_PROMPT_COUNT, firstName, promptKey } from '@/core/memoryPrompts';

export function ShowPromptsButton({ onShow }: { onShow: () => void }) {
  const { t } = useTranslation();
  return (
    <Button type="button" variant="ghost" size="small" onClick={onShow} data-show-prompts="">
      <Lightbulb aria-hidden="true" />
      {t('memorial.notes.prompts.show')}
    </Button>
  );
}

export function MemoryPrompt({
  name,
  onUse,
  onHide,
}: {
  name: string;
  onUse?: (opener: string) => void;
  onHide: () => void;
}) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(() => Math.floor(Math.random() * MEMORY_PROMPT_COUNT));
  const key = promptKey(index);
  const values = { name: firstName(name), interpolation: { escapeValue: false } };

  return (
    <div
      className="bg-muted flex items-start gap-2 rounded-lg py-1 pr-1 pl-4"
      data-memory-prompt={key}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-2">
        <p className="text-muted-foreground text-sm">{t('memorial.notes.prompts.label')}</p>
        <p className="font-display text-lg leading-snug" aria-live="polite">
          {t(`memorial.notes.prompts.items.${key}.question`, values)}
        </p>
        <div className="-ml-3 flex flex-wrap gap-1">
          {onUse ? (
            <Button
              type="button"
              variant="ghost"
              size="small"
              onClick={() => onUse(t(`memorial.notes.prompts.items.${key}.opener`, values))}
            >
              {t('memorial.notes.prompts.use')}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="small"
            onClick={() => setIndex((current) => current + 1)}
          >
            <RefreshCw aria-hidden="true" />
            {t('memorial.notes.prompts.another')}
          </Button>
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t('memorial.notes.prompts.hide')}
        onClick={onHide}
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}
