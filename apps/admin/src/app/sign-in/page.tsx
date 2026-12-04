import type { Metadata } from 'next';
import { safeNextPath } from '@dhondo/auth-kit';
import { AuthScreen } from '@dhondo/ui/dhondo/auth-screen';
import { SignInCard } from '@dhondo/ui/dhondo/sign-in-card';
import { requestCode, verifyCode } from '../actions';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const { next } = await searchParams;
  return (
    <AuthScreen logoSuffix="admin" quote="Behind every good find is a good squad.">
      <SignInCard
        title="Admin sign in"
        subtitle="For the Dhondo team. Enter your work email and we'll send a 6-digit code."
        note="Invite only. If your email isn't on the team, no code is sent."
        next={safeNextPath(typeof next === 'string' ? next : null, '/')}
        requestCode={requestCode}
        verifyCode={verifyCode}
      />
    </AuthScreen>
  );
}
