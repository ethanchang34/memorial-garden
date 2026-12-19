import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { GOOGLE_CLIENT_ID } from '@/adapters/google/config';
import { GoogleSignInButton } from './GoogleSignInButton';
import { useAuthActions } from './useAuthActions';

export function SignInPrompt({ message }: { message: string }) {
  const { t } = useTranslation();
  const { signIn, pending, available } = useAuthActions();

  return (
    <div className="paper-panel flex flex-col items-start gap-4 p-6">
      <p className="text-muted-foreground text-lg leading-relaxed">{message}</p>
      {GOOGLE_CLIENT_ID ? (
        <GoogleSignInButton />
      ) : (
        <Button onClick={() => void signIn()} disabled={pending || !available}>
          {t('auth.signIn')}
        </Button>
      )}
    </div>
  );
}
