import type { Metadata } from 'next';
import type { PublicUser, SessionInfo } from '@dhondo/shared';
import { AccountPanel } from '@dhondo/ui/dhondo/account-panel';
import { CaptainShell } from '@/components/captain-shell';
import { auth } from '@/lib/auth';
import { endOtherSessions, endSession, updateName } from '../actions';

export const metadata: Metadata = { title: 'Account' };

export default async function AccountPage() {
  await auth.requireViewer();
  const [{ user }, { sessions }] = await Promise.all([
    auth.api<{ user: PublicUser }>('/v1/me'),
    auth.api<{ sessions: SessionInfo[] }>('/v1/me/sessions'),
  ]);

  return (
    <CaptainShell>
      <div className="mx-auto max-w-3xl">
        <h1 className="headline text-display-sm text-primary">Account</h1>
        <p className="mt-2 text-lg text-tertiary">Your Captain profile and where you're signed in.</p>
        <div className="mt-10">
          <AccountPanel
            user={user}
            sessions={sessions}
            updateName={updateName}
            endSession={endSession}
            endOtherSessions={endOtherSessions}
          />
        </div>
      </div>
    </CaptainShell>
  );
}
