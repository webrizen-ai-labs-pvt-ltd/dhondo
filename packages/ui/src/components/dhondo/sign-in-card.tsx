'use client';

import { ArrowLeft, Mail01 } from '@untitledui/icons';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react';
import type { ActionResult } from '@dhondo/shared';
import { Button } from '../base/buttons/button';
import { Input } from '../base/input/input';
import { PinInput } from '../base/input/pin-input';

export interface SignInCardProps {
  title: string;
  subtitle: string;
  /** Small print under the form, e.g. "Invite only". */
  note?: string;
  /** Where to go after signing in. Must be a path on this site. */
  next: string;
  requestCode: (email: string) => Promise<ActionResult<{ expiresInSeconds: number }>>;
  verifyCode: (email: string, code: string) => Promise<ActionResult>;
}

const RESEND_SECONDS = 30;

/**
 * Two steps, no passwords: type your email, then the 6-digit code we send.
 * The code submits itself as soon as the sixth digit is in.
 */
export function SignInCard({ title, subtitle, note, next, requestCode, verifyCode }: SignInCardProps) {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [pending, startTransition] = useTransition();
  const lastTried = useRef('');

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const sendCode = (event?: FormEvent) => {
    event?.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await requestCode(email);
      if (!result.ok) return setError(result.message);
      setStep('code');
      setCode('');
      lastTried.current = '';
      setResendIn(RESEND_SECONDS);
    });
  };

  const submitCode = (value: string) => {
    if (value.length !== 6 || value === lastTried.current) return;
    lastTried.current = value;
    setError(null);
    startTransition(async () => {
      const result = await verifyCode(email, value);
      if (!result.ok) {
        setError(result.message);
        setCode('');
        return;
      }
      router.replace(next);
      router.refresh();
    });
  };

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8">
        <h1 className="headline text-display-xs text-primary sm:text-display-sm">{title}</h1>
        <p className="mt-2 text-md text-tertiary">
          {step === 'email' ? (
            subtitle
          ) : (
            <>
              We sent a 6-digit code to <span className="font-semibold text-primary">{email}</span>.
            </>
          )}
        </p>
      </div>

      {step === 'email' ? (
        <form onSubmit={sendCode} className="flex flex-col gap-5" noValidate>
          <Input
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            icon={Mail01}
            size="md"
            value={email}
            onChange={setEmail}
            isRequired
            isInvalid={Boolean(error)}
            hint={error ?? undefined}
            autoFocus
          />
          <Button type="submit" size="lg" isLoading={pending} isDisabled={!email.trim()}>
            Send code
          </Button>
        </form>
      ) : (
        <div className="flex flex-col gap-5">
          <PinInput size="xs" invalid={Boolean(error)} disabled={pending}>
            <PinInput.Label>Sign-in code</PinInput.Label>
            <PinInput.Group
              maxLength={6}
              value={code}
              onChange={(value) => {
                setCode(value);
                submitCode(value);
              }}
              inputMode="numeric"
              pattern="^[0-9]*$"
              autoComplete="one-time-code"
              autoFocus
            >
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <PinInput.Slot key={index} index={index} className="flex-1" />
              ))}
            </PinInput.Group>
            <PinInput.Description className={error ? 'text-error-primary' : undefined}>
              {error ?? 'Check your inbox (and spam). The code works for 10 minutes.'}
            </PinInput.Description>
          </PinInput>

          <Button size="lg" isLoading={pending} isDisabled={code.length !== 6} onClick={() => submitCode(code)}>
            Sign in
          </Button>

          <div className="flex items-center justify-between text-sm">
            <Button
              color="link-gray"
              size="sm"
              iconLeading={ArrowLeft}
              onClick={() => {
                setStep('email');
                setError(null);
              }}
            >
              Use another email
            </Button>
            <Button color="link-color" size="sm" isDisabled={resendIn > 0 || pending} onClick={() => sendCode()}>
              {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
            </Button>
          </div>
        </div>
      )}

      {note && <p className="mt-8 text-sm text-quaternary">{note}</p>}
    </div>
  );
}
