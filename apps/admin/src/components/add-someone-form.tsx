'use client';

import { UserPlus01 } from '@untitledui/icons';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ROLES, type Role } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { Checkbox } from '@dhondo/ui/base/checkbox/checkbox';
import { inviteUser } from '@/app/actions';
import { fieldClass } from '@/lib/format';

const ROLE_INFO: Record<Role, { label: string; hint: string }> = {
  customer: { label: 'Customer', hint: 'Posts requests on the website.' },
  captain: {
    label: 'Captain',
    hint: 'Signs in to the Captain app. They still need an approved profile to see jobs.',
  },
  admin: { label: 'Admin', hint: 'Full access to this panel. Only give it to the Dhondo team.' },
};

const SIGN_IN_WHERE: Record<Role, string> = {
  admin: 'the admin panel',
  captain: 'the Captain app',
  customer: 'the website',
};

/** Add someone by email, e.g. a new teammate as admin. Replaces the make-admin script. */
export function AddSomeoneForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [roles, setRoles] = useState<Role[]>(['admin']);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        setDone(null);
        if (roles.includes('admin') && !window.confirm(`Give ${email.trim()} full admin access?`))
          return;
        startTransition(async () => {
          const result = await inviteUser({ email, name: name.trim() || undefined, roles });
          if (!result.ok) {
            setError(result.message);
            return;
          }
          const { user, created } = result.data;
          const where = roles.map((r) => SIGN_IN_WHERE[r]).join(' or ');
          setDone(
            created
              ? `Added ${user.email}. There's no invite email: tell them to sign in to ${where} with their email, and we'll send them a code.`
              : `${user.email} was already on Dhondo. They now have: ${user.roles.join(', ')}. They sign in with an email code as usual.`,
          );
          setEmail('');
          setName('');
          router.refresh();
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-secondary text-sm font-medium">Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            autoComplete="off"
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-secondary text-sm font-medium">Name (optional)</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            autoComplete="off"
            className={fieldClass}
          />
        </label>
      </div>
      <fieldset>
        <legend className="text-secondary text-sm font-medium">Roles</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {ROLES.map((role) => (
            <Checkbox
              key={role}
              label={ROLE_INFO[role].label}
              hint={ROLE_INFO[role].hint}
              isSelected={roles.includes(role)}
              onChange={(on) =>
                setRoles((prev) => (on ? [...prev, role] : prev.filter((r) => r !== role)))
              }
            />
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="text-error-primary text-sm">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="bg-success-primary text-success-primary rounded-xl p-3 text-sm">
          {done}
        </p>
      )}
      <div>
        <Button
          type="submit"
          iconLeading={UserPlus01}
          isDisabled={roles.length === 0}
          isLoading={pending}
          showTextWhileLoading
        >
          Add them
        </Button>
      </div>
    </form>
  );
}
