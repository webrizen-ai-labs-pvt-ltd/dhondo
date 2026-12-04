import { Briefcase01 } from '@untitledui/icons';
import type { Metadata } from 'next';
import type { JobStatus, JobView, Paginated } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { cx } from '@dhondo/ui/utils/cx';
import { CaptainShell } from '@/components/captain-shell';
import { JobCard } from '@/components/job-card';
import { Pager } from '@/components/pager';
import { auth } from '@/lib/auth';

export const metadata: Metadata = { title: 'My jobs' };

const TABS: { status: JobStatus | null; label: string; empty: string }[] = [
  { status: null, label: 'All', empty: "You haven't sent any offers yet." },
  { status: 'open', label: 'Offered', empty: 'No offers waiting for an answer.' },
  { status: 'booked', label: 'Booked', empty: 'No booked jobs right now.' },
  { status: 'done', label: 'Done', empty: 'No finished jobs yet.' },
  { status: 'cancelled', label: 'Cancelled', empty: 'Nothing cancelled.' },
  { status: 'expired', label: 'Expired', empty: 'No expired requests.' },
];

const hrefFor = (status: JobStatus | null, page = 1) => {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (page > 1) query.set('page', String(page));
  const qs = query.toString();
  return qs ? `/my-jobs?${qs}` : '/my-jobs';
};

export default async function MyJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  await auth.requireViewer();
  const query = await searchParams;
  const tab = TABS.find((t) => t.status === query.status) ?? TABS[0]!;
  const page = Math.max(1, Math.min(10_000, Number.parseInt(query.page ?? '1', 10) || 1));

  const params = new URLSearchParams({ page: String(page) });
  if (tab.status) params.set('status', tab.status);
  const data = await auth.api<Paginated<JobView>>(`/v1/captain/jobs?${params}`);

  return (
    <CaptainShell>
      <div className="mx-auto max-w-3xl">
        <h1 className="headline text-display-sm text-primary">
          My <em>jobs</em>
        </h1>
        <p className="text-md text-tertiary mt-2 sm:text-lg">
          Requests you offered on and jobs you were booked for.
        </p>

        <nav
          aria-label="Filter jobs"
          className="-mx-4 mt-6 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
        >
          <ul className="flex gap-2">
            {TABS.map((t) => {
              const active = t === tab;
              return (
                <li key={t.label} className="shrink-0">
                  <a
                    href={hrefFor(t.status)}
                    aria-current={active ? 'page' : undefined}
                    className={cx(
                      'inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium ring-1 ring-inset',
                      active
                        ? 'bg-ink text-paper ring-ink'
                        : 'bg-primary text-secondary ring-primary hover:bg-primary_hover',
                    )}
                  >
                    {t.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-6">
          {data.items.length === 0 ? (
            <section className="surface-card flex flex-col items-center gap-3 rounded-3xl px-6 py-12 text-center">
              <IconTile size="lg">
                <Briefcase01 />
              </IconTile>
              <h2 className="text-primary text-lg font-semibold">{tab.empty}</h2>
              <Button size="lg" color="secondary" href="/jobs" className="mt-2">
                See new requests
              </Button>
            </section>
          ) : (
            <ul className="flex flex-col gap-4">
              {data.items.map((job) => (
                <JobCard key={job.id} job={job} showStatus />
              ))}
            </ul>
          )}
          <Pager
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            hrefFor={(p) => hrefFor(tab.status, p)}
          />
        </div>
      </div>
    </CaptainShell>
  );
}
