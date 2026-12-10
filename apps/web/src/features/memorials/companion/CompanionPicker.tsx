import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { COMPANIONS, type Companion, type Memorial } from '@/core/memorial';
import { cn } from '@/lib/utils';
import { useSetCompanion } from '../useMemorials';

export function CompanionPicker({ memorial }: { memorial: Memorial }) {
  const { t } = useTranslation();
  const save = useSetCompanion(memorial.slug);

  function choose(companion: Companion) {
    if (companion === memorial.companion) return;
    save.mutate(
      { id: memorial.id, companion },
      {
        onSuccess: () => toast(t('memorial.companion.saved')),
        onError: () => toast.error(t('memorial.companion.failed')),
      },
    );
  }

  return (
    <fieldset className="border-border flex flex-col gap-3 border-t pt-6" data-companion-picker="">
      <legend className="float-left mb-1 text-xl">{t('memorial.companion.heading')}</legend>
      <p className="text-muted-foreground clear-left leading-relaxed">
        {t('memorial.companion.intro')}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {COMPANIONS.map((companion) => (
          <label
            key={companion}
            className={cn(
              'min-h-touch border-border bg-card shadow-soft has-[:focus-visible]:outline-ring flex cursor-pointer flex-col gap-1 rounded-xl border p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2',
              memorial.companion === companion && 'border-primary ring-primary ring-2',
            )}
          >
            <input
              type="radio"
              name="companion"
              className="sr-only"
              checked={memorial.companion === companion}
              disabled={save.isPending}
              onChange={() => choose(companion)}
            />
            <span className="font-bold">{t(`memorial.companion.options.${companion}.label`)}</span>
            <span className="text-muted-foreground text-sm">
              {t(`memorial.companion.options.${companion}.help`)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
