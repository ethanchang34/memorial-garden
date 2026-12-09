import { Download, Mic, Square } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDateFormat } from '@/app/useDateFormat';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Memorial } from '@/core/memorial';
import { MemoError, memoClock, memosLeft, MEMO_MAX_MS, type VoiceMemo } from '@/core/memos';
import { useSession } from '@/features/auth/session';
import { useAuthActions } from '@/features/auth/useAuthActions';
import { cn } from '@/lib/utils';
import { KeepsakeString, PaperSlip, type StringItem } from '../objects/KeepsakeString';
import { MemoPlayer } from './MemoPlayer';
import { ReportForm } from '../report/ReportForm';
import { useMemoActions, useMemoUrl, useRecorder } from './useMemos';
import { MemoryPrompt, ShowPromptsButton } from '../notes/MemoryPrompt';
import { usePromptsHidden } from '../notes/usePromptsHidden';

type MemosStringProps = {
  memorial: Memorial;
  memos: VoiceMemo[];
  loading: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: 'left' | 'right';
  title: string;
  onCloseAutoFocus: (event: Event) => void;
};

export function MemosString({
  memorial,
  memos,
  loading,
  open,
  onOpenChange,
  side,
  title,
  onCloseAutoFocus,
}: MemosStringProps) {
  const { t } = useTranslation();
  const session = useSession();
  const userId = session.status === 'signed-in' ? session.user.id : null;
  const isOwner = userId !== null && userId === memorial.ownerId;
  const [recording, setRecording] = useState(false);

  const items: StringItem[] =
    loading || memos.length === 0
      ? [
          {
            key: 'empty',
            node: (
              <PaperSlip className="items-center justify-center text-center">
                <p className="text-muted-foreground">
                  {loading ? t('common.loading') : t('memorial.objects.memos.empty')}
                </p>
              </PaperSlip>
            ),
          },
        ]
      : memos.map((memo) => ({
          key: memo.id,
          node: (
            <MemoSlip
              memorial={memorial}
              memo={memo}
              mine={memo.authorId === userId}
              isOwner={isOwner}
            />
          ),
        }));

  return (
    <KeepsakeString
      open={open}
      onOpenChange={onOpenChange}
      kind="memos"
      side={side}
      title={title}
      items={items}
      onCloseAutoFocus={onCloseAutoFocus}
      showPager={memos.length > 0}
      action={
        session.status === 'unavailable' ? null : (
          <Button size="small" onClick={() => setRecording(true)}>
            <Mic className="size-4" aria-hidden="true" />
            {t('memorial.memos.record')}
          </Button>
        )
      }
    >
      <Dialog open={recording} onOpenChange={setRecording}>
        <DialogContent aria-describedby={undefined} data-keep-open="">
          <DialogHeader>
            <DialogTitle>{t('memorial.memos.record')}</DialogTitle>
          </DialogHeader>
          {session.status === 'signed-in' ? (
            <Recorder
              memorial={memorial}
              left={memosLeft(memos, userId)}
              onDone={() => setRecording(false)}
            />
          ) : (
            <SignInPrompt />
          )}
        </DialogContent>
      </Dialog>
    </KeepsakeString>
  );
}

function MemoSlip({
  memorial,
  memo,
  mine,
  isOwner,
}: {
  memorial: Memorial;
  memo: VoiceMemo;
  mine: boolean;
  isOwner: boolean;
}) {
  const { t } = useTranslation();
  const format = useDateFormat();
  const { remove, hide } = useMemoActions(memorial.id);
  const [reporting, setReporting] = useState(false);
  const canManage = mine || isOwner;
  const privateCopy = canManage && (memo.hidden || memorial.status !== 'published');
  const src = useMemoUrl(memo, privateCopy);
  const name = mine ? t('memorial.memos.you') : (memo.authorName ?? t('memorial.memos.someone'));

  return (
    <PaperSlip className={cn('gap-3', memo.hidden && 'opacity-75')} data-memo={memo.id}>
      <span className="text-muted-foreground flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="text-foreground font-medium">{t('memorial.memos.by', { name })}</span>
        <time dateTime={memo.createdAt}>{format.timestamp(memo.createdAt)}</time>
      </span>
      {src ? <MemoPlayer memo={memo} src={src} label={name} /> : null}
      {memo.hidden ? (
        <span className="bg-muted text-foreground self-start rounded-full px-2 py-0.5 text-xs">
          {t('memorial.memos.hiddenLabel')}
        </span>
      ) : null}
      {canManage ? (
        <span className="mt-auto flex flex-wrap gap-1">
          {src ? (
            <Button asChild size="small" variant="ghost">
              <a href={src} download={`memo-${memo.id}`}>
                <Download className="size-4" aria-hidden="true" />
                {t('memorial.memos.download')}
              </a>
            </Button>
          ) : null}
          {isOwner ? (
            <Button
              size="small"
              variant="ghost"
              disabled={hide.isPending}
              onClick={() =>
                hide.mutate(
                  { memoId: memo.id, hidden: !memo.hidden },
                  {
                    onSuccess: () =>
                      toast(memo.hidden ? t('memorial.memos.shown') : t('memorial.memos.hidden')),
                    onError: () => toast.error(t('memorial.memos.failed')),
                  },
                )
              }
            >
              {memo.hidden ? t('memorial.memos.show') : t('memorial.memos.hide')}
            </Button>
          ) : null}
          <Button
            size="small"
            variant="ghost"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(memo.id, {
                onSuccess: () => toast(t('memorial.memos.deleted')),
                onError: () => toast.error(t('memorial.memos.failed')),
              })
            }
          >
            {t('memorial.memos.delete')}
          </Button>
        </span>
      ) : (
        <span className="mt-auto flex">
          <Button size="small" variant="ghost" onClick={() => setReporting(true)}>
            {t('memorial.report.button')}
          </Button>
        </span>
      )}
      <Dialog open={reporting} onOpenChange={setReporting}>
        <DialogContent aria-describedby={undefined} data-keep-open="">
          <DialogHeader>
            <DialogTitle>{t('memorial.report.titles.voice_memo')}</DialogTitle>
          </DialogHeader>
          <ReportForm target="voice_memo" targetId={memo.id} onDone={() => setReporting(false)} />
        </DialogContent>
      </Dialog>
    </PaperSlip>
  );
}

function Recorder({
  memorial,
  left,
  onDone,
}: {
  memorial: Memorial;
  left: number;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { state, start, stop, reset } = useRecorder();
  const { upload } = useMemoActions(memorial.id);
  const [promptsOff, setPromptsOff] = usePromptsHidden();
  const speaking = state.status === 'idle' || state.status === 'recording';

  if (left === 0) return <p>{t('memorial.memos.noneLeft')}</p>;

  function save() {
    if (state.status !== 'recorded') return;
    upload.mutate(
      { blob: state.blob, durationMs: state.durationMs },
      {
        onSuccess: () => {
          toast(t('memorial.memos.added'));
          reset();
          onDone();
        },
        onError: (error) =>
          toast.error(
            t(`memorial.memos.errors.${error instanceof MemoError ? error.code : 'unknown'}`),
          ),
      },
    );
  }

  return (
    <div className="flex flex-col gap-4" data-recorder={state.status}>
      <DialogDescription>
        {t('memorial.memos.intro', { name: memorial.fullName })}
      </DialogDescription>
      <p className="text-muted-foreground text-sm">{t('memorial.memos.left', { count: left })}</p>
      {state.status === 'unsupported' ? (
        <p role="alert">{t('memorial.memos.unsupported')}</p>
      ) : null}
      {state.status === 'denied' ? <p role="alert">{t('memorial.memos.denied')}</p> : null}
      {speaking && !promptsOff ? (
        <MemoryPrompt name={memorial.fullName} onHide={() => setPromptsOff(true)} />
      ) : null}
      {state.status === 'recording' ? (
        <div className="flex flex-col gap-2">
          <p role="status" className="font-bold">
            {t('memorial.memos.recording', { time: memoClock(state.elapsedMs) })}
          </p>
          <div className="bg-muted h-2 overflow-hidden rounded-full" aria-hidden="true">
            <div
              className="bg-primary h-full rounded-full"
              style={{ width: `${Math.min(100, (state.elapsedMs / MEMO_MAX_MS) * 100)}%` }}
            />
          </div>
        </div>
      ) : null}
      {state.status === 'recorded' ? (
        <audio
          controls
          src={state.url}
          className="w-full"
          aria-label={t('memorial.memos.record')}
        />
      ) : null}
      <DialogFooter>
        {state.status === 'recording' ? (
          <Button onClick={stop}>
            <Square className="size-4" aria-hidden="true" />
            {t('memorial.memos.stop')}
          </Button>
        ) : state.status === 'recorded' ? (
          <>
            <Button variant="ghost" onClick={reset} disabled={upload.isPending}>
              {t('memorial.memos.again')}
            </Button>
            <Button onClick={save} disabled={upload.isPending}>
              {upload.isPending ? t('memorial.memos.saving') : t('memorial.memos.save')}
            </Button>
          </>
        ) : (
          <>
            {promptsOff && state.status === 'idle' ? (
              <ShowPromptsButton onShow={() => setPromptsOff(false)} />
            ) : null}
            <Button onClick={() => void start()}>
              <Mic className="size-4" aria-hidden="true" />
              {t('memorial.memos.start')}
            </Button>
          </>
        )}
      </DialogFooter>
    </div>
  );
}

function SignInPrompt() {
  const { t } = useTranslation();
  const { signIn, pending } = useAuthActions();
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="leading-relaxed">{t('memorial.memos.signInPrompt')}</p>
      <Button onClick={() => void signIn()} disabled={pending}>
        {t('auth.signIn')}
      </Button>
    </div>
  );
}
