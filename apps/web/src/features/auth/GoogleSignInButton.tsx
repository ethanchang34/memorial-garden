import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useServices } from '@/app/services';
import { Button } from '@/components/ui/button';
import { renderGoogleButton } from '@/adapters/google/identity';
import { useAuthActions } from './useAuthActions';

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

export function GoogleSignInButton({ width, short = false }: { width?: number; short?: boolean }) {
  const services = useServices();
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const { signIn, pending } = useAuthActions();

  useEffect(() => {
    const node = host.current;
    if (!node || !services || !GOOGLE_CLIENT_ID) return;
    let live = true;
    renderGoogleButton(
      node,
      GOOGLE_CLIENT_ID,
      width,
      short ? 'signin' : 'signin_with',
      ({ token, nonce }) => {
        services.auth
          .signInWithGoogleToken(token, nonce)
          .catch(() => toast.error(t('auth.signInFailed')));
      },
    ).catch(() => {
      if (live) setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [services, t, width, short]);

  if (failed)
    return (
      <Button
        variant={short ? 'secondary' : 'default'}
        size={short ? 'small' : 'default'}
        onClick={() => void signIn()}
        disabled={pending}
      >
        {t('auth.signIn')}
      </Button>
    );
  return <div ref={host} className="min-h-touch flex items-center" data-google-button="" />;
}
