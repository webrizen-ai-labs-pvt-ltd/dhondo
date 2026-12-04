import { ArrowRight, ClipboardCheck, Plus } from '@untitledui/icons';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  JOB_STATUSES,
  JOB_STATUS_LABELS,
  JOB_WHEN_LABELS,
  isCustomerReady,
  listJobsQuery,
  type JobStatus,
  type JobView,
  type Paginated,
} from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { ServiceIcon } from '@dhondo/ui/dhondo/service-icon';
import { SiteFooter } from '@dhondo/ui/dhondo/site-footer';
import { SpotlightCard } from '@dhondo/ui/dhondo/spotlight-card';
import { cx } from '@dhondo/ui/utils/cx';
import { StatusBadge } from '@/components/requests/status-badge';
import { SiteHeader } from '@/components/site-header';
import { auth } from '@/lib/auth';
import { getMe, onboardingHref } from '@/lib/customer';
import { formatDate, plural } from '@/lib/format';

export const metadata: Metadata = { title: 'My requests' };

const FILTERS: { label: string; status: JobStatus | undefined }[] = [
  { label: 'All', status: undefined },
  ...JOB_STATUSES.map((status) => ({
    label: status === 'open' ? 'Open' : JOB_STATUS_LABELS[status],
    status,
  })),
];

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await auth.requireViewer();
  const raw = await searchParams;
  const parsed = listJobsQuery.safeParse({
    status: typeof raw.status === 'string' && raw.status ? raw.status : undefined,
    page: typeof raw.page === 'string' ? raw.page : undefined,
  });
  const query = parsed.success ? parsed.data : { status: undefined, page: 1 };

  const params = new URLSearchParams({ page: String(query.page) });
  if (query.status) params.set('status', query.status);
  const [user, result] = await Promise.all([
    getMe(),
    auth.api<Paginated<JobView>>(`/v1/jobs?${params}`),
  ]);

  // New here with nothing posted yet: add your details first.
  if (!isCustomerReady(user) && result.total === 0 && !query.status)
    redirect(onboardingHref('/requests/new'));

  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const linkTo = (change: { status?: JobStatus; page?: number }) => {
    const merged = { status: query.status, page: query.page, ...change };
    const next = new URLSearchParams();
    if (merged.status) next.set('status', merged.status);
    if (merged.page && merged.page > 1) next.set('page', String(merged.page));
    const qs = next.toString();
    return qs ? `/requests?${qs}` : '/requests';
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 py-8 md:py-12">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow text-brand-secondary">My requests</p>
            <h1 className="headline text-display-xs text-primary md:text-display-sm mt-2">
              Help you've <em>asked for.</em>
            </h1>
          </div>
          <Button
            size="xl"
            color="primary"
            href="/requests/new"
            iconLeading={<Plus data-icon="leading" className="size-5 shrink-0" />}
            className="w-full sm:w-auto"
          >
            Ask for help
          </Button>
        </div>

        <nav
          aria-label="Filter by status"
          className="scrollbar-hide -mx-4 mt-8 flex gap-1.5 overflow-x-auto px-4 pb-1"
        >
          {FILTERS.map((filter) => {
            const active = query.status === filter.status;
            return (
              <Link
                key={filter.label}
                href={linkTo({ status: filter.status, page: 1 })}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold ring-1 transition ring-inset',
                  active
                    ? 'bg-ink text-paper ring-ink'
                    : 'text-secondary ring-mist-line hover:ring-slate/40 bg-white/70',
                )}
              >
                {filter.label}
              </Link>
            );
          })}
        </nav>

        {result.items.length === 0 ? (
          <section className="surface-card mt-6 rounded-3xl p-6 text-center sm:p-10">
            <IconTile tone="ink" size="lg" className="mx-auto">
              <ClipboardCheck />
            </IconTile>
            {query.status ? (
              <>
                <h2 className="headline text-display-xs text-primary mt-6">
                  Nothing {JOB_STATUS_LABELS[query.status].toLowerCase()} <em>right now.</em>
                </h2>
                <p className="text-tertiary mx-auto mt-3 max-w-sm">
                  Try another filter, or see all your requests.
                </p>
                <Button size="xl" color="secondary" href="/requests" className="mt-8">
                  See all requests
                </Button>
              </>
            ) : (
              <>
                <h2 className="headline text-display-xs text-primary mt-6">
                  No requests <em>yet.</em>
                </h2>
                <p className="text-tertiary mx-auto mt-3 max-w-sm">
                  Tell us what needs fixing. Verified Captains near you send their visit fee, and
                  you pick one.
                </p>
                <Button
                  size="xl"
                  color="primary"
                  href="/requests/new"
                  iconTrailing={<ArrowRight data-icon="trailing" className="size-5 shrink-0" />}
                  className="mt-8"
                >
                  Post your first request
                </Button>
              </>
            )}
          </section>
        ) : (
          <ul className="mt-6 flex flex-col gap-3">
            {result.items.map((job) => (
              <SpotlightCard key={job.id} as="li" className="rounded-2xl">
                <Link
                  href={`/requests/${job.id}`}
                  className="outline-focus-ring flex items-start gap-4 rounded-2xl p-4 focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-5"
                >
                  <IconTile
                    size="md"
                    tone={job.status === 'open' && job.offerCount > 0 ? 'ink' : 'light'}
                  >
                    <ServiceIcon name={job.service.icon} />
                  </IconTile>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col-reverse items-start gap-2 sm:flex-row sm:justify-between">
                      <p className="text-primary line-clamp-2 font-semibold">{job.title}</p>
                      <StatusBadge status={job.status} size="sm" />
                    </div>
                    <p className="text-tertiary mt-1 text-sm">
                      {job.service.name} · {job.area} · {formatDate(job.createdAt)}
                    </p>
                    <p className="mt-2 text-sm">
                      {job.status === 'open' ? (
                        job.offerCount > 0 ? (
                          <span className="text-brand-secondary font-semibold">
                            {plural(job.offerCount, 'offer')} to look at
                          </span>
                        ) : (
                          <span className="text-tertiary">
                            No offers yet · {JOB_WHEN_LABELS[job.when]}
                          </span>
                        )
                      ) : job.captain ? (
                        <span className="text-tertiary">With {job.captain.name}</span>
                      ) : null}
                    </p>
                  </div>
                  <ArrowRight
                    className="text-fg-quaternary mt-1 hidden size-5 shrink-0 sm:block"
                    aria-hidden
                  />
                </Link>
              </SpotlightCard>
            ))}
          </ul>
        )}

        {pages > 1 && (
          <div className="text-tertiary mt-6 flex items-center justify-between gap-4 text-sm">
            <span>
              Page {query.page} of {pages}
            </span>
            <div className="flex gap-2">
              <Button
                size="lg"
                color="secondary"
                href={linkTo({ page: query.page - 1 })}
                isDisabled={query.page <= 1}
              >
                Previous
              </Button>
              <Button
                size="lg"
                color="secondary"
                href={linkTo({ page: query.page + 1 })}
                isDisabled={query.page >= pages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </main>
      <SiteFooter appLabel="Dhondo" version={process.env.NEXT_PUBLIC_APP_VERSION!} />
    </>
  );
}
