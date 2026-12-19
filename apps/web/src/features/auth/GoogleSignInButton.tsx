import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useServices } from '@/app/services';
import { renderGoogleButton } from '@/adapters/google/identity';

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

export function GoogleSignInButton({ width = 220 }: { width?: number }) {
  const services = useServices();
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const node = host.current;
    if (!node || !services || !GOOGLE_CLIENT_ID) return;
    let live = true;
    renderGoogleButton(node, GOOGLE_CLIENT_ID, width, ({ token, nonce }) => {
      services.auth
        .signInWithGoogleToken(token, nonce)
        .catch(() => toast.error(t('auth.signInFailed')));
    }).catch(() => {
      if (live) setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [services, t, width]);

  if (failed) return null;
  return <div ref={host} className="min-h-touch flex items-center" data-google-button="" />;
}
