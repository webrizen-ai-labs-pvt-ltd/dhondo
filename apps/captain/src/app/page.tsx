import {
  ArrowRight,
  Briefcase01,
  CheckCircle,
  Inbox01,
  Mail01,
  MarkerPin01,
  SearchMd,
  ShieldTick,
  Star01,
  Tool02,
  User01,
} from '@untitledui/icons';
import type { FC } from 'react';
import {
  CAPTAIN_STATUS_LABELS,
  captainProfileGaps,
  type CaptainProfile,
  type CaptainStatus,
  type JobView,
  type Paginated,
  type ProfileGap,
} from '@dhondo/shared';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { Button } from '@dhondo/ui/base/buttons/button';
import { GradientMesh } from '@dhondo/ui/dhondo/gradient-mesh';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { SpotlightCard } from '@dhondo/ui/dhondo/spotlight-card';
import { cx } from '@dhondo/ui/utils/cx';
import { CaptainShell } from '@/components/captain-shell';
import { TeamNote } from '@/components/team-note';
import { auth } from '@/lib/auth';
import { firstGapStep, getProfile } from '@/lib/captain';

const STATUS_COLORS: Record<CaptainStatus, 'brand' | 'success' | 'warning' | 'gray' | 'error'> = {
  draft: 'brand',
  submitted: 'brand',
  changes_requested: 'warning',
  approved: 'success',
  rejected: 'gray',
  suspended: 'error',
};

const HERO_LINES: Record<CaptainStatus, string> = {
  draft:
    'Finish your profile and our team will get you live. Dhondo takes zero commission on what you earn.',
  submitted: "Your profile is with our team. We'll email you as soon as they've looked.",
  changes_requested: 'Our team needs a few changes before you go live.',
  approved: 'New requests near you show up here. Send an offer, get booked, get paid directly.',
  rejected: "We couldn't approve your profile this time.",
  suspended: 'Your Captain account is paused for now.',
};

const PROGRESS: {
  step: ProfileGap['step'];
  icon: FC<{ className?: string }>;
  title: string;
  body: string;
}[] = [
  {
    step: 'about',
    icon: User01,
    title: 'About you',
    body: 'Name, mobile, photo and a line about your work.',
  },
  {
    step: 'skills',
    icon: Tool02,
    title: 'Your skills',
    body: 'The kinds of work you want requests for.',
  },
  { step: 'area', icon: MarkerPin01, title: 'Where you work', body: 'Your city and area.' },
  {
    step: 'id',
    icon: ShieldTick,
    title: 'ID check',
    body: 'A photo of your ID and a selfie. Only our team sees them.',
  },
];

function ProgressCard({ profile }: { profile: CaptainProfile }) {
  const gaps = captainProfileGaps(profile);
  const doneCount = PROGRESS.filter((p) => !gaps.some((g) => g.step === p.step)).length;
  const ready = gaps.length === 0;
  return (
    <section className="surface-card rounded-3xl p-5 sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-primary text-lg font-semibold">Get your profile live</h2>
        <span className="text-tertiary text-sm">
          {doneCount} of {PROGRESS.length} done
        </span>
      </div>
      <div className="bg-mist-deep mt-3 h-2 overflow-hidden rounded-full">
        <div
          className="bg-marigold h-full rounded-full"
          style={{ width: `${(doneCount / PROGRESS.length) * 100}%` }}
        />
      </div>
      <ul className="divide-secondary mt-4 divide-y">
        {PROGRESS.map(({ step, icon: Icon, title, body }) => {
          const stepGaps = gaps.filter((g) => g.step === step);
          const done = stepGaps.length === 0;
          return (
            <li key={step}>
              <a href={`/onboarding?step=${step}`} className="flex items-center gap-4 py-4">
                <span
                  className={cx(
                    'flex size-10 shrink-0 items-center justify-center rounded-full',
                    done
                      ? 'bg-success-secondary text-fg-success-primary'
                      : 'bg-secondary text-fg-quaternary',
                  )}
                >
                  {done ? (
                    <CheckCircle className="size-5" aria-hidden />
                  ) : (
                    <Icon className="size-5" aria-hidden />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-primary block text-sm font-semibold">{title}</span>
                  <span className="text-tertiary block text-sm">
                    {done ? 'Done' : stepGaps.length === 1 ? stepGaps[0]!.message : body}
                  </span>
                </span>
                {!done && <ArrowRight className="text-fg-quaternary size-5 shrink-0" aria-hidden />}
              </a>
            </li>
          );
        })}
      </ul>
      <Button
        size="xl"
        color="primary"
        href={`/onboarding?step=${firstGapStep(gaps)}`}
        iconTrailing={<ArrowRight data-icon="trailing" className="size-5 shrink-0" />}
        className="mt-4 w-full sm:w-auto"
      >
        {ready ? 'Check and send for review' : doneCount === 0 ? 'Start' : 'Continue'}
      </Button>
    </section>
  );
}

function WaitingCard() {
  const next = [
    {
      icon: ShieldTick,
      title: 'Our team checks your details and ID',
      body: 'Usually within two working days.',
    },
    {
      icon: Mail01,
      title: 'We email you',
      body: "Whether you're approved or we need something changed.",
    },
    {
      icon: Inbox01,
      title: 'Requests start coming in',
      body: 'Customers near you, for the skills you picked.',
    },
  ];
  return (
    <section className="surface-card rounded-3xl p-5 sm:p-8">
      <h2 className="text-primary text-lg font-semibold">What happens next</h2>
      <ol className="mt-4 flex flex-col gap-4">
        {next.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="flex items-start gap-4">
            <IconTile size="sm" tone={i === 0 ? 'ink' : 'light'}>
              <Icon />
            </IconTile>
            <div>
              <p className="text-primary text-sm font-semibold">{title}</p>
              <p className="text-tertiary text-sm">{body}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="text-tertiary mt-6 text-sm">
        Your ID photos are deleted as soon as our team decides.{' '}
        <a href="/onboarding" className="text-secondary font-semibold underline underline-offset-2">
          See what you sent
        </a>
      </p>
    </section>
  );
}

async function ApprovedDashboard({ profile }: { profile: CaptainProfile }) {
  // Two light calls: open jobs you offered on (first page is plenty for a count), and booked jobs.
  const [open, booked, feed] = await Promise.all([
    auth.api<Paginated<JobView>>('/v1/captain/jobs?status=open').catch(() => null),
    auth.api<Paginated<JobView>>('/v1/captain/jobs?status=booked').catch(() => null),
    auth.api<{ items: JobView[] }>('/v1/captain/jobs/feed').catch(() => null),
  ]);
  const openOffers = open?.items.filter((j) => j.myOffer?.status === 'pending').length ?? null;
  const newRequests = feed?.items.filter((j) => !j.myOffer).length ?? null;
  const { rating } = profile;

  const stats = [
    { icon: CheckCircle, label: 'Jobs done', value: String(profile.jobsDone) },
    {
      icon: Star01,
      label: rating.count
        ? `Rating · ${rating.count} ${rating.count === 1 ? 'review' : 'reviews'}`
        : 'Rating',
      value: rating.count ? rating.average.toFixed(1) : 'New',
    },
    {
      icon: Briefcase01,
      label: 'Open offers',
      value:
        openOffers === null ? '–' : `${openOffers}${open && open.total > open.pageSize ? '+' : ''}`,
    },
  ];

  const links = [
    {
      href: '/jobs',
      icon: SearchMd,
      title: 'New requests',
      body:
        newRequests === null
          ? 'Requests near you for your skills.'
          : newRequests === 0
            ? 'Nothing new right now. Check back soon.'
            : `${newRequests} waiting for an offer.`,
      ink: Boolean(newRequests),
    },
    {
      href: '/my-jobs',
      icon: Briefcase01,
      title: 'My jobs',
      body: booked?.total
        ? `${booked.total} booked. Call the customer and get going.`
        : 'Offers you sent and jobs you got.',
      ink: false,
    },
    {
      href: '/reviews',
      icon: Star01,
      title: 'Reviews',
      body: 'What customers said about you.',
      ink: false,
    },
  ];

  return (
    <>
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label} className="surface-card rounded-2xl p-4 sm:p-5">
            <Icon className="text-fg-brand-primary size-5" aria-hidden />
            <p className="headline text-display-xs text-primary mt-3">{value}</p>
            <p className="text-tertiary mt-1 text-xs sm:text-sm">{label}</p>
          </div>
        ))}
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {links.map(({ href, icon: Icon, title, body, ink }) => (
          <SpotlightCard key={href} as="li">
            <a
              href={href}
              className="outline-focus-ring flex h-full items-start gap-4 rounded-3xl p-5 focus-visible:outline-2"
            >
              <IconTile tone={ink ? 'ink' : 'light'}>
                <Icon />
              </IconTile>
              <span className="min-w-0 flex-1">
                <span className="text-md text-primary block font-semibold">{title}</span>
                <span className="text-tertiary mt-0.5 block text-sm">{body}</span>
              </span>
              <ArrowRight className="text-fg-quaternary mt-1 size-5 shrink-0" aria-hidden />
            </a>
          </SpotlightCard>
        ))}
      </ul>
    </>
  );
}

export default async function CaptainDashboard() {
  const viewer = await auth.requireViewer();
  const profile = await getProfile();
  const firstName = (profile.name ?? viewer.name)?.split(' ')[0];
  const gaps = captainProfileGaps(profile);

  return (
    <CaptainShell>
      <section className="grain bg-ink text-paper relative isolate overflow-hidden rounded-3xl px-5 py-8 sm:px-10 sm:py-10">
        <GradientMesh palette="night" className="-z-10" />
        <Badge type="pill-color" color={STATUS_COLORS[profile.status]} size="sm">
          {CAPTAIN_STATUS_LABELS[profile.status]}
        </Badge>
        <h1 className="headline text-display-xs sm:text-display-md mt-4">
          {firstName ? (
            <>
              Welcome aboard, <em>Captain</em> {firstName}.
            </>
          ) : (
            <>
              Welcome aboard, <em>Captain</em>.
            </>
          )}
        </h1>
        <p className="text-md text-paper/75 mt-3 max-w-xl sm:text-lg">
          {HERO_LINES[profile.status]}
        </p>
      </section>

      <div className="mt-6 sm:mt-8">
        {profile.status === 'draft' && <ProgressCard profile={profile} />}
        {profile.status === 'submitted' && <WaitingCard />}
        {profile.status === 'changes_requested' && (
          <div className="flex flex-col gap-6">
            <TeamNote title="Our team asked for a few changes" note={profile.latestNote}>
              <Button
                size="xl"
                color="primary"
                href={`/onboarding?step=${gaps.length ? firstGapStep(gaps) : 'about'}`}
                iconTrailing={<ArrowRight data-icon="trailing" className="size-5 shrink-0" />}
                className="w-full sm:w-auto"
              >
                Fix and resend
              </Button>
            </TeamNote>
          </div>
        )}
        {profile.status === 'approved' && <ApprovedDashboard profile={profile} />}
        {(profile.status === 'rejected' || profile.status === 'suspended') && (
          <TeamNote
            title={
              profile.status === 'rejected' ? 'A note from our team' : 'Why your account is paused'
            }
            note={profile.latestNote}
          >
            <p className="text-tertiary flex items-start gap-2 text-sm">
              <Mail01 className="mt-0.5 size-4 shrink-0" aria-hidden />
              Questions, or fixed the problem? Reply to our email and our team will take another
              look.
            </p>
          </TeamNote>
        )}
      </div>
    </CaptainShell>
  );
}
