import { Inbox01 } from '@untitledui/icons';
import type { Metadata } from 'next';
import { unstable_rethrow } from 'next/navigation';
import { ApiRequestError } from '@dhondo/auth-kit';
import type { JobView } from '@dhondo/shared';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { CaptainShell } from '@/components/captain-shell';
import { JobCard } from '@/components/job-card';
import { NotApproved } from '@/components/not-approved';
import { auth } from '@/lib/auth';
import { getProfile } from '@/lib/captain';

export const metadata: Metadata = { title: 'New requests' };

export default async function NewRequestsPage() {
  await auth.requireViewer();
  const profile = await getProfile();

  let items: JobView[] | null = null;
  let blocked: string | null = null;
  if (profile.status === 'approved') {
    try {
      items = (await auth.api<{ items: JobView[] }>('/v1/captain/jobs/feed')).items;
    } catch (error) {
      unstable_rethrow(error);
      if (error instanceof ApiRequestError && error.code === 'not_approved')
        blocked = error.message;
      else throw error;
    }
  }

  return (
    <CaptainShell>
      <div className="mx-auto max-w-3xl">
        <h1 className="headline text-display-sm text-primary">
          New <em>requests</em>
        </h1>
        <p className="text-md text-tertiary mt-2 sm:text-lg">
          Customers near you who need your skills. Open one to send your visit fee.
        </p>

        <div className="mt-8">
          {items === null ? (
            <NotApproved status={profile.status} message={blocked ?? undefined} />
          ) : items.length === 0 ? (
            <section className="surface-card flex flex-col items-center gap-3 rounded-3xl px-6 py-12 text-center">
              <IconTile size="lg">
                <Inbox01 />
              </IconTile>
              <h2 className="text-primary text-lg font-semibold">No new requests right now</h2>
              <p className="text-md text-tertiary max-w-sm">
                New ones appear here as customers post them, so check back soon. More skills means
                more requests.
              </p>
              <a
                href="/profile"
                className="text-secondary mt-2 text-sm font-semibold underline underline-offset-2"
              >
                Check your skills
              </a>
            </section>
          ) : (
            <ul className="flex flex-col gap-4">
              {items.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </CaptainShell>
  );
}
