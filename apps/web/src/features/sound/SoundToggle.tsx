import { Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { setSoundEnabled, useSoundEnabled } from './sound';

export function SoundToggle() {
  const { t } = useTranslation();
  const enabled = useSoundEnabled();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t('sound.toggle')}
      aria-pressed={enabled}
      title={enabled ? t('sound.on') : t('sound.off')}
      onClick={() => setSoundEnabled(!enabled)}
      data-sound-toggle=""
    >
      {enabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
    </Button>
  );
}
