import {
  ArrowRight,
  Building07,
  CalendarCheck01,
  CheckCircle,
  EyeOff,
  Hourglass03,
  Lock01,
  MessageChatSquare,
  Monitor04,
  SearchRefraction,
  ShieldTick,
  Tool02,
  User01,
  UserCheck01,
  Users01,
} from '@untitledui/icons';
import type { FC, ReactNode } from 'react';
import type { AdminStats } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { SpotlightCard } from '@dhondo/ui/dhondo/spotlight-card';
import { AdminShell } from '@/components/admin-shell';
import { PageHeading } from '@/components/page-parts';
import { auth } from '@/lib/auth';
import { adminCatalog } from '@/lib/catalog';
import { count } from '@/lib/format';

type Icon = FC<{ className?: string }>;

interface Tile {
  label: string;
  value: number;
  icon: Icon;
  href?: string;
  hint?: string;
}

export default async function OverviewPage() {
  const viewer = await auth.requireViewer();
  const [stats, catalog] = await Promise.all([
    auth.api<AdminStats>('/v1/admin/stats'),
    adminCatalog(),
  ]);
  const liveCities = catalog.cities.filter((c) => c.active).length;

  const jobs: Tile[] = [
    {
      label: 'Waiting for offers',
      value: stats.openJobs,
      icon: SearchRefraction,
      href: '/jobs?status=open',
    },
    {
      label: 'Booked',
      value: stats.bookedJobs,
      icon: CalendarCheck01,
      href: '/jobs?status=booked',
    },
    { label: 'Done', value: stats.doneJobs, icon: CheckCircle, href: '/jobs?status=done' },
  ];
  const reviews: Tile[] = [
    { label: 'Reviews', value: stats.reviews, icon: MessageChatSquare, href: '/reviews' },
    {
      label: 'Hidden reviews',
      value: stats.hiddenReviews,
      icon: EyeOff,
      href: '/reviews?status=hidden',
    },
    {
      label: 'Approved Captains',
      value: stats.captainsApproved,
      icon: UserCheck01,
      href: '/captains?status=approved',
    },
  ];
  const people: Tile[] = [
    { label: 'Everyone', value: stats.total, icon: Users01, href: '/squad' },
    { label: 'Customers', value: stats.customers, icon: User01, href: '/squad?role=customer' },
    { label: 'Captains', value: stats.captains, icon: Tool02, href: '/squad?role=captain' },
    { label: 'Admins', value: stats.admins, icon: ShieldTick, href: '/squad?role=admin' },
    { label: 'Blocked', value: stats.blocked, icon: Lock01 },
    { label: 'Signed-in sessions', value: stats.activeSessions, icon: Monitor04 },
  ];

  return (
    <AdminShell>
      <PageHeading
        eyebrow="Overview"
        title={
          <>
            Hey {viewer.name?.split(' ')[0] ?? 'there'}, <em>here's what needs you today.</em>
          </>
        }
      />

      {catalog.cities.length === 0 && (
        <SetupCard
          icon={<Building07 />}
          title="Add your first city"
          text="Customers can't post requests and Captains can't pick where they work until there is at least one live city. Add services too, so people have something to ask for."
          href="/catalog"
          cta="Open the catalog"
        />
      )}
      {catalog.cities.length > 0 && liveCities === 0 && (
        <SetupCard
          icon={<Building07 />}
          title="No city is live yet"
          text="Your cities are all listed as coming soon. Switch one on in the catalog to start taking requests."
          href="/catalog"
          cta="Open the catalog"
        />
      )}

      <section aria-labelledby="queue" className="mt-8">
        <SpotlightCard className="p-6 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-5">
              <IconTile tone={stats.captainsWaiting > 0 ? 'ink' : 'light'} size="lg">
                <Hourglass03 />
              </IconTile>
              <div>
                <h2 id="queue" className="text-tertiary text-sm font-semibold">
                  Captains waiting for review
                </h2>
                <p className="headline text-display-md text-primary mt-1">
                  {count(stats.captainsWaiting)}
                </p>
                <p className="text-tertiary mt-1 text-sm">
                  {stats.captainsWaiting === 0
                    ? 'The queue is clear. Nice.'
                    : 'Oldest first. Each one is waiting to start taking jobs.'}
                </p>
              </div>
            </div>
            {stats.captainsWaiting > 0 && (
              <Button
                href="/captains"
                size="lg"
                iconTrailing={<ArrowRight data-icon="trailing" className="size-5 shrink-0" />}
              >
                Review the queue
              </Button>
            )}
          </div>
        </SpotlightCard>
      </section>

      <TileGroup title="Requests" tiles={jobs} />
      <TileGroup title="Reviews and Captains" tiles={reviews} />
      <TileGroup title="People" tiles={people} />
    </AdminShell>
  );
}

function SetupCard({
  icon,
  title,
  text,
  href,
  cta,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  href: string;
  cta: string;
}) {
  return (
    <section className="surface-card border-marigold/60 mt-8 flex flex-col gap-5 rounded-3xl p-6 md:flex-row md:items-center md:p-8">
      <IconTile tone="ink" size="lg">
        {icon}
      </IconTile>
      <div className="flex-1">
        <h2 className="headline text-display-xs text-primary">{title}</h2>
        <p className="text-tertiary mt-1 max-w-2xl">{text}</p>
      </div>
      <Button
        href={href}
        size="lg"
        iconTrailing={<ArrowRight data-icon="trailing" className="size-5 shrink-0" />}
      >
        {cta}
      </Button>
    </section>
  );
}

function TileGroup({ title, tiles }: { title: string; tiles: Tile[] }) {
  return (
    <section className="mt-10">
      <h2 className="eyebrow text-tertiary">{title}</h2>
      <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map(({ label, value, icon: Icon, href }) => {
          const body = (
            <div className="flex items-center gap-4 p-5">
              <IconTile size="sm">
                <Icon />
              </IconTile>
              <div>
                <span className="text-tertiary block text-sm">{label}</span>
                <span className="headline text-display-xs text-primary mt-0.5 block">
                  {count(value)}
                </span>
              </div>
            </div>
          );
          return (
            <li key={label}>
              {href ? (
                <a
                  href={href}
                  className="outline-focus-ring block rounded-3xl focus-visible:outline-2"
                >
                  <SpotlightCard>{body}</SpotlightCard>
                </a>
              ) : (
                <div className="surface-card rounded-3xl">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
