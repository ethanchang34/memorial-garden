import { PenLine } from 'lucide-react';
import { useRef, useState, type MouseEvent } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDateFormat } from '@/app/useDateFormat';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { NumberPop } from '@/components/ui/number-pop';
import type { Memorial } from '@/core/memorial';
import type { Note } from '@/core/notes';
import { useSession } from '@/features/auth/session';
import { useAuthActions } from '@/features/auth/useAuthActions';
import { cn } from '@/lib/utils';
import { KeepsakeString, PaperSlip, type StringItem } from '../objects/KeepsakeString';
import { useGrowFrom } from '../objects/useGrowFrom';
import { NoteCard, NoteForm } from './NoteCard';
import { useNoteActions } from './useNotes';

const slipFocus =
  'group/slip focus-visible:outline-ring block w-full cursor-pointer rounded-sm text-left focus-visible:outline-3 focus-visible:outline-offset-4';
const slipLift =
  'transition-transform duration-300 ease-out can-hover:group-hover/slip:-translate-y-1.5 can-hover:group-hover/slip:scale-[1.03] group-focus-visible/slip:-translate-y-1.5 group-focus-visible/slip:scale-[1.03] group-active/slip:translate-y-0 group-active/slip:scale-[0.98] motion-reduce:transform-none';

type NotesStringProps = {
  memorial: Memorial;
  notes: Note[];
  loading: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: 'left' | 'right';
  title: string;
  onCloseAutoFocus: (event: Event) => void;
};

export function NotesString({
  memorial,
  notes,
  loading,
  open,
  onOpenChange,
  side,
  title,
  onCloseAutoFocus,
}: NotesStringProps) {
  const { t } = useTranslation();
  const format = useDateFormat();
  const session = useSession();
  const { create } = useNoteActions(memorial.id);
  const [writing, setWriting] = useState(false);
  const [readingId, setReadingId] = useState<string | null>(null);
  const { remember: growFrom, contentRef: growInto, close: shrinkBack } = useGrowFrom();
  const [posted, setPosted] = useState(0);
  const [arrivingId, setArrivingId] = useState<string | null>(null);
  const [arrivingFrom, setArrivingFrom] = useState<DOMRect | null>(null);
  const [mineOnly, setMineOnly] = useState(false);
  const composer = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const remember = (event: MouseEvent<HTMLElement>) => {
    opener.current = event.currentTarget;
  };
  const returnFocus = (event: Event) => {
    event.preventDefault();
    const target = opener.current?.isConnected ? opener.current : null;
    (target ?? document.querySelector<HTMLElement>('[data-string="notes"] button'))?.focus();
  };
  const userId = session.status === 'signed-in' ? session.user.id : null;
  const isOwner = userId !== null && userId === memorial.ownerId;
  const reading = notes.find((note) => note.id === readingId) ?? null;
  const authorOf = (note: Note) =>
    note.authorId === userId
      ? t('memorial.notes.you')
      : (note.authorName ?? t('memorial.notes.someone'));

  const mineCount = userId === null ? 0 : notes.filter((note) => note.authorId === userId).length;
  const canFilter = mineCount > 0 && mineCount < notes.length;
  const showingMine = mineOnly && canFilter;
  const shown = showingMine ? notes.filter((note) => note.authorId === userId) : notes;

  const items: StringItem[] = [];
  if (loading || notes.length === 0)
    items.push({
      key: 'empty',
      node: (
        <PaperSlip className="items-center justify-center text-center">
          <p className="text-muted-foreground">
            {loading ? t('common.loading') : t('memorial.notes.emptyInvite')}
          </p>
        </PaperSlip>
      ),
    });

  for (const note of shown) {
    const mine = note.authorId === userId;
    const hidden = note.status === 'hidden_by_owner';
    items.push({
      key: note.id,
      arriving: note.id === arrivingId,
      arrivingFrom: note.id === arrivingId ? arrivingFrom : null,
      node: (
        <button
          type="button"
          className={slipFocus}
          onClick={(event) => {
            remember(event);
            growFrom(event.currentTarget);
            setReadingId(note.id);
          }}
          data-note={note.id}
          data-mine={mine || undefined}
        >
          <PaperSlip className={cn(slipLift, hidden && 'opacity-75')}>
            {mine ? (
              <span
                aria-hidden="true"
                className="bg-gold/70 absolute -top-1 left-4 h-3 w-10 -rotate-3 rounded-[1px]"
              />
            ) : null}
            <span className="text-muted-foreground flex flex-wrap items-baseline gap-x-2 text-sm">
              <span className="text-foreground font-medium">{authorOf(note)}</span>
              <time dateTime={note.createdAt}>{format.timestamp(note.createdAt)}</time>
            </span>
            <span className="line-clamp-6 leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
              {note.body}
            </span>
            {hidden ? (
              <span className="bg-muted text-foreground mt-auto self-start rounded-sm px-2 py-0.5 text-xs">
                {t('memorial.notes.hiddenLabel')}
              </span>
            ) : null}
          </PaperSlip>
        </button>
      ),
    });
  }

  return (
    <KeepsakeString
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setArrivingId(null);
          setMineOnly(false);
        }
        onOpenChange(next);
      }}
      kind="notes"
      side={side}
      title={title}
      items={items}
      resetKey={`${posted}-${showingMine}`}
      onCloseAutoFocus={onCloseAutoFocus}
      showPager={notes.length > 0}
      filter={
        canFilter ? (
          <NotesFilter mineOnly={showingMine} mineCount={mineCount} onChange={setMineOnly} />
        ) : null
      }
      action={
        session.status === 'unavailable' ? null : (
          <Button
            size="small"
            onClick={(event) => {
              remember(event);
              setWriting(true);
            }}
          >
            <PenLine className="size-4" aria-hidden="true" />
            {t('memorial.notes.write')}
          </Button>
        )
      }
    >
      <Dialog open={writing} onOpenChange={setWriting}>
        <DialogContent
          ref={composer}
          aria-describedby={undefined}
          onCloseAutoFocus={returnFocus}
          onOpenAutoFocus={(event) => {
            const field = composer.current?.querySelector('textarea');
            if (!field) return;
            event.preventDefault();
            field.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t('memorial.notes.write')}</DialogTitle>
          </DialogHeader>
          {session.status !== 'signed-in' ? (
            <SignInSlip />
          ) : (
            <NoteForm
              autoFocus
              promptName={memorial.fullName}
              submitLabel={t('memorial.notes.post')}
              pending={create.isPending}
              onCancel={() => setWriting(false)}
              onSubmit={(body) =>
                create.mutateAsync(body).then((note) => {
                  setArrivingFrom(composer.current?.getBoundingClientRect() ?? null);
                  setWriting(false);
                  setPosted((count) => count + 1);
                  setArrivingId(note.id);
                  toast(t('memorial.notes.posted'));
                })
              }
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={reading !== null}
        onOpenChange={(next) => !next && shrinkBack(() => setReadingId(null))}
      >
        <DialogContent ref={growInto} aria-describedby={undefined} onCloseAutoFocus={returnFocus}>
          {reading ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  {reading.authorId === userId
                    ? t('memorial.notes.fromYou')
                    : t('memorial.notes.from', { name: authorOf(reading) })}
                </DialogTitle>
              </DialogHeader>
              <NoteCard
                key={reading.id}
                note={reading}
                memorialId={memorial.id}
                mine={reading.authorId === userId}
                canHide={isOwner}
                author={authorOf(reading)}
                onDeleted={() => setReadingId(null)}
              />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </KeepsakeString>
  );
}

function NotesFilter({
  mineOnly,
  mineCount,
  onChange,
}: {
  mineOnly: boolean;
  mineCount: number;
  onChange: (mineOnly: boolean) => void;
}) {
  const { t } = useTranslation();
  const option = (active: boolean) =>
    cn(
      'min-h-touch focus-visible:outline-ring press rounded-md px-4 text-sm font-medium transition-[background-color,color,scale] duration-150 focus-visible:outline-3 focus-visible:outline-offset-2',
      active
        ? 'bg-primary text-primary-foreground shadow-sm'
        : 'text-foreground can-hover:hover:bg-card',
    );
  return (
    <div
      role="group"
      aria-label={t('memorial.notes.filter.label')}
      className="bg-card/80 flex gap-1 rounded-lg p-1 shadow-sm"
      data-notes-filter=""
    >
      <button
        type="button"
        aria-pressed={!mineOnly}
        className={option(!mineOnly)}
        onClick={() => onChange(false)}
      >
        {t('memorial.notes.filter.everyone')}
      </button>
      <button
        type="button"
        aria-pressed={mineOnly}
        className={option(mineOnly)}
        onClick={() => onChange(true)}
      >
        <Trans
          i18nKey="memorial.notes.filter.mine"
          values={{ count: mineCount }}
          components={{ n: <NumberPop /> }}
        />
      </button>
    </div>
  );
}

function SignInSlip() {
  const { t } = useTranslation();
  const { signIn, pending } = useAuthActions();
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="leading-relaxed">{t('memorial.notes.signInPrompt')}</p>
      <Button onClick={() => void signIn()} disabled={pending}>
        {t('auth.signIn')}
      </Button>
    </div>
  );
}
