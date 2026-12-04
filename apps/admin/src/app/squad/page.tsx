import { SearchLg } from '@untitledui/icons';
import type { Metadata } from 'next';
import { listUsersQuery, type Paginated, type PublicUser } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { cx } from '@dhondo/ui/utils/cx';
import { AddSomeoneForm } from '@/components/add-someone-form';
import { AdminShell } from '@/components/admin-shell';
import { Panel } from '@/components/page-parts';
import { SquadTable } from '@/components/squad-table';
import { auth } from '@/lib/auth';

export const metadata: Metadata = { title: 'Squad' };

const FILTERS = [
  { label: 'Everyone', role: undefined },
  { label: 'Customers', role: 'customer' },
  { label: 'Captains', role: 'captain' },
  { label: 'Admins', role: 'admin' },
] as const;

export default async function SquadPage({ searchParams }: PageProps<'/squad'>) {
  const viewer = await auth.requireViewer();
  const raw = await searchParams;
  const parsed = listUsersQuery.safeParse({
    q: typeof raw.q === 'string' && raw.q ? raw.q : undefined,
    role: typeof raw.role === 'string' ? raw.role : undefined,
    page: typeof raw.page === 'string' ? raw.page : undefined,
  });
  const query = parsed.success ? parsed.data : { page: 1 };

  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  if (query.role) params.set('role', query.role);
  params.set('page', String(query.page));
  const result = await auth.api<Paginated<PublicUser>>(`/v1/admin/users?${params}`);

  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const linkTo = (change: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams();
    const merged = { q: query.q, role: query.role, page: query.page, ...change };
    for (const [key, value] of Object.entries(merged))
      if (value !== undefined && value !== '') next.set(key, String(value));
    return `/squad?${next}`;
  };

  return (
    <AdminShell>
      <p className="text-brand-secondary text-sm font-semibold">Squad</p>
      <h1 className="headline text-display-sm text-primary mt-1">Everyone on Dhondo</h1>
      <p className="text-tertiary mt-2">
        Change roles, or block someone. Blocking signs them out everywhere at once.
      </p>

      <Panel
        className="mt-8"
        title="Add someone"
        description="Give a new teammate admin access, or add roles to someone by email. If they're already on Dhondo, they keep their roles and get the new ones too. Nobody needs a password: they sign in with a code we email them."
      >
        <AddSomeoneForm />
      </Panel>

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav
          aria-label="Filter by role"
          className="bg-secondary flex flex-wrap gap-1 rounded-xl p-1"
        >
          {FILTERS.map((filter) => {
            const active = query.role === filter.role;
            return (
              <a
                key={filter.label}
                href={linkTo({ role: filter.role, page: 1 })}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'rounded-lg px-3 py-1.5 text-sm font-semibold transition',
                  active ? 'bg-primary text-primary shadow-xs' : 'text-tertiary hover:text-primary',
                )}
              >
                {filter.label}
              </a>
            );
          })}
        </nav>

        {/* A plain GET form: search works even before JavaScript loads. */}
        <form action="/squad" className="flex gap-2">
          {query.role && <input type="hidden" name="role" value={query.role} />}
          <label className="relative flex items-center">
            <span className="sr-only">Search by name or email</span>
            <SearchLg
              className="text-fg-quaternary pointer-events-none absolute left-3 size-5"
              aria-hidden
            />
            <input
              name="q"
              defaultValue={query.q}
              placeholder="Name or email"
              className="bg-primary text-md text-primary ring-primary placeholder:text-placeholder focus:ring-brand w-64 rounded-lg py-2.5 pr-3 pl-10 shadow-xs ring-1 outline-none ring-inset focus:ring-2"
            />
          </label>
          <Button type="submit" color="secondary">
            Search
          </Button>
        </form>
      </div>

      <div className="mt-6">
        <SquadTable users={result.items} total={result.total} viewerId={viewer.sub} />
      </div>

      {pages > 1 && (
        <div className="text-tertiary mt-6 flex items-center justify-between text-sm">
          <span>
            Page {query.page} of {pages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              color="secondary"
              href={linkTo({ page: query.page - 1 })}
              isDisabled={query.page <= 1}
            >
              Previous
            </Button>
            <Button
              size="sm"
              color="secondary"
              href={linkTo({ page: query.page + 1 })}
              isDisabled={query.page >= pages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
