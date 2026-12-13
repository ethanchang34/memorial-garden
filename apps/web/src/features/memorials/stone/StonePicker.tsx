import { useTranslation } from 'react-i18next';
import {
  STONE_CARVINGS,
  STONE_SHAPE_IDS,
  type StoneCarving,
  type StoneShape,
} from '@/core/memorial';
import { CarvingMark, StoneThumb } from '@/features/garden/StoneThumb';
import { hasCarving } from '@/features/garden/stoneShapes';
import { cn } from '@/lib/utils';

const CARD =
  'min-h-touch border-border bg-card shadow-soft has-[:focus-visible]:outline-ring flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-3 text-center has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2';

export function StonePicker({
  shape,
  carving,
  onShapeChange,
  onCarvingChange,
  disabled = false,
}: {
  shape: StoneShape;
  carving: StoneCarving;
  onShapeChange: (shape: StoneShape) => void;
  onCarvingChange: (carving: StoneCarving) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="border-border flex flex-col gap-5 border-t pt-6" data-stone-picker="">
      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="float-left mb-1 text-xl">{t('memorial.stone.heading')}</legend>
        <div className="clear-left grid grid-cols-3 gap-3 sm:grid-cols-5">
          {STONE_SHAPE_IDS.map((value) => (
            <label
              key={value}
              className={cn(CARD, shape === value && 'border-primary ring-primary ring-2')}
            >
              <input
                type="radio"
                name="stone-shape"
                className="sr-only"
                checked={shape === value}
                disabled={disabled}
                onChange={() => onShapeChange(value)}
              />
              <StoneThumb shape={value} carving={carving} className="h-16 w-14" />
              <span className="text-sm font-bold">{t(`memorial.stone.shapes.${value}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {hasCarving(shape) ? (
        <fieldset className="flex min-w-0 flex-col gap-3" data-carving-picker="">
          <legend className="float-left mb-1 text-lg">{t('memorial.stone.carvingHeading')}</legend>
          <div className="clear-left grid grid-cols-3 gap-3 sm:grid-cols-4">
            {STONE_CARVINGS.map((value) => (
              <label
                key={value}
                className={cn(CARD, carving === value && 'border-primary ring-primary ring-2')}
              >
                <input
                  type="radio"
                  name="stone-carving"
                  className="sr-only"
                  checked={carving === value}
                  disabled={disabled}
                  onChange={() => onCarvingChange(value)}
                />
                <CarvingMark carving={value} className="size-12" />
                <span className="text-sm font-bold">{t(`memorial.stone.carvings.${value}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
    </div>
  );
}
