import { SignInButton } from './SignInButton';

export function SignInPrompt({ message }: { message: string }) {
  return (
    <div className="paper-panel flex flex-col items-start gap-4 p-6">
      <p className="text-muted-foreground text-lg leading-relaxed">{message}</p>
      <SignInButton />
    </div>
  );
}
