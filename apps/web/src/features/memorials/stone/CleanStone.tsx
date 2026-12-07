import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { HoldButton, type HoldState } from '@/components/ui/hold-button';
import { CaptchaError } from '@/core/captcha';
import { StoneError } from '@/core/stone';
import { playSound } from '@/features/sound/sound';
import { GardenHint } from '../GardenHint';
import { useFlash } from '../useFlash';

type CleanStoneProps = {
  name: string;
  level: number;
  cleanedToday: boolean;
  pending: boolean;
  onClean: () => Promise<unknown>;
  onHoldStateChange: (state: HoldState) => void;
};

export function CleanStone({
  name,
  level,
  cleanedToday,
  pending,
  onClean,
  onHoldStateChange,
}: CleanStoneProps) {
  const { t } = useTranslation();
  const hintId = useId();
  const aboutId = useId();
  const [flash, showFlash] = useFlash();

  function clean() {
    playSound('clean');
    onClean().catch((error: unknown) => {
      if (error instanceof StoneError && error.code === 'daily_limit')
        showFlash(t('memorial.stone.dailyLimit'));
      else if (error instanceof CaptchaError) toast.error(t('memorial.candles.captchaFailed'));
      else toast.error(t('memorial.stone.failed'));
    });
  }

  return (
    <>
      <HoldButton
        className="peer focus-visible:outline-ring absolute inset-0 cursor-pointer rounded-t-full focus-visible:outline-3 focus-visible:outline-offset-2"
        aria-label={t('memorial.stone.clean')}
        aria-describedby={`${aboutId} ${hintId}`}
        inactive={cleanedToday || pending}
        onHoldComplete={clean}
        onHoldStateChange={onHoldStateChange}
        onTap={() =>
          showFlash(cleanedToday ? t('memorial.stone.dailyLimit') : t('memorial.stone.hold'))
        }
        data-stone-button=""
        data-level={level.toFixed(2)}
        data-ack={flash === t('memorial.stone.dailyLimit') || undefined}
      >
        <svg
          viewBox="0 0 64 64"
          className="absolute top-[78%] left-1/2 size-14 -translate-x-1/2 -translate-y-1/2 -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            pathLength={1}
            className="candle-hold-ring stroke-gold fill-none"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </HoldButton>
      <GardenHint
        id={hintId}
        flash={flash}
        text={cleanedToday ? t('memorial.stone.cleanedToday') : t('memorial.stone.hold')}
        className="top-[57%] left-1/2 -translate-x-1/2"
      />
      <span id={aboutId} className="sr-only">
        {t('memorial.stone.about', { name })}
      </span>
    </>
  );
}
