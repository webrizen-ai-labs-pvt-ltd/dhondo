import { SearchLg } from '@untitledui/icons';
import type { Metadata } from 'next';
import {
  CAPTAIN_STATUS_LABELS,
  listCaptainsQuery,
  type CaptainProfile,
  type CaptainStatus,
  type Paginated,
} from '@dhondo/shared';
import { Avatar } from '@dhondo/ui/base/avatar/avatar';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { Button } from '@dhondo/ui/base/buttons/button';
import { initialsOf } from '@dhondo/ui/dhondo/initials';
import { AdminShell } from '@/components/admin-shell';
import { EmptyNote, LinkTabs, PageHeading, Pager } from '@/components/page-parts';
import { auth } from '@/lib/auth';
import { adminCatalog } from '@/lib/catalog';
import { captainStatusColor } from '@/lib/status';
import { count, fieldClass, hrefWith, param, shortDate, waitingFor } from '@/lib/format';

export const metadata: Metadata = { title: 'Captains' };

/** The review queue comes first; drafts (not sent yet) last. */
const TABS: CaptainStatus[] = [
  'submitted',
  'changes_requested',
  'approved',
  'suspended',
  'rejected',
  'draft',
];

const EMPTY: Record<CaptainStatus, string> = {
  submitted: 'Nobody is waiting for review. The queue is clear.',
  changes_requested: 'No Captain is fixing their profile right now.',
  approved: 'No approved Captains yet.',
  suspended: 'Nobody is suspended.',
  rejected: 'Nobody has been turned down.',
  draft: 'No unfinished profiles.',
};

export default async function CaptainsPage({ searchParams }: PageProps<'/captains'>) {
  await auth.requireViewer();
  const raw = await searchParams;
  const parsed = listCaptainsQuery.safeParse({
    status: param(raw.status),
    q: param(raw.q),
    page: param(raw.page),
  });
  const query = parsed.success ? parsed.data : listCaptainsQuery.parse({});

  const [result, catalog] = await Promise.all([
    auth.api<Paginated<CaptainProfile>>(
      hrefWith('/v1/admin/captains', { status: query.status, q: query.q, page: query.page }),
    ),
    adminCatalog(),
  ]);
  const link = (change: { status?: CaptainStatus; page?: number }) =>
    hrefWith('/captains', { status: query.status, q: query.q, page: query.page, ...change });
  const isQueue = query.status === 'submitted';

  return (
    <AdminShell>
      <PageHeading
        eyebrow="Captains"
        title={isQueue ? 'Waiting for review' : CAPTAIN_STATUS_LABELS[query.status]}
        description="Check each new Captain's profile and ID before they can see jobs. The queue is first come, first served."
      />

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <LinkTabs
          label="Filter by status"
          tabs={TABS.map((status) => ({
            label: CAPTAIN_STATUS_LABELS[status],
            href: hrefWith('/captains', { status, q: query.q }),
            active: query.status === status,
            count: status === query.status ? result.total : undefined,
          }))}
        />
        <form action="/captains" className="flex gap-2">
          <input type="hidden" name="status" value={query.status} />
          <label className="relative flex flex-1 items-center">
            <span className="sr-only">Search by name or email</span>
            <SearchLg
              className="text-fg-quaternary pointer-events-none absolute left-3 size-5"
              aria-hidden
            />
            <input
              name="q"
              defaultValue={query.q}
              placeholder="Name or email"
              className={`${fieldClass} pl-10 lg:w-64`}
            />
          </label>
          <Button type="submit" color="secondary">
            Search
          </Button>
        </form>
      </div>

      <p className="text-tertiary mt-6 text-sm">
        {count(result.total)} {result.total === 1 ? 'Captain' : 'Captains'}
        {query.q && <> matching “{query.q}”</>}
        {isQueue ? ', oldest first.' : ', most recently changed first.'}
      </p>

      {result.items.length === 0 ? (
        <div className="mt-3">
          <EmptyNote>{query.q ? 'Nobody matches that search.' : EMPTY[query.status]}</EmptyNote>
        </div>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {result.items.map((p) => (
            <li key={p.userId}>
              <a
                href={`/captains/${p.userId}`}
                className="surface-card outline-focus-ring hover:border-marigold/60 flex flex-col gap-4 rounded-3xl p-4 transition focus-visible:outline-2 md:flex-row md:items-center md:p-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <Avatar
                    size="lg"
                    src={p.photoFileId ? `/files/${p.photoFileId}` : undefined}
                    alt=""
                    initials={initialsOf({ name: p.name, email: p.email })}
                    contentClassName="bg-marigold/20 text-ink"
                  />
                  <div className="min-w-0">
                    <p className="text-primary truncate font-semibold">{p.name ?? 'No name yet'}</p>
                    <p className="text-tertiary truncate text-sm">{p.email}</p>
                    <p className="text-tertiary mt-0.5 truncate text-sm">
                      {[catalog.cityName(p.cityId), p.area].filter(Boolean).join(' · ') ||
                        'No city yet'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 md:w-72 md:justify-end">
                  {p.serviceIds.length === 0 && (
                    <span className="text-quaternary text-sm">No skills yet</span>
                  )}
                  {p.serviceIds.map((id) => (
                    <Badge key={id} type="pill-color" size="sm" color="gray">
                      {catalog.serviceName(id)}
                    </Badge>
                  ))}
                </div>
                <div className="text-sm md:w-44 md:text-right">
                  {isQueue ? (
                    <>
                      <p className="text-primary font-semibold">{waitingFor(p.submittedAt)}</p>
                      <p className="text-tertiary">Sent {shortDate(p.submittedAt)}</p>
                    </>
                  ) : (
                    <>
                      <Badge type="pill-color" size="sm" color={captainStatusColor[p.status]}>
                        {CAPTAIN_STATUS_LABELS[p.status]}
                      </Badge>
                      <p className="text-tertiary mt-1">
                        {p.submittedAt
                          ? `Sent ${shortDate(p.submittedAt)}`
                          : `Joined ${shortDate(p.createdAt)}`}
                      </p>
                    </>
                  )}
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
        hrefFor={(page) => link({ page })}
      />
    </AdminShell>
  );
}
