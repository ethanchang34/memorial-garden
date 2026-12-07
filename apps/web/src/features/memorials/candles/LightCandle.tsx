import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { HoldButton, type HoldState } from '@/components/ui/hold-button';
import { CaptchaError } from '@/core/captcha';
import { CandleError, type CandleState } from '@/core/candles';
import { playSound } from '@/features/sound/sound';
import { cn } from '@/lib/utils';
import { GardenHint } from '../GardenHint';
import { useFlash } from '../useFlash';

type LightCandleProps = {
  name: string;
  state: CandleState;
  pending: boolean;
  onLight: () => Promise<unknown>;
  onHoldStateChange: (state: HoldState) => void;
};

export function LightCandle({
  name,
  state,
  pending,
  onLight,
  onHoldStateChange,
}: LightCandleProps) {
  const { t } = useTranslation();
  const hintId = useId();
  const done = state.litToday;
  const [flash, showFlash] = useFlash();

  function light() {
    playSound('candle');
    onLight().catch((error: unknown) => {
      if (error instanceof CandleError && error.code === 'daily_limit')
        showFlash(t('memorial.candles.dailyLimit'));
      else if (error instanceof CaptchaError) toast.error(t('memorial.candles.captchaFailed'));
      else toast.error(t('memorial.candles.failed'));
    });
  }

  return (
    <>
      <HoldButton
        className={cn(
          'peer focus-visible:outline-ring absolute top-0 left-0 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-2',
          'cursor-pointer',
        )}
        aria-label={t('memorial.candles.light')}
        aria-describedby={hintId}
        inactive={done || pending}
        onHoldComplete={light}
        onHoldStateChange={onHoldStateChange}
        onTap={() =>
          showFlash(done ? t('memorial.candles.dailyLimit') : t('memorial.candles.hold'))
        }
        data-candle-button=""
        data-ack={flash === t('memorial.candles.dailyLimit') || undefined}
      >
        <svg viewBox="0 0 64 64" className="size-full -rotate-90" aria-hidden="true">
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
        text={done ? t('memorial.candles.litToday') : t('memorial.candles.hold')}
        className="right-[-2.5rem] bottom-12 md:top-12 md:right-auto md:bottom-auto md:left-0 md:-translate-x-1/2"
      />
      <span role="status" className="sr-only">
        {state.lit > 0 ? t('memorial.candles.burning', { count: state.lit, name }) : ''}
      </span>
    </>
  );
}
