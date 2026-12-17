import { Music, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Swap } from '@/components/ui/swap';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { setSoundEnabled, useSoundEnabled } from './sound';

export function SoundToggle() {
  const { t } = useTranslation();
  const music = useSoundEnabled('music');
  const effects = useSoundEnabled('effects');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('sound.menu')}
          title={music ? t('sound.menu') : t('sound.musicOff')}
          data-sound-toggle=""
          data-music={music ? 'on' : 'off'}
        >
          <Swap id={music ? 'on' : 'off'} className="relative" data-music-icon="">
            <span className="relative grid place-items-center" aria-hidden="true">
              <Music />
              {music ? null : (
                <span className="absolute h-6 w-0.5 rotate-45 rounded-full bg-current" />
              )}
            </span>
          </Swap>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent data-sound-toggle="">
        <DropdownMenuCheckboxItem
          checked={music}
          onCheckedChange={(next) => {
            setSoundEnabled('music', next);
          }}
          onSelect={(event) => event.preventDefault()}
        >
          <Music aria-hidden="true" />
          {t('sound.music')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={effects}
          onCheckedChange={(next) => setSoundEnabled('effects', next)}
          onSelect={(event) => event.preventDefault()}
        >
          <Sparkles aria-hidden="true" />
          {t('sound.effects')}
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
