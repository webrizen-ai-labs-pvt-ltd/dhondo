'use client';

import { Monitor04 } from '@untitledui/icons';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import {
  APP_INFO,
  type ActionResult,
  type PublicUser,
  type SessionInfo,
} from '@dhondo/shared';
import { Badge } from '../base/badges/badges';
import { Button } from '../base/buttons/button';
import { Input } from '../base/input/input';

export interface AccountPanelProps {
  user: PublicUser;
  sessions: SessionInfo[];
  updateName: (name: string) => Promise<ActionResult>;
  endSession: (sessionId: string) => Promise<ActionResult>;
  endOtherSessions: () => Promise<ActionResult>;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

/** Profile and "where you're signed in", shared by all three apps. */
export function AccountPanel({ user, sessions, updateName, endSession, endOtherSessions }: AccountPanelProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name ?? '');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<ActionResult>, success: string) =>
    startTransition(async () => {
      const result = await action();
      setMessage(result.ok ? { ok: true, text: success } : { ok: false, text: result.message });
      if (result.ok) router.refresh();
    });

  const saveName = (event: FormEvent) => {
    event.preventDefault();
    run(() => updateName(name), 'Saved.');
  };

  const others = sessions.filter((s) => !s.current).length;

  return (
    <div className="flex flex-col gap-10">
      <section className="rounded-2xl bg-primary p-6 shadow-xs ring-1 ring-secondary sm:p-8">
        <h2 className="text-lg font-semibold text-primary">Profile</h2>
        <p className="mt-1 text-sm text-tertiary">Signed in as {user.email}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {user.roles.map((role) => (
            <Badge key={role} type="pill-color" size="sm" color={role === 'admin' ? 'error' : 'brand'}>
              {role}
            </Badge>
          ))}
        </div>

        <form onSubmit={saveName} className="mt-6 flex max-w-md flex-col gap-4 sm:flex-row sm:items-end">
          <Input
            label="Your name"
            name="name"
            autoComplete="name"
            value={name}
            onChange={setName}
            className="flex-1"
            placeholder="What should we call you?"
          />
          <Button type="submit" color="primary" isLoading={pending} isDisabled={!name.trim() || name === user.name}>
            Save
          </Button>
        </form>
        {message && (
          <p role="status" className={message.ok ? 'mt-3 text-sm text-success-primary' : 'mt-3 text-sm text-error-primary'}>
            {message.text}
          </p>
        )}
      </section>

      <section className="rounded-2xl bg-primary p-6 shadow-xs ring-1 ring-secondary sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-primary">Where you're signed in</h2>
            <p className="mt-1 text-sm text-tertiary">
              Each sign-in is protected by a post-quantum (ML-DSA) pass. Don't recognise one? End it.
            </p>
          </div>
          <Button
            color="secondary-destructive"
            size="sm"
            isDisabled={others === 0 || pending}
            onClick={() => run(endOtherSessions, 'Signed out everywhere else.')}
          >
            Sign out everywhere else
          </Button>
        </div>

        <ul className="mt-6 divide-y divide-secondary">
          {sessions.map((session) => (
            <li key={session.id} className="flex items-center gap-4 py-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                <Monitor04 className="size-5 text-fg-quaternary" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-primary">
                  {session.device ?? 'Unknown device'}
                  {session.current && (
                    <Badge type="pill-color" size="sm" color="success" className="ml-2 inline-flex">
                      This device
                    </Badge>
                  )}
                </p>
                <p className="text-sm text-tertiary">
                  {APP_INFO[session.app].label} · active {when(session.lastUsedAt)}
                </p>
              </div>
              {!session.current && (
                <Button
                  color="link-gray"
                  size="sm"
                  isDisabled={pending}
                  onClick={() => run(() => endSession(session.id), 'Signed that device out.')}
                >
                  Sign out
                </Button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
