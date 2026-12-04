import { MarkerPin01 } from '@untitledui/icons';
import type { Metadata } from 'next';
import { safeNextPath } from '@dhondo/auth-kit';
import { Button } from '@dhondo/ui/base/buttons/button';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { SiteFooter } from '@dhondo/ui/dhondo/site-footer';
import { OnboardingForm } from '@/components/onboarding/onboarding-form';
import { SiteHeader } from '@/components/site-header';
import { auth } from '@/lib/auth';
import { getCatalog, getMe } from '@/lib/customer';
import { saveDetails } from '../actions';

export const metadata: Metadata = { title: 'Your details' };

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await auth.requireViewer();
  const { next } = await searchParams;
  const [user, catalog] = await Promise.all([getMe(), getCatalog()]);
  const nextPath = safeNextPath(typeof next === 'string' ? next : null, '/requests/new');
  const returning = Boolean(user.phone && user.cityId && user.area);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-xl px-4 py-10 md:py-14">
        {catalog.cities.length === 0 ? (
          <section className="surface-card rounded-3xl p-6 text-center sm:p-10">
            <IconTile tone="ink" size="lg" className="mx-auto">
              <MarkerPin01 />
            </IconTile>
            <h1 className="headline text-display-xs text-primary mt-6">
              Dhondo isn't live <em>yet.</em>
            </h1>
            <p className="text-tertiary mx-auto mt-3 max-w-sm">
              We're getting our first Captains ready. You're signed in, so we'll email you the
              moment you can post a request in your city.
            </p>
            <Button size="xl" color="secondary" href="/" className="mt-8">
              Back to home
            </Button>
          </section>
        ) : (
          <>
            <p className="eyebrow text-brand-secondary">
              {returning ? 'Your details' : 'One quick step'}
            </p>
            <h1 className="headline text-display-xs text-primary md:text-display-sm mt-2">
              {returning ? (
                <>
                  Keep your details <em>up to date.</em>
                </>
              ) : (
                <>
                  Tell us where to <em>send help.</em>
                </>
              )}
            </h1>
            <p className="text-tertiary mt-3">
              Captains near you see your area, never your number, until you book one of them.
            </p>
            <div className="mt-8">
              <OnboardingForm
                user={user}
                cities={catalog.cities}
                next={nextPath}
                saveDetails={saveDetails}
              />
            </div>
          </>
        )}
      </main>
      <SiteFooter appLabel="Dhondo" version={process.env.NEXT_PUBLIC_APP_VERSION!} />
    </>
  );
}
