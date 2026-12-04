import type { Metadata } from 'next';
import { safeNextPath } from '@dhondo/auth-kit';
import { AuthScreen } from '@dhondo/ui/dhondo/auth-screen';
import { SignInCard } from '@dhondo/ui/dhondo/sign-in-card';
import { requestCode, verifyCode } from '../actions';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const { next } = await searchParams;
  return (
    <AuthScreen logoSuffix="captain" quoteHindi="काम ढूंढो" quote="Your skills, more local jobs. Zero commission.">
      <SignInCard
        title="Captain sign in"
        subtitle="Plumber, electrician, house help, repair pro? Sign in or join with your email. We'll send a 6-digit code."
        note="By joining you agree to have your details checked before your profile goes live."
        next={safeNextPath(typeof next === 'string' ? next : null, '/')}
        requestCode={requestCode}
        verifyCode={verifyCode}
      />
    </AuthScreen>
  );
}
