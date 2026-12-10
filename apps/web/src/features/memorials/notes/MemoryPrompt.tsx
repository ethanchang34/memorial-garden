import { Lightbulb, RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

export function GiveIdeaButton({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  return (
    <Button type="button" variant="ghost" size="small" onClick={onOpen} data-give-idea="">
      <Lightbulb aria-hidden="true" />
      {t('memorial.notes.prompts.open')}
    </Button>
  );
}

export function MemoryPrompt({
  promptId,
  question,
  canSwap,
  onAnother,
  onClose,
}: {
  promptId: string;
  question: string;
  canSwap: boolean;
  onAnother: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      className="bg-muted flex items-start gap-2 rounded-lg py-1 pr-1 pl-4"
      data-memory-prompt={promptId}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-2">
        <p className="font-display text-lg leading-snug" aria-live="polite">
          {question}
        </p>
        {canSwap ? (
          <div className="-ml-3 flex flex-wrap gap-1">
            <Button type="button" variant="ghost" size="small" onClick={onAnother}>
              <RefreshCw aria-hidden="true" />
              {t('memorial.notes.prompts.another')}
            </Button>
          </div>
        ) : null}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t('memorial.notes.prompts.close')}
        onClick={onClose}
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}
