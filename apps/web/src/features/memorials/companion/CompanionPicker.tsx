import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  COMPANION_ANIMALS,
  companionAnimal,
  type Companion,
  type CompanionAnimal,
  type Memorial,
} from '@/core/memorial';
import { CompanionPreview } from '@/features/garden/CompanionPreview';
import { cn } from '@/lib/utils';
import { useSetCompanion } from '../useMemorials';

const ANIMALS = Object.keys(COMPANION_ANIMALS) as CompanionAnimal[];

const CARD =
  'min-h-touch border-border bg-card shadow-soft has-[:focus-visible]:outline-ring flex cursor-pointer items-center gap-3 rounded-xl border p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2';

export function CompanionPicker({ memorial }: { memorial: Memorial }) {
  const { t } = useTranslation();
  const save = useSetCompanion(memorial.slug);
  const current = memorial.companion;
  const currentAnimal = companionAnimal(current);
  const coats: readonly Companion[] = COMPANION_ANIMALS[currentAnimal];

  function choose(companion: Companion) {
    if (companion === current) return;
    save.mutate(
      { id: memorial.id, companion },
      {
        onSuccess: () => toast(t('memorial.companion.saved')),
        onError: () => toast.error(t('memorial.companion.failed')),
      },
    );
  }

  function chooseAnimal(animal: CompanionAnimal) {
    if (animal !== currentAnimal) choose(COMPANION_ANIMALS[animal][0]);
  }

  return (
    <div className="border-border flex flex-col gap-5 border-t pt-6" data-companion-picker="">
      <fieldset className="flex flex-col gap-3">
        <legend className="float-left mb-1 text-xl">{t('memorial.companion.heading')}</legend>
        <p className="text-muted-foreground clear-left leading-relaxed">
          {t('memorial.companion.intro')}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {ANIMALS.map((animal) => {
            const shown = animal === currentAnimal ? current : COMPANION_ANIMALS[animal][0];
            return (
              <label
                key={animal}
                className={cn(
                  CARD,
                  currentAnimal === animal && 'border-primary ring-primary ring-2',
                )}
              >
                <input
                  type="radio"
                  name="companion-animal"
                  className="sr-only"
                  checked={currentAnimal === animal}
                  disabled={save.isPending}
                  onChange={() => chooseAnimal(animal)}
                />
                {shown === 'none' ? null : <CompanionPreview companion={shown} />}
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-bold">
                    {t(`memorial.companion.animals.${animal}.label`)}
                  </span>
                  <span className="text-muted-foreground text-sm">
                    {t(`memorial.companion.animals.${animal}.help`)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      {coats.length > 1 ? (
        <fieldset className="flex flex-col gap-3" data-coat-picker="">
          <legend className="float-left mb-1 text-lg">
            {t(`memorial.companion.coatHeading.${currentAnimal}`)}
          </legend>
          <div className="clear-left grid grid-cols-2 gap-3 sm:grid-cols-3">
            {coats.map((coat) => (
              <label
                key={coat}
                className={cn(
                  CARD,
                  'flex-col gap-1 p-3 text-center',
                  current === coat && 'border-primary ring-primary ring-2',
                )}
              >
                <input
                  type="radio"
                  name="companion-coat"
                  className="sr-only"
                  checked={current === coat}
                  disabled={save.isPending}
                  onChange={() => choose(coat)}
                />
                {coat === 'none' ? null : <CompanionPreview companion={coat} />}
                <span className="text-sm font-bold">{t(`memorial.companion.coats.${coat}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
    </div>
  );
}
