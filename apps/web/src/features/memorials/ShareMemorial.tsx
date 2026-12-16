import { Share2 } from 'lucide-react';
import { useId, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Swap } from '@/components/ui/swap';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { Memorial } from '@/core/memorial';

type ShareMemorialProps = {
  memorial: Memorial;
  open: boolean;
  justShared: boolean;
  onOpenChange: (open: boolean) => void;
};

function memorialUrl(slug: string): string {
  return new URL(`/m/${slug}`, window.location.origin).toString();
}

function canShareNatively(data: ShareData): boolean {
  return typeof navigator.share === 'function' && (navigator.canShare?.(data) ?? true);
}

function opensShareSheetFirst(data: ShareData): boolean {
  return canShareNatively(data) && window.matchMedia('(pointer: coarse)').matches;
}

type Petal = {
  x: number;
  y: number;
  turn: number;
  delay: number;
  size: number;
  color: string;
  at?: number;
};

const PETAL_COLORS = ['var(--color-rose)', 'var(--color-gold)', 'var(--color-blush)'];

const COPY_PETALS: readonly Petal[] = [
  { x: -92, y: -92, turn: -140, delay: 0, size: 16, color: 'var(--color-rose)' },
  { x: -50, y: -122, turn: 110, delay: 50, size: 13, color: 'var(--color-gold)' },
  { x: -16, y: -104, turn: -90, delay: 20, size: 17, color: 'var(--color-rose)' },
  { x: 10, y: -128, turn: 160, delay: 80, size: 14, color: 'var(--color-blush)' },
  { x: 28, y: -84, turn: -120, delay: 110, size: 15, color: 'var(--color-gold)' },
  { x: -118, y: -110, turn: 80, delay: 140, size: 13, color: 'var(--color-blush)' },
  { x: -70, y: -70, turn: 200, delay: 170, size: 12, color: 'var(--color-gold)' },
  { x: 22, y: -114, turn: -70, delay: 60, size: 12, color: 'var(--color-rose)' },
  { x: -34, y: -148, turn: 130, delay: 190, size: 14, color: 'var(--color-blush)' },
];

const SHARED_PETALS: readonly Petal[] = Array.from({ length: 16 }, (_, index) => ({
  at: 4 + index * 6,
  x: ((index * 37) % 49) - 24,
  y: -130 - ((index * 53) % 110),
  turn: (index % 2 === 0 ? 1 : -1) * (90 + ((index * 29) % 110)),
  delay: (index * 71) % 360,
  size: 12 + ((index * 5) % 6),
  color: PETAL_COLORS[index % PETAL_COLORS.length]!,
}));

function Petals({
  petals = COPY_PETALS,
  className = 'inset-0',
  delay = 0,
}: {
  petals?: readonly Petal[];
  className?: string;
  delay?: number;
}) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute ${className}`} data-petals="">
      {petals.map((petal, index) => (
        <span
          key={index}
          className="ui-petal absolute top-1/2 block rounded-[60%_0_60%_0] shadow-sm"
          style={
            {
              background: petal.color,
              left: `${petal.at ?? 50}%`,
              width: petal.size,
              height: petal.size,
              marginLeft: -petal.size / 2,
              marginTop: -petal.size / 2,
              animationDelay: `${petal.delay + delay}ms`,
              '--petal-x': `${petal.x}px`,
              '--petal-y': `${petal.y}px`,
              '--petal-turn': `${petal.turn}deg`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

export function ShareMemorial({ memorial, open, justShared, onOpenChange }: ShareMemorialProps) {
  const { t } = useTranslation();
  const linkId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [petals, setPetals] = useState(0);
  const [sheetPetals, setSheetPetals] = useState(0);
  const url = memorialUrl(memorial.slug);
  const data: ShareData = {
    title: memorial.fullName,
    text: t('memorial.share.text', { name: memorial.fullName }),
    url,
  };

  async function shareNatively() {
    try {
      await navigator.share(data);
      setSheetPetals((count) => count + 1);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      onOpenChange(true);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setPetals((count) => count + 1);
      toast(t('memorial.share.copied'));
    } catch {
      input.current?.select();
      toast(t('memorial.share.copyManually'));
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        size="small"
        onClick={() => {
          if (opensShareSheetFirst(data)) void shareNatively();
          else onOpenChange(true);
        }}
        className="relative overflow-visible"
        data-share-button=""
      >
        {sheetPetals > 0 ? <Petals key={sheetPetals} /> : null}
        <Share2 className="size-4" aria-hidden="true" />
        {t('memorial.share.button')}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            setCopied(false);
            setPetals(0);
          }
          onOpenChange(next);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {justShared ? t('memorial.share.sharedTitle') : t('memorial.share.title')}
            </DialogTitle>
            <DialogDescription>{t('memorial.share.body')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <label htmlFor={linkId} className="text-sm font-medium">
              {t('memorial.share.linkLabel')}
            </label>
            <Input
              ref={input}
              id={linkId}
              readOnly
              value={url}
              onFocus={(event) => event.currentTarget.select()}
            />
          </div>
          <DialogFooter>
            {canShareNatively(data) ? (
              <Button variant="secondary" onClick={() => void shareNatively()}>
                {t('memorial.share.native')}
              </Button>
            ) : null}
            <Button onClick={() => void copy()} className="relative overflow-visible">
              {petals > 0 ? <Petals key={petals} /> : null}
              <Swap
                id={copied ? 'copied' : 'copy'}
                className="leading-none"
                reserve={[t('memorial.share.copy'), t('memorial.share.copiedButton')]}
              >
                {copied ? t('memorial.share.copiedButton') : t('memorial.share.copy')}
              </Swap>
            </Button>
          </DialogFooter>
          {justShared ? (
            <Petals petals={SHARED_PETALS} className="inset-x-0 bottom-0 z-10 h-0" delay={280} />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
