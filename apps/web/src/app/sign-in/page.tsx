import type { Metadata } from 'next';
import { safeNextPath } from '@dhondo/auth-kit';
import { AuthScreen } from '@dhondo/ui/dhondo/auth-screen';
import { SignInCard } from '@dhondo/ui/dhondo/sign-in-card';
import { requestCode, verifyCode } from '../actions';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const { next } = await searchParams;
  return (
    <AuthScreen quoteHindi="ढूंढो" quote="Trusted local help, found quickly.">
      <SignInCard
        title="Sign in to Dhondo"
        subtitle="No passwords. We'll email you a 6-digit code. New here? This creates your account."
        next={safeNextPath(typeof next === 'string' ? next : null, '/requests')}
        requestCode={requestCode}
        verifyCode={verifyCode}
      />
    </AuthScreen>
  );
}
