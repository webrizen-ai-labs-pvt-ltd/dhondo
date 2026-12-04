import type { Metadata } from 'next';
import {
  JOB_STATUSES,
  JOB_STATUS_LABELS,
  listJobsQuery,
  type JobView,
  type Paginated,
} from '@dhondo/shared';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { ServiceIcon } from '@dhondo/ui/dhondo/service-icon';
import { AdminShell } from '@/components/admin-shell';
import { EmptyNote, LinkTabs, PageHeading, Pager } from '@/components/page-parts';
import { auth } from '@/lib/auth';
import { count, hrefWith, param, shortDate } from '@/lib/format';
import { jobStatusColor } from '@/lib/status';

export const metadata: Metadata = { title: 'Requests' };

export default async function JobsPage({ searchParams }: PageProps<'/jobs'>) {
  await auth.requireViewer();
  const raw = await searchParams;
  const parsed = listJobsQuery.safeParse({ status: param(raw.status), page: param(raw.page) });
  const query = parsed.success ? parsed.data : listJobsQuery.parse({});

  const result = await auth.api<Paginated<JobView>>(
    hrefWith('/v1/admin/jobs', { status: query.status, page: query.page }),
  );

  return (
    <AdminShell>
      <PageHeading
        eyebrow="Requests"
        title="Every request, newest first"
        description="What customers asked for, who offered and who got booked. Open one to see the details or cancel it."
      />

      <div className="mt-8">
        <LinkTabs
          label="Filter by status"
          tabs={[
            { label: 'All', href: '/jobs', active: !query.status },
            ...JOB_STATUSES.map((status) => ({
              label: JOB_STATUS_LABELS[status],
              href: hrefWith('/jobs', { status }),
              active: query.status === status,
            })),
          ]}
        />
      </div>

      <p className="text-tertiary mt-6 text-sm">
        {count(result.total)} {result.total === 1 ? 'request' : 'requests'}
      </p>

      {result.items.length === 0 ? (
        <div className="mt-3">
          <EmptyNote>No requests here yet.</EmptyNote>
        </div>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {result.items.map((job) => (
            <li key={job.id}>
              <a
                href={`/jobs/${job.id}`}
                className="surface-card outline-focus-ring hover:border-marigold/60 flex flex-col gap-4 rounded-3xl p-4 transition focus-visible:outline-2 md:flex-row md:items-center md:p-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <IconTile size="md">
                    <ServiceIcon name={job.service.icon} />
                  </IconTile>
                  <div className="min-w-0">
                    <p className="text-primary truncate font-semibold">{job.title}</p>
                    <p className="text-tertiary truncate text-sm">
                      {job.service.name} · {job.city.name}, {job.area}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm md:w-[26rem]">
                  <span className="text-tertiary">Customer</span>
                  <span className="text-tertiary">Captain</span>
                  <span className="text-primary truncate">{job.customer.name}</span>
                  <span className="text-primary truncate">
                    {job.captain?.name ??
                      (job.status === 'open'
                        ? `${job.offerCount} offer${job.offerCount === 1 ? '' : 's'}`
                        : 'Nobody booked')}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm md:w-40 md:flex-col md:items-end md:gap-1">
                  <Badge type="pill-color" size="sm" color={jobStatusColor[job.status]}>
                    {JOB_STATUS_LABELS[job.status]}
                  </Badge>
                  <span className="text-tertiary">{shortDate(job.createdAt)}</span>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}

      <Pager
        page={query.page}
        total={result.total}
        pageSize={result.pageSize}
        hrefFor={(page) => hrefWith('/jobs', { status: query.status, page })}
      />
    </AdminShell>
  );
}
