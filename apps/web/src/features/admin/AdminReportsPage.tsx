import { useEffect, useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { useServices } from '@/app/services';
import { useDateFormat } from '@/app/useDateFormat';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  ADMIN_DECISIONS,
  ADMIN_REASON_MAX_LENGTH,
  AdminError,
  storageGb,
  type AdminDecision,
  type ReportedMedia,
  type ReportedMemorial,
  type ReportedName,
  type ReportedNote,
} from '@/core/admin';
import { useSession } from '@/features/auth/session';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';
import { cn } from '@/lib/utils';
import {
  useMediaReportQueue,
  useMemorialReportQueue,
  useNameReportQueue,
  useReportQueue,
  useResolveMediaReports,
  useResolveMemorialReports,
  useResolveNameReports,
  useResolveReports,
  useSetStorageCap,
  useStorage,
} from './useAdmin';

export function AdminReportsPage() {
  const { t } = useTranslation();
  const session = useSession();
  const queue = useReportQueue();

  if (session.status === 'loading' || (session.status === 'signed-in' && queue.isPending))
    return (
      <p className="text-muted-foreground mx-auto w-[min(100%-2rem,48rem)] py-10">
        {t('common.loading')}
      </p>
    );
  if (session.status !== 'signed-in') return <NotFoundPage />;
  if (queue.isError)
    return queue.error instanceof AdminError && queue.error.code === 'forbidden' ? (
      <NotFoundPage />
    ) : (
      <p role="alert" className="mx-auto w-[min(100%-2rem,48rem)] py-10">
        {t('admin.reports.loadFailed')}
      </p>
    );

  const items = queue.data ?? [];
  return (
    <section className="mx-auto flex w-[min(100%-2rem,48rem)] flex-col gap-6 py-10">
      <header className="flex flex-col gap-2">
        <h1>{t('admin.reports.heading')}</h1>
        <p className="text-muted-foreground text-lg leading-relaxed">
          {items.length === 0
            ? t('admin.reports.empty')
            : t('admin.reports.count', { count: items.length })}
        </p>
      </header>
      <StorageCard />
      <MemorialReports />
      <NameReports />
      <MediaReports />
      <ul className="flex flex-col gap-4">
        {items.map((item) => (
          <li key={item.noteId}>
            <ReportCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function StorageCard() {
  const { t } = useTranslation();
  const storage = useStorage();
  const setCap = useSetStorageCap();
  const capId = useId();
  const reasonId = useId();
  const helpId = useId();
  const [cap, setCapValue] = useState('');
  const [reason, setReason] = useState('');

  if (storage.isPending) return null;
  if (storage.isError) return <p role="alert">{t('admin.storage.loadFailed')}</p>;
  const usage = storage.data;
  const share = usage.capBytes > 0 ? Math.min(1, usage.usedBytes / usage.capBytes) : 1;
  const full = usage.usedBytes >= usage.capBytes;
  const near = !full && usage.usedBytes >= usage.warnBytes;

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = Number(cap);
    if (!Number.isFinite(value) || reason.trim() === '') {
      toast.error(t('admin.storage.failed'));
      return;
    }
    setCap.mutate(
      { capGb: value, reason: reason.trim() },
      {
        onSuccess: () => {
          toast(t('admin.storage.saved'));
          setCapValue('');
          setReason('');
        },
        onError: () => toast.error(t('admin.storage.failed')),
      },
    );
  }

  return (
    <section
      aria-labelledby="storage-heading"
      className="border-border bg-card shadow-soft flex flex-col gap-4 rounded-xl border p-5"
      data-storage=""
    >
      <h2 id="storage-heading" className="text-xl">
        {t('admin.storage.heading')}
      </h2>
      <div className="flex flex-col gap-2">
        <p className="font-bold">
          {t('admin.storage.used', {
            used: storageGb(usage.usedBytes),
            cap: storageGb(usage.capBytes),
          })}
        </p>
        <div
          role="progressbar"
          aria-label={t('admin.storage.heading')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(share * 100)}
          className="bg-muted h-3 overflow-hidden rounded-full"
        >
          <div
            className={cn('h-full rounded-full', full || near ? 'bg-destructive' : 'bg-primary')}
            style={{ width: `${share * 100}%` }}
          />
        </div>
        <p className="text-muted-foreground text-sm">
          {t('admin.storage.detail', {
            photos: usage.photos,
            memos: usage.memos,
            trash: usage.trash,
            warn: storageGb(usage.warnBytes),
          })}
        </p>
        {full ? <p className="text-destructive font-bold">{t('admin.storage.full')}</p> : null}
        {near ? <p className="font-bold">{t('admin.storage.near')}</p> : null}
      </div>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={capId}>{t('admin.storage.capLabel')}</Label>
          <Input
            id={capId}
            type="number"
            inputMode="decimal"
            min={1}
            max={1000}
            step="any"
            value={cap}
            onChange={(event) => setCapValue(event.target.value)}
            aria-describedby={helpId}
            className="max-w-40"
          />
          <p id={helpId} className="text-muted-foreground text-sm">
            {t('admin.storage.capHelp')}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={reasonId}>{t('admin.storage.reason')}</Label>
          <Input
            id={reasonId}
            maxLength={ADMIN_REASON_MAX_LENGTH}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
        <div>
          <Button type="submit" variant="secondary" disabled={setCap.isPending}>
            {t('admin.storage.save')}
          </Button>
        </div>
      </form>
    </section>
  );
}

function ReportCard({ item }: { item: ReportedNote }) {
  const { t } = useTranslation();
  const format = useDateFormat();
  const resolve = useResolveReports();
  return (
    <article
      className="border-border bg-card shadow-soft flex flex-col gap-4 rounded-xl border p-5"
      data-report={item.noteId}
    >
      <div className="text-muted-foreground flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
        <span className="bg-muted text-foreground rounded-full px-2.5 py-0.5 font-medium">
          {t('admin.reports.reportCount', { count: item.reportCount })}
        </span>
        <span>{t('admin.reports.on', { name: item.memorialName })}</span>
        <span>
          {t('admin.reports.by', { name: item.authorName ?? t('memorial.notes.someone') })}
          {item.authorStatus && item.authorStatus !== 'active'
            ? ` · ${t(`admin.reports.authorStatus.${item.authorStatus}`, { defaultValue: item.authorStatus })}`
            : ''}
        </span>
        <time dateTime={item.noteCreatedAt}>{format.timestamp(item.noteCreatedAt)}</time>
      </div>
      <blockquote
        className={cn(
          'border-stone border-l-4 pl-4 text-lg leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap',
          item.noteStatus !== 'visible' && 'opacity-70',
        )}
      >
        {item.body}
      </blockquote>
      {item.noteStatus !== 'visible' ? (
        <p className="text-sm">
          {t(`admin.reports.noteStatus.${item.noteStatus}`, { defaultValue: item.noteStatus })}
        </p>
      ) : null}
      <Button asChild variant="secondary" size="small" className="self-start">
        <Link to={`/m/${item.memorialSlug}`}>
          {t('admin.reports.openGarden', { name: item.memorialName })}
        </Link>
      </Button>
      <div className="flex flex-col gap-1 text-sm">
        <p>
          <span className="font-medium">{t('admin.reports.reasons')}</span>{' '}
          {item.reasons
            .map((value) => t(`memorial.report.reasons.${value}`, { defaultValue: value }))
            .join(' · ')}
        </p>
        {item.details.map((detail, index) => (
          <p key={index} className="text-muted-foreground [overflow-wrap:anywhere]">
            “{detail}”
          </p>
        ))}
      </div>
      <DecisionForm
        labels="admin.reports.decisions"
        pending={resolve.isPending}
        onDecide={(decision, reason) =>
          resolve.mutate(
            { noteId: item.noteId, decision, reason },
            {
              onSuccess: () => toast(t(`admin.reports.done.${decision}`)),
              onError: () => toast.error(t('admin.reports.failed')),
            },
          )
        }
      />
    </article>
  );
}

function DecisionForm({
  labels,
  pending,
  onDecide,
}: {
  labels: string;
  pending: boolean;
  onDecide: (decision: AdminDecision, reason: string) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [decision, setDecision] = useState<AdminDecision | null>(null);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const missing = reason.trim() === '';

  function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (!decision || missing) return;
    onDecide(decision, reason.trim());
  }

  return (
    <form onSubmit={submit} noValidate className="border-border flex flex-col gap-3 border-t pt-4">
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm font-medium">{t('admin.reports.decisionLabel')}</legend>
        {ADMIN_DECISIONS.map((value) => (
          <label key={value} className="min-h-touch flex cursor-pointer items-center gap-3">
            <input
              type="radio"
              name={`${id}-decision`}
              value={value}
              checked={decision === value}
              onChange={() => setDecision(value)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="border-input peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-ring peer-checked:after:bg-primary-foreground grid size-5 shrink-0 place-items-center rounded-full border-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 after:size-2 after:rounded-full after:bg-transparent"
            />
            <span>{t(`${labels}.${value}`)}</span>
          </label>
        ))}
        {touched && !decision ? (
          <p className="text-destructive text-sm" role="alert">
            {t('admin.reports.chooseDecision')}
          </p>
        ) : null}
      </fieldset>
      <label htmlFor={`${id}-reason`} className="text-sm font-medium">
        {t('admin.reports.reasonLabel')}
      </label>
      <Textarea
        id={`${id}-reason`}
        rows={2}
        value={reason}
        maxLength={ADMIN_REASON_MAX_LENGTH}
        aria-invalid={(touched && missing) || undefined}
        aria-describedby={`${id}-reason-help`}
        onChange={(event) => setReason(event.target.value)}
      />
      <p
        id={`${id}-reason-help`}
        className={cn('text-sm', touched && missing ? 'text-destructive' : 'text-muted-foreground')}
      >
        {touched && missing ? t('admin.reports.reasonRequired') : t('admin.reports.reasonHelp')}
      </p>
      <div className="flex justify-end">
        <Button
          type="submit"
          variant={decision === 'dismiss' || decision === null ? 'default' : 'destructive'}
          disabled={pending}
        >
          {t('admin.reports.submit')}
        </Button>
      </div>
    </form>
  );
}

function MediaReports() {
  const { t } = useTranslation();
  const queue = useMediaReportQueue();
  if (queue.isPending || queue.isError) return null;
  return (
    <section aria-labelledby="media-reports-heading" className="flex flex-col gap-4">
      <h2 id="media-reports-heading" className="text-xl">
        {t('admin.media.heading')}
      </h2>
      {queue.data.length === 0 ? (
        <p className="text-muted-foreground">{t('admin.media.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {queue.data.map((item) => (
            <li key={`${item.kind}-${item.id}`}>
              <MediaReportCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MediaPreview({ item }: { item: ReportedMedia }) {
  const { t } = useTranslation();
  const services = useServices();
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!services) return undefined;
    let made: string | null = null;
    let cancelled = false;
    const load =
      item.kind === 'photo'
        ? services.photos.imageUrl(item.id, true)
        : services.memos.audioUrl(item.id, true);
    load.then(
      (value) => {
        made = value;
        if (cancelled) URL.revokeObjectURL(value);
        else setUrl(value);
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [item.id, item.kind, services]);

  if (!url) return <p className="text-muted-foreground text-sm">{t('admin.media.loading')}</p>;
  return item.kind === 'photo' ? (
    <img
      src={url}
      alt={item.caption ?? t('admin.media.kinds.photo')}
      className="max-h-80 w-full rounded-md object-contain"
    />
  ) : (
    <audio controls src={url} className="w-full" aria-label={t('admin.media.kinds.voice_memo')} />
  );
}

function MediaReportCard({ item }: { item: ReportedMedia }) {
  const { t } = useTranslation();
  const format = useDateFormat();
  const resolve = useResolveMediaReports();

  return (
    <article
      className="border-border bg-card shadow-soft flex flex-col gap-4 rounded-xl border p-5"
      data-media-report={item.id}
    >
      <div className="text-muted-foreground flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
        <span className="bg-muted text-foreground rounded-full px-2.5 py-0.5 font-medium">
          {t('admin.reports.reportCount', { count: item.reportCount })}
        </span>
        <span className="text-foreground font-medium">{t(`admin.media.kinds.${item.kind}`)}</span>
        <span>{t('admin.reports.on', { name: item.memorialName })}</span>
        <span>
          {t('admin.media.by', { name: item.authorName ?? t('memorial.notes.someone') })}
          {item.authorStatus && item.authorStatus !== 'active'
            ? ` · ${t(`admin.reports.authorStatus.${item.authorStatus}`, { defaultValue: item.authorStatus })}`
            : ''}
        </span>
        <time dateTime={item.createdAt}>{format.timestamp(item.createdAt)}</time>
      </div>
      <MediaPreview item={item} />
      {item.caption ? <p className="font-display text-lg">{item.caption}</p> : null}
      {item.status !== 'visible' ? (
        <p className="text-sm">
          {t(`admin.media.status.${item.status}`, { defaultValue: item.status })}
        </p>
      ) : null}
      <Button asChild variant="secondary" size="small" className="self-start">
        <Link to={`/m/${item.memorialSlug}`}>
          {t('admin.reports.openGarden', { name: item.memorialName })}
        </Link>
      </Button>
      <div className="flex flex-col gap-1 text-sm">
        <p>
          <span className="font-medium">{t('admin.reports.reasons')}</span>{' '}
          {item.reasons
            .map((value) => t(`memorial.report.reasons.${value}`, { defaultValue: value }))
            .join(' · ')}
        </p>
        {item.details.map((detail, index) => (
          <p key={index} className="text-muted-foreground [overflow-wrap:anywhere]">
            “{detail}”
          </p>
        ))}
      </div>
      <DecisionForm
        labels="admin.media.decisions"
        pending={resolve.isPending}
        onDecide={(decision, reason) =>
          resolve.mutate(
            { kind: item.kind, id: item.id, decision, reason },
            {
              onSuccess: () => toast(t(`admin.media.done.${decision}`)),
              onError: () => toast.error(t('admin.reports.failed')),
            },
          )
        }
      />
    </article>
  );
}

function ReportReasons({ reasons, details }: { reasons: string[]; details: string[] }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1 text-sm">
      <p>
        <span className="font-medium">{t('admin.reports.reasons')}</span>{' '}
        {reasons
          .map((value) => t(`memorial.report.reasons.${value}`, { defaultValue: value }))
          .join(' · ')}
      </p>
      {details.map((detail, index) => (
        <p key={index} className="text-muted-foreground [overflow-wrap:anywhere]">
          “{detail}”
        </p>
      ))}
    </div>
  );
}

function MemorialReports() {
  const { t } = useTranslation();
  const queue = useMemorialReportQueue();
  if (queue.isPending || queue.isError) return null;
  return (
    <section aria-labelledby="memorial-reports-heading" className="flex flex-col gap-4">
      <h2 id="memorial-reports-heading" className="text-xl">
        {t('admin.gardens.heading')}
      </h2>
      {queue.data.length === 0 ? (
        <p className="text-muted-foreground">{t('admin.gardens.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {queue.data.map((item) => (
            <li key={item.id}>
              <MemorialReportCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MemorialReportCard({ item }: { item: ReportedMemorial }) {
  const { t } = useTranslation();
  const format = useDateFormat();
  const resolve = useResolveMemorialReports();
  return (
    <article
      className="border-border bg-card shadow-soft flex flex-col gap-4 rounded-xl border p-5"
      data-memorial-report={item.id}
    >
      <div className="text-muted-foreground flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
        <span className="bg-muted text-foreground rounded-full px-2.5 py-0.5 font-medium">
          {t('admin.reports.reportCount', { count: item.reportCount })}
        </span>
        <span>
          {t('admin.gardens.by', { name: item.ownerName ?? t('memorial.notes.someone') })}
          {item.ownerStatus && item.ownerStatus !== 'active'
            ? ` · ${t(`admin.reports.authorStatus.${item.ownerStatus}`, { defaultValue: item.ownerStatus })}`
            : ''}
        </span>
        <time dateTime={item.createdAt}>{format.timestamp(item.createdAt)}</time>
      </div>
      <p className="font-display text-2xl [overflow-wrap:anywhere]">{item.name}</p>
      {item.epitaph ? (
        <p className="text-lg leading-relaxed [overflow-wrap:anywhere]">{item.epitaph}</p>
      ) : null}
      {item.status !== 'published' ? (
        <p className="text-sm">
          {t(`admin.gardens.status.${item.status}`, { defaultValue: item.status })}
        </p>
      ) : (
        <Button asChild variant="secondary" size="small" className="self-start">
          <Link to={`/m/${item.slug}`}>{t('admin.reports.openGarden', { name: item.name })}</Link>
        </Button>
      )}
      <ReportReasons reasons={item.reasons} details={item.details} />
      <DecisionForm
        labels="admin.gardens.decisions"
        pending={resolve.isPending}
        onDecide={(decision, reason) =>
          resolve.mutate(
            { id: item.id, decision, reason },
            {
              onSuccess: () => toast(t(`admin.gardens.done.${decision}`)),
              onError: () => toast.error(t('admin.reports.failed')),
            },
          )
        }
      />
    </article>
  );
}

function NameReports() {
  const { t } = useTranslation();
  const queue = useNameReportQueue();
  if (queue.isPending || queue.isError) return null;
  return (
    <section aria-labelledby="name-reports-heading" className="flex flex-col gap-4">
      <h2 id="name-reports-heading" className="text-xl">
        {t('admin.names.heading')}
      </h2>
      {queue.data.length === 0 ? (
        <p className="text-muted-foreground">{t('admin.names.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {queue.data.map((item) => (
            <li key={item.profileId}>
              <NameReportCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function NameReportCard({ item }: { item: ReportedName }) {
  const { t } = useTranslation();
  const resolve = useResolveNameReports();
  return (
    <article
      className="border-border bg-card shadow-soft flex flex-col gap-4 rounded-xl border p-5"
      data-name-report={item.profileId}
    >
      <div className="text-muted-foreground flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
        <span className="bg-muted text-foreground rounded-full px-2.5 py-0.5 font-medium">
          {t('admin.reports.reportCount', { count: item.reportCount })}
        </span>
        {item.status !== 'active' ? (
          <span>
            {t(`admin.reports.authorStatus.${item.status}`, { defaultValue: item.status })}
          </span>
        ) : null}
      </div>
      <p className="font-display text-2xl [overflow-wrap:anywhere]">{item.displayName}</p>
      <ReportReasons reasons={item.reasons} details={item.details} />
      <DecisionForm
        labels="admin.names.decisions"
        pending={resolve.isPending}
        onDecide={(decision, reason) =>
          resolve.mutate(
            { profileId: item.profileId, decision, reason },
            {
              onSuccess: () => toast(t(`admin.names.done.${decision}`)),
              onError: () => toast.error(t('admin.reports.failed')),
            },
          )
        }
      />
    </article>
  );
}
