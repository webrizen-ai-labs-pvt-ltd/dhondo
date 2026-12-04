import { ArrowLeft, MarkerPin01, Tool02 } from '@untitledui/icons';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { isCustomerReady } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { SiteFooter } from '@dhondo/ui/dhondo/site-footer';
import { NewRequestForm } from '@/components/requests/new-request-form';
import { SiteHeader } from '@/components/site-header';
import { auth } from '@/lib/auth';
import { getCatalog, getMe, onboardingHref } from '@/lib/customer';
import { createRequest, uploadJobPhoto } from '../actions';

export const metadata: Metadata = { title: 'Ask for help' };

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await auth.requireViewer();
  const { service } = await searchParams;
  const wanted = typeof service === 'string' ? service : null;
  const [user, catalog] = await Promise.all([getMe(), getCatalog()]);

  if (!isCustomerReady(user)) {
    redirect(
      onboardingHref(
        wanted ? `/requests/new?service=${encodeURIComponent(wanted)}` : '/requests/new',
      ),
    );
  }

  const city = catalog.cities.find((c) => c.id === user.cityId);
  const services = catalog.services.filter((s) => s.active).sort((a, b) => a.order - b.order);
  const preselected = services.find((s) => s.slug === wanted || s.id === wanted) ?? null;

  let body: ReactNode;
  if (!city?.active) {
    body = (
      <Notice
        icon={<MarkerPin01 />}
        title={
          <>
            We're not in {city?.name ?? 'your city'} <em>just yet.</em>
          </>
        }
        text="Dhondo is opening city by city. We'll email you the day Captains near you start taking requests. Moved? Change your city."
        action={
          <Button size="xl" color="secondary" href={onboardingHref('/requests/new')}>
            Change your city
          </Button>
        }
      />
    );
  } else if (services.length === 0) {
    body = (
      <Notice
        icon={<Tool02 />}
        title={
          <>
            No services <em>just yet.</em>
          </>
        }
        text="We're still adding the kinds of help Captains offer. Check back soon."
        action={
          <Button size="xl" color="secondary" href="/">
            Back to home
          </Button>
        }
      />
    );
  } else {
    body = (
      <NewRequestForm
        services={services}
        initialServiceId={preselected?.id ?? null}
        defaultArea={user.area ?? ''}
        cityName={city.name}
        createRequest={createRequest}
        uploadPhoto={uploadJobPhoto}
      />
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl px-4 py-8 md:py-12">
        <a
          href="/requests"
          className="text-tertiary hover:text-primary inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
        >
          <ArrowLeft className="size-4" aria-hidden /> My requests
        </a>
        <p className="eyebrow text-brand-secondary mt-4">New request</p>
        <h1 className="headline text-display-xs text-primary md:text-display-sm mt-2">
          What can we <em>help with?</em>
        </h1>
        <p className="text-tertiary mt-3">
          Tell us what's wrong. Verified Captains nearby send you their visit fee, and you pick one.
        </p>
        <div className="mt-8">{body}</div>
      </main>
      <SiteFooter appLabel="Dhondo" version={process.env.NEXT_PUBLIC_APP_VERSION!} />
    </>
  );
}

function Notice({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: ReactNode;
  text: string;
  action: ReactNode;
}) {
  return (
    <section className="surface-card rounded-3xl p-6 text-center sm:p-10">
      <IconTile tone="ink" size="lg" className="mx-auto">
        {icon}
      </IconTile>
      <h2 className="headline text-display-xs text-primary mt-6">{title}</h2>
      <p className="text-tertiary mx-auto mt-3 max-w-sm">{text}</p>
      <div className="mt-8">{action}</div>
    </section>
  );
}
