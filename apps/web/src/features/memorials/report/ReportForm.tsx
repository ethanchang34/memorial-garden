import {
  normalizeReportDetails,
  REPORT_DETAILS_MAX_LENGTH,
  reportDetailsProblem,
  type ReportReason,
} from '@memorial-garden/shared';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ReportError, reportReasons, type ReportTarget } from '@/core/reports';
import { useSession } from '@/features/auth/session';
import { useAuthActions } from '@/features/auth/useAuthActions';
import { cn } from '@/lib/utils';
import { useReport } from './useReport';

function Choice({
  name,
  checked,
  onChange,
  children,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label className="min-h-touch flex cursor-pointer items-center gap-3">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="border-input peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-ring peer-checked:after:bg-primary-foreground grid size-5 shrink-0 place-items-center rounded-full border-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 after:size-2 after:rounded-full after:bg-transparent"
      />
      <span className="[overflow-wrap:anywhere]">{children}</span>
    </label>
  );
}

export function ReportForm({
  target,
  targetId,
  author,
  titled = true,
  onDone,
}: {
  target: ReportTarget;
  targetId: string;
  author?: { id: string; name: string } | null;
  titled?: boolean;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const { signIn, pending: signingIn } = useAuthActions();
  const report = useReport();
  const groupId = useId();
  const detailsId = useId();
  const [aboutName, setAboutName] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const reporting: ReportTarget = author && aboutName ? 'profile' : target;
  const reportingId = author && aboutName ? author.id : targetId;
  const reasons = reportReasons(reporting);
  const [details, setDetails] = useState('');
  const [touched, setTouched] = useState(false);
  const problem = reportDetailsProblem(details);

  if (session.status !== 'signed-in')
    return (
      <div className="bg-muted flex flex-col items-start gap-2 rounded-lg p-4" role="group">
        <p className="text-sm">{t(`memorial.report.signInTo.${target}`)}</p>
        <div className="flex gap-2">
          <Button size="small" onClick={() => void signIn()} disabled={signingIn}>
            {t('auth.signIn')}
          </Button>
          <Button variant="ghost" size="small" onClick={onDone}>
            {t('common.cancel')}
          </Button>
        </div>
      </div>
    );

  function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (!reason || problem) return;
    const text = normalizeReportDetails(details);
    report.mutate(
      { target: reporting, targetId: reportingId, reason, details: text === '' ? null : text },
      {
        onSuccess: () => {
          toast(t('memorial.report.sent'));
          onDone();
        },
        onError: (error) => {
          if (error instanceof ReportError && error.code === 'already_reported') {
            toast(t('memorial.report.already'));
            onDone();
          } else if (error instanceof ReportError && error.code === 'rate_limit')
            toast.error(t('memorial.report.rateLimit'));
          else toast.error(t('memorial.report.failed'));
        },
      },
    );
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="border-border flex flex-col gap-3 rounded-lg border p-4"
      aria-labelledby={`${groupId}-title`}
    >
      <p id={`${groupId}-title`} className={titled ? 'font-medium' : 'sr-only'}>
        {t(`memorial.report.titles.${target}`)}
      </p>
      {author ? (
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-sm font-medium">{t('memorial.report.aboutLabel')}</legend>
          <Choice
            name={`${groupId}-about`}
            checked={!aboutName}
            onChange={() => setAboutName(false)}
          >
            {t(`memorial.report.about.${target}`)}
          </Choice>
          <Choice
            name={`${groupId}-about`}
            checked={aboutName}
            onChange={() => {
              setAboutName(true);
              if (reason && !reportReasons('profile').includes(reason)) setReason(null);
            }}
          >
            {t('memorial.report.about.name', { name: author.name })}
          </Choice>
        </fieldset>
      ) : null}
      <fieldset className="flex flex-col gap-1">
        <legend className={author ? 'mb-1 text-sm font-medium' : 'sr-only'}>
          {t('memorial.report.reasonLabel')}
        </legend>
        {reasons.map((value) => (
          <Choice
            key={value}
            name={groupId}
            checked={reason === value}
            onChange={() => setReason(value)}
          >
            {t(`memorial.report.reasons.${value}`)}
          </Choice>
        ))}
        {touched && !reason ? (
          <p className="text-destructive text-sm" role="alert">
            {t('memorial.report.chooseReason')}
          </p>
        ) : null}
      </fieldset>
      <label htmlFor={detailsId} className="text-sm font-medium">
        {t('memorial.report.detailsLabel')}
      </label>
      <Textarea
        id={detailsId}
        rows={3}
        value={details}
        maxLength={REPORT_DETAILS_MAX_LENGTH + 100}
        aria-invalid={(touched && problem !== null) || undefined}
        aria-describedby={`${detailsId}-help`}
        onChange={(event) => setDetails(event.target.value)}
      />
      <p
        id={`${detailsId}-help`}
        className={cn('text-sm', touched && problem ? 'text-destructive' : 'text-muted-foreground')}
        aria-live="polite"
      >
        {touched && problem
          ? t(`memorial.report.problem.${problem}`, { max: REPORT_DETAILS_MAX_LENGTH })
          : t('memorial.report.privacy')}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" size="small" onClick={onDone}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" size="small" disabled={report.isPending}>
          {t('memorial.report.submit')}
        </Button>
      </div>
    </form>
  );
}
