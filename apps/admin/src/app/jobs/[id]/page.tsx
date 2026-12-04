import { ArrowLeft } from '@untitledui/icons';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ApiRequestError } from '@dhondo/auth-kit';
import {
  JOB_STATUS_LABELS,
  JOB_WHEN_LABELS,
  type CaptainCard,
  type JobView,
  type OfferStatus,
} from '@dhondo/shared';
import { Avatar } from '@dhondo/ui/base/avatar/avatar';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { Button } from '@dhondo/ui/base/buttons/button';
import { initialsOf } from '@dhondo/ui/dhondo/initials';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { ServiceIcon } from '@dhondo/ui/dhondo/service-icon';
import { AdminShell } from '@/components/admin-shell';
import { CancelJobForm } from '@/components/cancel-job-form';
import { Detail, Panel } from '@/components/page-parts';
import { Stars } from '@/components/stars';
import { auth } from '@/lib/auth';
import { dateTime, rupees } from '@/lib/format';
import { jobStatusColor } from '@/lib/status';

export const metadata: Metadata = { title: 'Request' };

const OFFER_LABELS: Record<OfferStatus, string> = {
  pending: 'Waiting',
  accepted: 'Booked',
  declined: 'Not picked',
  withdrawn: 'Withdrawn',
};
const offerColor: Record<OfferStatus, 'warning' | 'success' | 'gray'> = {
  pending: 'warning',
  accepted: 'success',
  declined: 'gray',
  withdrawn: 'gray',
};

const CANCELLED_BY = {
  customer: 'the customer',
  captain: 'the Captain',
  admin: 'the Dhondo team',
} as const;

async function load(id: string) {
  if (!/^[0-9a-f]{24}$/i.test(id)) notFound();
  try {
    return (await auth.api<{ job: JobView }>(`/v1/jobs/${id}`)).job;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) notFound();
    throw error;
  }
}

export default async function JobPage({ params }: PageProps<'/jobs/[id]'>) {
  await auth.requireViewer();
  const job = await load((await params).id);

  return (
    <AdminShell>
      <Button
        href={`/jobs?status=${job.status}`}
        color="link-gray"
        iconLeading={<ArrowLeft data-icon="leading" className="size-5 shrink-0" />}
      >
        {JOB_STATUS_LABELS[job.status]}
      </Button>

      <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
        <IconTile tone="ink" size="lg">
          <ServiceIcon name={job.service.icon} />
        </IconTile>
        <div className="min-w-0">
          <p className="eyebrow text-brand-secondary">{job.service.name}</p>
          <h1 className="headline text-display-sm text-primary mt-1">{job.title}</h1>
          <div className="text-tertiary mt-2 flex flex-wrap items-center gap-2 text-sm">
            <Badge type="pill-color" size="md" color={jobStatusColor[job.status]}>
              {JOB_STATUS_LABELS[job.status]}
            </Badge>
            <span>Posted {dateTime(job.createdAt)}</span>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="The request">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Where">
                {job.city.name}, {job.area}
              </Detail>
              <Detail label="When">{JOB_WHEN_LABELS[job.when]}</Detail>
              <div className="sm:col-span-2">
                <Detail label="Details">
                  {job.details ? (
                    <span className="whitespace-pre-line">{job.details}</span>
                  ) : (
                    <span className="text-quaternary">No details given</span>
                  )}
                </Detail>
              </div>
            </dl>
            {job.photoFileIds.length > 0 && (
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {job.photoFileIds.map((fileId, i) => (
                  <li key={fileId}>
                    <a href={`/files/${fileId}`} target="_blank" rel="noreferrer" className="block">
                      {/* eslint-disable-next-line @next/next/no-img-element -- private photo streamed by our own route */}
                      <img
                        src={`/files/${fileId}`}
                        alt={`Photo ${i + 1}`}
                        className="bg-secondary ring-secondary aspect-square w-full rounded-xl object-cover ring-1"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Offers"
            description={
              job.offers && job.offers.length > 0
                ? 'Visit fees Captains offered. Paid to them directly.'
                : undefined
            }
          >
            {!job.offers || job.offers.length === 0 ? (
              <p className="text-tertiary text-sm">No offers yet.</p>
            ) : (
              <ul className="divide-secondary flex flex-col divide-y">
                {job.offers.map((offer) => (
                  <li key={offer.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start gap-3">
                      <CaptainLine captain={offer.captain} />
                      <div className="ml-auto text-right">
                        <p className="text-primary font-semibold">{rupees(offer.visitFee)}</p>
                        <Badge type="pill-color" size="sm" color={offerColor[offer.status]}>
                          {OFFER_LABELS[offer.status]}
                        </Badge>
                      </div>
                    </div>
                    {offer.note && <p className="text-secondary mt-2 text-sm">“{offer.note}”</p>}
                    <p className="text-quaternary mt-1 text-xs">Sent {dateTime(offer.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Review">
            {job.review ? (
              <div>
                <div className="flex items-center gap-2">
                  <Stars rating={job.review.rating} />
                  <span className="text-tertiary text-sm">
                    by {job.review.customerName} · {dateTime(job.review.createdAt)}
                  </span>
                  {job.review.status === 'hidden' && (
                    <Badge type="pill-color" size="sm" color="gray">
                      Hidden
                    </Badge>
                  )}
                </div>
                {job.review.text && (
                  <p className="text-secondary mt-2 whitespace-pre-line">{job.review.text}</p>
                )}
                {job.review.hiddenReason && (
                  <p className="text-tertiary mt-2 text-sm">
                    Hidden because: {job.review.hiddenReason}
                  </p>
                )}
                <a
                  href="/reviews"
                  className="text-brand-secondary mt-3 inline-block text-sm font-semibold hover:underline"
                >
                  Moderate reviews
                </a>
              </div>
            ) : (
              <p className="text-tertiary text-sm">
                {job.status === 'done'
                  ? 'The customer has not reviewed it yet.'
                  : 'Reviews come once the job is done.'}
              </p>
            )}
          </Panel>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
          <Panel title="People">
            <dl className="flex flex-col gap-5">
              <Detail label="Customer">
                {job.customer.name}
                {job.customer.phone && (
                  <a
                    href={`tel:+91${job.customer.phone}`}
                    className="text-tertiary block text-sm hover:underline"
                  >
                    +91 {job.customer.phone}
                  </a>
                )}
              </Detail>
              <Detail label="Booked Captain">
                {job.captain ? (
                  <span className="mt-1 block">
                    <CaptainLine captain={job.captain} />
                  </span>
                ) : (
                  <span className="text-quaternary">Nobody yet</span>
                )}
              </Detail>
            </dl>
          </Panel>

          <Panel title="Timeline">
            <dl className="flex flex-col gap-4">
              <Detail label="Posted">{dateTime(job.createdAt)}</Detail>
              {job.status === 'open' && (
                <Detail label="Closes on its own">{dateTime(job.expiresAt)}</Detail>
              )}
              {job.bookedAt && <Detail label="Booked">{dateTime(job.bookedAt)}</Detail>}
              {job.doneAt && <Detail label="Done">{dateTime(job.doneAt)}</Detail>}
              {job.cancelledAt && (
                <Detail label={`Cancelled by ${CANCELLED_BY[job.cancelledBy ?? 'customer']}`}>
                  {dateTime(job.cancelledAt)}
                  {job.cancelReason && (
                    <span className="text-secondary mt-1 block text-sm">“{job.cancelReason}”</span>
                  )}
                </Detail>
              )}
            </dl>
          </Panel>

          {job.can.cancel && (
            <Panel
              title="Cancel"
              description="Use this for spam, duplicates, or when someone asks us to."
            >
              <CancelJobForm jobId={job.id} />
            </Panel>
          )}
        </aside>
      </div>
    </AdminShell>
  );
}

function CaptainLine({ captain }: { captain: CaptainCard }) {
  return (
    <a href={`/captains/${captain.userId}`} className="flex items-center gap-3 hover:underline">
      <Avatar
        size="md"
        src={captain.photoFileId ? `/files/${captain.photoFileId}` : undefined}
        alt=""
        initials={initialsOf({ name: captain.name, email: captain.name })}
        contentClassName="bg-marigold/20 text-ink"
      />
      <span className="min-w-0">
        <span className="text-primary block truncate text-sm font-semibold">{captain.name}</span>
        <span className="text-tertiary block text-sm">
          {captain.rating.count > 0
            ? `★ ${captain.rating.average.toFixed(1)} (${captain.rating.count})`
            : 'No reviews'}
          {' · '}
          {captain.jobsDone} jobs
          {captain.phone && <> · +91 {captain.phone}</>}
        </span>
      </span>
    </a>
  );
}
