import {
  ArrowLeft,
  Calendar,
  Hourglass01,
  MarkerPin01,
  PhoneCall01,
  Plus,
  ShieldTick,
  Star01,
} from '@untitledui/icons';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ApiRequestError } from '@dhondo/auth-kit';
import { JOB_OPEN_HOURS, JOB_WHEN_LABELS, idSchema, type JobView } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { ServiceIcon } from '@dhondo/ui/dhondo/service-icon';
import { SiteFooter } from '@dhondo/ui/dhondo/site-footer';
import { cx } from '@dhondo/ui/utils/cx';
import { CaptainSummary } from '@/components/requests/captain-summary';
import { CancelPanel, CompleteButton } from '@/components/requests/job-actions';
import { OfferList } from '@/components/requests/offer-list';
import { ReviewForm } from '@/components/requests/review-form';
import { StatusBadge } from '@/components/requests/status-badge';
import { StatusTimeline } from '@/components/requests/status-timeline';
import { SiteHeader } from '@/components/site-header';
import { auth } from '@/lib/auth';
import { firstName, formatDate, formatDateTime, formatPhone, rupees } from '@/lib/format';
import { bookOffer, cancelRequest, completeRequest, reviewRequest } from '../actions';

export const metadata: Metadata = { title: 'Your request' };

type Props = { params: Promise<{ id: string }> };

async function loadJob(id: string): Promise<JobView> {
  if (!idSchema.safeParse(id).success) notFound();
  try {
    return (await auth.api<{ job: JobView }>(`/v1/jobs/${id}`)).job;
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 404 || error.status === 403))
      notFound();
    throw error;
  }
}

export default async function RequestPage({ params }: Props) {
  await auth.requireViewer();
  const { id } = await params;
  const job = await loadJob(id);

  const pendingOffers = (job.offers ?? []).filter((o) => o.status === 'pending');
  const acceptedOffer = (job.offers ?? []).find((o) => o.status === 'accepted') ?? null;
  const captainFirst = firstName(job.captain?.name) || 'the Captain';
  const postAgainHref = `/requests/new?service=${encodeURIComponent(job.service.id)}`;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 py-8 md:py-12">
        <Link
          href="/requests"
          className="text-tertiary hover:text-primary inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
        >
          <ArrowLeft className="size-4" aria-hidden /> My requests
        </Link>

        {/* What it is and where it's at */}
        <section className="surface-card mt-4 rounded-3xl p-5 sm:p-8">
          <div className="flex items-start gap-4">
            <IconTile size="lg" tone="ink" className="hidden sm:inline-flex">
              <ServiceIcon name={job.service.icon} />
            </IconTile>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow text-brand-secondary">{job.service.name}</p>
                <StatusBadge status={job.status} size="sm" />
              </div>
              <h1 className="headline text-display-xs text-primary mt-2 break-words">
                {job.title}
              </h1>
              <ul className="text-tertiary mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                <li className="flex items-center gap-1.5">
                  <MarkerPin01 className="text-fg-quaternary size-4" aria-hidden />
                  {job.area}, {job.city.name}
                </li>
                <li className="flex items-center gap-1.5">
                  <Calendar className="text-fg-quaternary size-4" aria-hidden />
                  {JOB_WHEN_LABELS[job.when]}
                </li>
              </ul>
            </div>
          </div>
          <div className="border-mist-line mt-6 border-t pt-6">
            <StatusTimeline job={job} />
          </div>
        </section>

        <div className="mt-6 flex flex-col gap-6">
          {job.status === 'open' && (
            <Panel
              title={pendingOffers.length > 0 ? 'Pick a Captain' : 'Waiting for offers'}
              intro={
                pendingOffers.length > 0
                  ? 'The visit fee is what the Captain charges to come and look. You pay it to them directly, in cash or UPI. Dhondo takes nothing.'
                  : undefined
              }
            >
              {pendingOffers.length > 0 ? (
                <OfferList jobId={job.id} offers={pendingOffers} bookOffer={bookOffer} />
              ) : (
                <div className="flex items-start gap-4">
                  <IconTile size="md">
                    <Hourglass01 />
                  </IconTile>
                  <div>
                    <p className="text-primary font-semibold">
                      We've told verified Captains near {job.area}.
                    </p>
                    <p className="text-tertiary mt-1 text-sm">
                      Their offers will show up here, and we'll email you. If nobody is booked, this
                      request closes on its own on {formatDateTime(job.expiresAt)} ({JOB_OPEN_HOURS}{' '}
                      hours after you posted it).
                    </p>
                  </div>
                </div>
              )}
            </Panel>
          )}

          {job.status === 'booked' && job.captain && (
            <Panel title={`Booked with ${captainFirst}`}>
              <CaptainSummary
                captain={job.captain}
                size="lg"
                aside={
                  acceptedOffer && (
                    <div className="shrink-0 text-right">
                      <p className="headline text-primary text-2xl">
                        {rupees(acceptedOffer.visitFee)}
                      </p>
                      <p className="text-tertiary text-xs">visit fee</p>
                    </div>
                  )
                }
              />
              {job.captain.phone && (
                <Button
                  size="xl"
                  color="primary"
                  href={`tel:+91${job.captain.phone}`}
                  iconLeading={<PhoneCall01 data-icon="leading" className="size-5 shrink-0" />}
                  className="mt-5 w-full sm:w-auto"
                >
                  Call {captainFirst} · {formatPhone(job.captain.phone)}
                </Button>
              )}
              <p className="text-tertiary mt-4 flex items-start gap-2 text-sm">
                <ShieldTick className="text-fg-quaternary mt-0.5 size-4 shrink-0" aria-hidden />
                Call to fix a time. Pay {captainFirst} directly when they visit; Dhondo takes
                nothing.
              </p>
              {job.can.complete && (
                <div className="border-mist-line mt-6 border-t pt-6">
                  <CompleteButton
                    jobId={job.id}
                    captainName={captainFirst}
                    completeRequest={completeRequest}
                  />
                </div>
              )}
            </Panel>
          )}

          {job.status === 'done' && job.captain && (
            <Panel title={job.review ? 'Your review' : `How did ${captainFirst} do?`}>
              <CaptainSummary captain={job.captain} />
              <div className="border-mist-line mt-6 border-t pt-6">
                {job.can.review ? (
                  <ReviewForm
                    jobId={job.id}
                    captainName={captainFirst}
                    reviewRequest={reviewRequest}
                  />
                ) : job.review ? (
                  <figure>
                    <div
                      className="flex items-center gap-1"
                      aria-label={`${job.review.rating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((value) => (
                        <Star01
                          key={value}
                          aria-hidden
                          className={cx(
                            'size-6',
                            value <= job.review!.rating
                              ? 'fill-marigold text-marigold-deep'
                              : 'text-mist-line',
                          )}
                        />
                      ))}
                    </div>
                    {job.review.text && (
                      <blockquote className="text-secondary mt-3">“{job.review.text}”</blockquote>
                    )}
                    <figcaption className="text-tertiary mt-3 text-sm">
                      Posted {formatDate(job.review.createdAt)}. Thanks, it helps your neighbours
                      choose.
                      {job.review.status === 'hidden' && ' Our team has hidden it from others.'}
                    </figcaption>
                  </figure>
                ) : (
                  <p className="text-tertiary text-sm">
                    Marked done on {formatDate(job.doneAt ?? job.createdAt)}.
                  </p>
                )}
              </div>
            </Panel>
          )}

          {job.status === 'cancelled' && (
            <Panel title="This request was cancelled">
              <p className="text-secondary">
                {job.cancelledBy === 'customer'
                  ? 'You cancelled it'
                  : job.cancelledBy === 'captain'
                    ? `${job.captain?.name ?? 'The Captain'} cancelled it`
                    : 'Our team cancelled it'}
                {job.cancelledAt && ` on ${formatDateTime(job.cancelledAt)}`}.
              </p>
              {job.cancelReason && (
                <blockquote className="bg-mist/70 text-secondary mt-3 rounded-xl px-4 py-3 text-sm">
                  “{job.cancelReason}”
                </blockquote>
              )}
              <PostAgain href={postAgainHref} />
            </Panel>
          )}

          {job.status === 'expired' && (
            <Panel title="This request closed">
              <p className="text-secondary">
                Nobody was booked within {JOB_OPEN_HOURS} hours, so it closed on{' '}
                {formatDateTime(job.expiresAt)}. Posting again often helps, especially with a photo.
              </p>
              <PostAgain href={postAgainHref} />
            </Panel>
          )}

          {/* What they asked for */}
          {(job.details || job.photoFileIds.length > 0) && (
            <Panel title="Your request">
              {job.details && (
                <p className="text-secondary break-words whitespace-pre-line">{job.details}</p>
              )}
              {job.photoFileIds.length > 0 && (
                <ul className={cx('grid grid-cols-2 gap-3 sm:grid-cols-4', job.details && 'mt-5')}>
                  {job.photoFileIds.map((fileId, index) => (
                    <li key={fileId}>
                      <a
                        href={`/files/${fileId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="outline-focus-ring ring-mist-line block overflow-hidden rounded-2xl ring-1 focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/files/${fileId}`}
                          alt={`Photo ${index + 1} of the problem`}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-tertiary mt-4 text-sm">Posted {formatDateTime(job.createdAt)}</p>
            </Panel>
          )}

          {job.can.cancel && (
            <CancelPanel
              jobId={job.id}
              booked={job.status === 'booked'}
              cancelRequest={cancelRequest}
            />
          )}
        </div>
      </main>
      <SiteFooter appLabel="Dhondo" version={process.env.NEXT_PUBLIC_APP_VERSION!} />
    </>
  );
}

function Panel({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="surface-card rounded-3xl p-5 sm:p-8">
      <h2 className="headline text-primary text-2xl">{title}</h2>
      {intro && <p className="text-tertiary mt-2 text-sm">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function PostAgain({ href }: { href: string }) {
  return (
    <Button
      size="xl"
      color="secondary"
      href={href}
      iconLeading={<Plus data-icon="leading" className="size-5 shrink-0" />}
      className="mt-5 w-full sm:w-auto"
    >
      Post it again
    </Button>
  );
}
