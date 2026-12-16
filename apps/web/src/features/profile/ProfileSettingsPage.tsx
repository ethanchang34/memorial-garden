import { Check } from 'lucide-react';
import {
  DISPLAY_NAME_MAX_LENGTH,
  displayNameProblem,
  normalizeDisplayName,
  type DisplayNameProblem,
} from '@memorial-garden/shared';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Swap } from '@/components/ui/swap';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ProfileError } from '@/core/profile';
import { useSession } from '@/features/auth/session';
import { SignInPrompt } from '@/features/auth/SignInPrompt';
import { NotificationSettingsForm } from '@/features/notifications/NotificationSettingsForm';
import { cn } from '@/lib/utils';
import { useDeleteMyAccount, useMyProfile, useUpdateDisplayName } from './useMyProfile';

const SAVED_MS = 1600;

export function ProfileSettingsPage() {
  const { t } = useTranslation();
  const session = useSession();

  return (
    <section className="mx-auto flex w-[min(100%-2rem,36rem)] flex-col gap-6 py-10">
      <h1>{t('profile.heading')}</h1>
      {session.status === 'signed-in' ? (
        <>
          <DisplayNameForm />
          <NotificationSettingsForm />
          <DeleteAccount />
        </>
      ) : session.status === 'loading' ? null : (
        <SignInPrompt message={t('profile.signInPrompt')} />
      )}
    </section>
  );
}

function DisplayNameForm() {
  const { t } = useTranslation();
  const profile = useMyProfile();

  if (profile.isPending) return <p className="text-muted-foreground">{t('common.loading')}</p>;
  if (profile.isError) return <p role="alert">{t('profile.loadFailed')}</p>;

  return <DisplayNameFields key={profile.data.id} initialValue={profile.data.displayName} />;
}

const DISPLAY_NAME_ERRORS: Record<DisplayNameProblem, string> = {
  empty: 'profile.displayNameErrors.length',
  too_long: 'profile.displayNameErrors.length',
  characters: 'profile.displayNameErrors.characters',
  no_letter: 'profile.displayNameErrors.noLetter',
  reserved: 'profile.displayNameErrors.reserved',
  link: 'profile.displayNameErrors.link',
};

function DisplayNameFields({ initialValue }: { initialValue: string }) {
  const { t } = useTranslation();
  const update = useUpdateDisplayName();
  const inputId = useId();
  const helpId = useId();
  const errorId = useId();
  const [value, setValue] = useState(initialValue);
  const [savedName, setSavedName] = useState(initialValue);
  const unchanged = normalizeDisplayName(value) === savedName;
  const savedLabel = (
    <span className="inline-flex items-center gap-1.5">
      <Check aria-hidden="true" className="ui-tick size-4!" />
      {t('profile.savedButton')}
    </span>
  );
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (!justSaved) return undefined;
    const timer = window.setTimeout(() => setJustSaved(false), SAVED_MS);
    return () => window.clearTimeout(timer);
  }, [justSaved]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = displayNameProblem(value);
    if (problem) {
      setError(t(DISPLAY_NAME_ERRORS[problem], { max: DISPLAY_NAME_MAX_LENGTH }));
      return;
    }
    setError(null);
    update.mutate(normalizeDisplayName(value), {
      onSuccess: (saved) => {
        setValue(saved.displayName);
        setSavedName(saved.displayName);
        setJustSaved(true);
        toast(t('profile.saved'));
      },
      onError: (failure) =>
        toast.error(
          failure instanceof ProfileError && failure.code === 'name_limit'
            ? t('profile.nameLimit')
            : t('profile.saveFailed'),
        ),
    });
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="border-border bg-card shadow-soft flex flex-col gap-5 rounded-xl border p-6"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={inputId}>{t('profile.displayNameLabel')}</Label>
        <Input
          id={inputId}
          name="displayName"
          autoComplete="nickname"
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${helpId} ${errorId}` : helpId}
        />
        <p id={helpId} className="text-muted-foreground text-sm">
          {t('profile.displayNameHelp')}
        </p>
        {error ? (
          <p id={errorId} role="alert" className="text-destructive text-sm font-bold">
            {error}
          </p>
        ) : null}
      </div>
      <div>
        <Button
          type="submit"
          disabled={update.isPending || unchanged}
          className={cn(justSaved && 'disabled:opacity-100')}
          data-save=""
        >
          <Swap
            id={justSaved ? 'saved' : update.isPending ? 'saving' : 'save'}
            className="leading-none"
            reserve={[t('profile.save'), t('profile.saving'), savedLabel]}
          >
            {justSaved ? savedLabel : update.isPending ? t('profile.saving') : t('profile.save')}
          </Swap>
        </Button>
      </div>
    </form>
  );
}

function DeleteAccount() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const remove = useDeleteMyAccount();
  const [open, setOpen] = useState(false);

  return (
    <section
      aria-labelledby="delete-account-heading"
      className="border-border mt-4 flex flex-col items-start gap-3 border-t pt-6"
      data-delete-account=""
    >
      <h2 id="delete-account-heading" className="text-xl">
        {t('profile.deleteAccount.heading')}
      </h2>
      <p className="text-muted-foreground leading-relaxed">{t('profile.deleteAccount.body')}</p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline">{t('profile.deleteAccount.button')}</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('profile.deleteAccount.confirmTitle')}</DialogTitle>
            <DialogDescription>{t('profile.deleteAccount.confirmBody')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">{t('profile.deleteAccount.keep')}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutateAsync().then(
                  () => {
                    toast(t('profile.deleteAccount.deleted'));
                    void navigate('/', { replace: true });
                  },
                  (error: unknown) =>
                    toast.error(
                      error instanceof ProfileError && error.code === 'admin'
                        ? t('profile.deleteAccount.adminFailed')
                        : t('profile.deleteAccount.failed'),
                    ),
                )
              }
            >
              {t('profile.deleteAccount.button')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
