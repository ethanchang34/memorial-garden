import { useTranslation } from 'react-i18next';
import { GardenHint } from '../GardenHint';

export function StonePhotoButton({
  caption,
  onOpen,
}: {
  caption: string | null;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <button
        type="button"
        aria-label={
          caption
            ? t('memorial.photos.byStoneLabel', { caption })
            : t('memorial.photos.byStoneUntitled')
        }
        data-stone-photo-button=""
        onClick={onOpen}
        className="peer focus-visible:outline-ring min-w-touch min-h-touch absolute top-1/2 left-1/2 size-full -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-lg focus-visible:outline-3 focus-visible:outline-offset-2"
      ></button>
      <GardenHint
        flash={null}
        text={t('memorial.photos.byStoneHint')}
        className="top-full left-1/2 mt-1 -translate-x-1/2"
      />
    </>
  );
}
