import { useTranslation } from 'react-i18next';
import { companionAnimal, type Companion } from '@/core/memorial';
import { GardenHint } from '../GardenHint';

export function PetCompanion({
  companion,
  onPet,
}: {
  companion: Exclude<Companion, 'none'>;
  onPet: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <button
        type="button"
        aria-label={t(`memorial.companion.animals.${companionAnimal(companion)}.pet`)}
        data-pet-button=""
        onClick={onPet}
        className="peer focus-visible:outline-ring min-w-touch min-h-touch absolute top-1/2 left-1/2 size-full -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-2"
      ></button>
      <GardenHint
        flash={null}
        text={t(`memorial.companion.animals.${companionAnimal(companion)}.pet`)}
        className="top-full left-1/2 mt-1 -translate-x-1/2"
      />
    </>
  );
}
