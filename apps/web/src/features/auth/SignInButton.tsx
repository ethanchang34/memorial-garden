import { useTranslation } from 'react-i18next';
import { GOOGLE_CLIENT_ID } from '@/adapters/google/config';
import { Button } from '@/components/ui/button';
import { GoogleSignInButton } from './GoogleSignInButton';
import { useAuthActions } from './useAuthActions';

export function SignInButton({
  variant = 'default',
  size = 'default',
}: {
  variant?: 'default' | 'secondary' | 'ghost';
  size?: 'default' | 'small';
}) {
  const { t } = useTranslation();
  const { signIn, pending, available } = useAuthActions();
  if (GOOGLE_CLIENT_ID) return <GoogleSignInButton />;
  return (
    <Button
      variant={variant}
      size={size}
      onClick={() => void signIn()}
      disabled={pending || !available}
    >
      {t('auth.signIn')}
    </Button>
  );
}
