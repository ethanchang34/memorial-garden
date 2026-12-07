import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CaptchaError } from '@/core/captcha';
import {
  SUPPORT_CATEGORIES,
  SUPPORT_LIMITS,
  SupportError,
  supportProblems,
  type SupportCategory,
  type SupportProblem,
  type SupportRequest,
} from '@/core/support';
import { useSession } from '@/features/auth/session';
import { useSubmitSupportRequest } from './useSupport';

const ERROR_MAX: Record<SupportProblem, number> = {
  email: SUPPORT_LIMITS.email,
  subject: SUPPORT_LIMITS.subject,
  message: SUPPORT_LIMITS.message,
  link: SUPPORT_LIMITS.link,
};

export function ContactPage() {
  const { t } = useTranslation();
  const session = useSession();
  const signedInEmail = session.status === 'signed-in' ? (session.user.email ?? '') : '';
  const [sentTo, setSentTo] = useState<string | null>(null);

  return (
    <section className="mx-auto flex w-[min(100%-2rem,40rem)] flex-col gap-6 py-10">
      <h1>{t('contact.heading')}</h1>
      {sentTo ? (
        <div role="status" className="flex flex-col items-start gap-3">
          <h2 className="text-2xl">{t('contact.sentHeading')}</h2>
          <p className="text-muted-foreground leading-relaxed">
            {t('contact.sentBody', { email: sentTo })}
          </p>
          <Button variant="secondary" onClick={() => setSentTo(null)}>
            {t('contact.another')}
          </Button>
        </div>
      ) : (
        <>
          <p className="text-muted-foreground text-lg leading-relaxed">{t('contact.intro')}</p>
          <div className="flex flex-wrap items-center gap-3">
            <p>{t('contact.helpFirst')}</p>
            <Button asChild variant="secondary" size="small">
              <Link to="/help">{t('contact.helpLink')}</Link>
            </Button>
          </div>
          <ContactForm key={signedInEmail} initialEmail={signedInEmail} onSent={setSentTo} />
        </>
      )}
    </section>
  );
}

function ContactForm({
  initialEmail,
  onSent,
}: {
  initialEmail: string;
  onSent: (email: string) => void;
}) {
  const { t } = useTranslation();
  const submit = useSubmitSupportRequest();
  const ids = {
    email: useId(),
    emailHelp: useId(),
    category: useId(),
    subject: useId(),
    message: useId(),
    link: useId(),
    linkHelp: useId(),
  };
  const [request, setRequest] = useState<SupportRequest>({
    email: initialEmail,
    category: 'help',
    subject: '',
    message: '',
    memorialLink: '',
  });
  const [problems, setProblems] = useState<SupportProblem[]>([]);

  const set = <K extends keyof SupportRequest>(key: K, value: SupportRequest[K]) =>
    setRequest((current) => ({ ...current, [key]: value }));
  const errorId = (problem: SupportProblem) => `${ids[problem]}-error`;
  const describe = (problem: SupportProblem, ...more: string[]) =>
    [...more, problems.includes(problem) ? errorId(problem) : null].filter(Boolean).join(' ') ||
    undefined;
  const error = (problem: SupportProblem) =>
    problems.includes(problem) ? (
      <p id={errorId(problem)} className="text-destructive text-sm font-bold">
        {t(`contact.errors.${problem}`, { max: ERROR_MAX[problem] })}
      </p>
    ) : null;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = supportProblems(request);
    setProblems(found);
    if (found.length > 0) {
      document.getElementById(ids[found[0]!])?.focus();
      return;
    }
    submit.mutate(request, {
      onSuccess: () => onSent(request.email.trim()),
      onError: (failure) =>
        toast.error(
          failure instanceof SupportError && failure.code === 'rate_limit'
            ? t('contact.rateLimit')
            : failure instanceof CaptchaError
              ? t('contact.captchaFailed')
              : t('contact.failed'),
        ),
    });
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="border-border bg-card shadow-soft flex flex-col gap-5 rounded-xl border p-6"
      data-contact-form=""
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={ids.email}>{t('contact.email')}</Label>
        <Input
          id={ids.email}
          type="email"
          autoComplete="email"
          maxLength={SUPPORT_LIMITS.email}
          value={request.email}
          onChange={(event) => set('email', event.target.value)}
          aria-invalid={problems.includes('email') || undefined}
          aria-describedby={describe('email', ids.emailHelp)}
        />
        <p id={ids.emailHelp} className="text-muted-foreground text-sm">
          {t('contact.emailHelp')}
        </p>
        {error('email')}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={ids.category}>{t('contact.category')}</Label>
        <select
          id={ids.category}
          value={request.category}
          onChange={(event) => set('category', event.target.value as SupportCategory)}
          className="min-h-touch border-input bg-card text-foreground shadow-soft focus-visible:outline-ring w-full rounded-md border px-4 py-2.5 text-base focus-visible:outline-3 focus-visible:outline-offset-2"
        >
          {SUPPORT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {t(`contact.categories.${category}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={ids.subject}>{t('contact.subject')}</Label>
        <Input
          id={ids.subject}
          maxLength={SUPPORT_LIMITS.subject}
          value={request.subject}
          onChange={(event) => set('subject', event.target.value)}
          aria-invalid={problems.includes('subject') || undefined}
          aria-describedby={describe('subject')}
        />
        {error('subject')}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={ids.message}>{t('contact.message')}</Label>
        <Textarea
          id={ids.message}
          rows={6}
          maxLength={SUPPORT_LIMITS.message}
          value={request.message}
          onChange={(event) => set('message', event.target.value)}
          aria-invalid={problems.includes('message') || undefined}
          aria-describedby={describe('message')}
          className="min-h-36"
        />
        {error('message')}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={ids.link}>{t('contact.link')}</Label>
        <Input
          id={ids.link}
          type="url"
          inputMode="url"
          maxLength={SUPPORT_LIMITS.link}
          value={request.memorialLink}
          onChange={(event) => set('memorialLink', event.target.value)}
          aria-invalid={problems.includes('link') || undefined}
          aria-describedby={describe('link', ids.linkHelp)}
        />
        <p id={ids.linkHelp} className="text-muted-foreground text-sm">
          {t('contact.linkHelp')}
        </p>
        {error('link')}
      </div>
      <div>
        <Button type="submit" disabled={submit.isPending}>
          {submit.isPending ? t('contact.sending') : t('contact.send')}
        </Button>
      </div>
    </form>
  );
}
