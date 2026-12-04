import { Edit05, Plus } from '@untitledui/icons';
import type { Metadata } from 'next';
import { isCustomerReady, type SessionInfo } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { AccountPanel } from '@dhondo/ui/dhondo/account-panel';
import { SiteFooter } from '@dhondo/ui/dhondo/site-footer';
import { SiteHeader } from '@/components/site-header';
import { auth } from '@/lib/auth';
import { getCatalog, getMe, onboardingHref } from '@/lib/customer';
import { formatPhone } from '@/lib/format';
import { endOtherSessions, endSession, updateName } from '../actions';

export const metadata: Metadata = { title: 'Your account' };

export default async function AccountPage() {
  await auth.requireViewer();
  const [user, catalog, { sessions }] = await Promise.all([
    getMe(),
    getCatalog(),
    auth.api<{ sessions: SessionInfo[] }>('/v1/me/sessions'),
  ]);
  const city = catalog.cities.find((c) => c.id === user.cityId);
  const ready = isCustomerReady(user);
  const details = [
    { label: 'Mobile', value: user.phone ? `+91 ${formatPhone(user.phone)}` : null },
    { label: 'City', value: city ? `${city.name}${city.active ? '' : ' (coming soon)'}` : null },
    { label: 'Area', value: user.area },
  ];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 md:px-8">
        <h1 className="headline text-display-sm text-primary">
          Namaste{user.name ? `, ${user.name.split(' ')[0]}` : ''}.
        </h1>
        <p className="text-tertiary mt-2 text-lg">
          {ready
            ? 'Need a hand? Post a request and verified Captains near you send their visit fee.'
            : 'Add your mobile number, city and area, and you can start asking for help.'}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button
            size="xl"
            color="primary"
            href="/requests/new"
            iconLeading={<Plus data-icon="leading" className="size-5 shrink-0" />}
          >
            Ask for help
          </Button>
          <Button size="xl" color="secondary" href="/requests">
            My requests
          </Button>
        </div>

        <section className="surface-card mt-10 rounded-2xl p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-primary text-lg font-semibold">Your details</h2>
              <p className="text-tertiary mt-1 text-sm">
                Captains see your area. Only the one you book sees your number.
              </p>
            </div>
            <Button
              size="md"
              color="secondary"
              href={onboardingHref('/account')}
              iconLeading={<Edit05 data-icon="leading" className="size-5 shrink-0" />}
            >
              {ready ? 'Edit' : 'Add'}
            </Button>
          </div>
          <dl className="divide-secondary mt-4 divide-y">
            {details.map(({ label, value }) => (
              <div key={label} className="flex justify-between gap-4 py-3 text-sm">
                <dt className="text-tertiary">{label}</dt>
                <dd
                  className={
                    value ? 'text-primary text-right font-medium' : 'text-tertiary text-right'
                  }
                >
                  {value ?? 'Not added yet'}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="mt-10">
          <AccountPanel
            user={user}
            sessions={sessions}
            updateName={updateName}
            endSession={endSession}
            endOtherSessions={endOtherSessions}
          />
        </div>
      </main>
      <SiteFooter appLabel="Dhondo" version={process.env.NEXT_PUBLIC_APP_VERSION!} />
    </>
  );
}
