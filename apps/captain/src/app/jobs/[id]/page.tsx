import { ArrowLeft, Calendar, Clock, MarkerPin01, Phone, User01, Users01 } from '@untitledui/icons';
import type { Metadata } from 'next';
import { notFound, unstable_rethrow } from 'next/navigation';
import { ApiRequestError } from '@dhondo/auth-kit';
import { JOB_STATUS_LABELS, JOB_WHEN_LABELS, type JobView } from '@dhondo/shared';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { ServiceIcon } from '@dhondo/ui/dhondo/service-icon';
import { CaptainShell } from '@/components/captain-shell';
import { BookedActions, OfferForm } from '@/components/job-actions';
import { JOB_STATUS_COLORS, myOfferLine } from '@/components/job-card';
import { NotApproved } from '@/components/not-approved';
import { Stars } from '@/components/stars';
import { auth } from '@/lib/auth';
import { formatDate, getProfile, rupees, timeAgo } from '@/lib/captain';

export const metadata: Metadata = { title: 'Request' };

async function loadJob(id: string): Promise<JobView | { error: ApiRequestError }> {
  if (!/^[0-9a-f]{24}$/i.test(id)) notFound();
  try {
    return (await auth.api<{ job: JobView }>(`/v1/jobs/${id}`)).job;
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ApiRequestError) {
      if (error.status === 404) notFound();
      if (error.status === 403) return { error };
    }
    throw error;
  }
}

function Fact({ icon: Icon, children }: { icon: typeof Calendar; children: React.ReactNode }) {
  return (
    <li className="text-md text-secondary flex items-start gap-2.5">
      <Icon className="text-fg-quaternary mt-0.5 size-5 shrink-0" aria-hidden />
      <span className="min-w-0">{children}</span>
    </li>
  );
}

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await auth.requireViewer();
  const { id } = await params;
  const loaded = await loadJob(id);

  if ('error' in loaded) {
    const profile = await getProfile().catch(() => null);
    return (
      <CaptainShell>
        <div className="mx-auto max-w-3xl">
          <h1 className="headline text-display-sm text-primary">Request</h1>
          <div className="mt-8">
            <NotApproved
              status={profile?.status ?? null}
              message={
                profile?.status === 'approved' ? "This request isn't open to you." : undefined
              }
            />
          </div>
        </div>
      </CaptainShell>
    );
  }

  const job = loaded;
  const booked = job.status === 'booked' || job.status === 'done';
  const mine = job.captain?.userId === viewer.sub || job.myOffer?.status === 'accepted';
  const offerLine = myOfferLine(job);

  return (
    <CaptainShell>
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <a
          href="/jobs"
          className="text-tertiary hover:text-secondary inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold"
        >
          <ArrowLeft className="size-4" aria-hidden /> New requests
        </a>

        <section className="surface-card rounded-3xl p-5 sm:p-8">
          <div className="flex items-start gap-4">
            <IconTile size="md" tone="ink">
              <ServiceIcon name={job.service.icon} />
            </IconTile>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-tertiary text-xs font-semibold tracking-wide uppercase">
                  {job.service.name}
                </span>
                <Badge type="pill-color" size="sm" color={JOB_STATUS_COLORS[job.status]}>
                  {JOB_STATUS_LABELS[job.status]}
                </Badge>
              </div>
              <h1 className="headline text-display-xs text-primary mt-2">{job.title}</h1>
            </div>
          </div>

          <ul className="mt-6 flex flex-col gap-3">
            <Fact icon={MarkerPin01}>
              {job.area}, {job.city.name}
            </Fact>
            <Fact icon={Calendar}>{JOB_WHEN_LABELS[job.when]}</Fact>
            <Fact icon={Clock}>
              Posted {timeAgo(job.createdAt)}
              {job.status === 'open' && <> · closes {timeAgo(job.expiresAt)}</>}
            </Fact>
            {job.status === 'open' && (
              <Fact icon={Users01}>
                {job.offerCount === 0
                  ? 'No offers yet. Be the first.'
                  : job.offerCount === 1
                    ? '1 Captain has offered'
                    : `${job.offerCount} Captains have offered`}
              </Fact>
            )}
          </ul>

          {job.details && (
            <div className="border-secondary mt-6 border-t pt-5">
              <h2 className="text-secondary text-sm font-semibold">What the customer said</h2>
              <p className="text-md text-primary mt-2 whitespace-pre-line">{job.details}</p>
            </div>
          )}

          {job.photoFileIds.length > 0 && (
            <div className="border-secondary mt-6 border-t pt-5">
              <h2 className="text-secondary text-sm font-semibold">Photos</h2>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {job.photoFileIds.map((fileId, i) => (
                  <li key={fileId}>
                    <a href={`/files/${fileId}`} target="_blank" rel="noreferrer" className="block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/files/${fileId}`}
                        alt={`Customer's photo ${i + 1}`}
                        loading="lazy"
                        className="ring-secondary aspect-square w-full rounded-xl object-cover ring-1"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* The customer, once you're booked. */}
        {booked && mine && (
          <section className="surface-card rounded-3xl p-5 sm:p-7">
            <h2 className="text-primary text-lg font-semibold">
              {job.status === 'done' ? 'Customer' : "You're booked. Call the customer"}
            </h2>
            <ul className="mt-4 flex flex-col gap-3">
              <Fact icon={User01}>{job.customer.name}</Fact>
              <Fact icon={MarkerPin01}>
                {job.area}, {job.city.name}
              </Fact>
            </ul>
            {job.customer.phone && (
              <a
                href={`tel:+91${job.customer.phone}`}
                className="liquid-glass text-md text-paper mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 font-semibold sm:w-auto"
              >
                <Phone className="size-5" aria-hidden />
                Call {job.customer.phone}
              </a>
            )}
            {job.myOffer && (
              <p className="text-tertiary mt-4 text-sm">
                Your visit fee:{' '}
                <span className="text-primary font-semibold">{rupees(job.myOffer.visitFee)}</span>.
                The customer pays you directly.
              </p>
            )}
          </section>
        )}

        {/* Your offer's state when you can't change it any more. */}
        {offerLine && !job.can.offer && !mine && (
          <p className="bg-secondary text-secondary rounded-2xl px-4 py-3 text-sm">{offerLine}.</p>
        )}

        {job.can.offer && <OfferForm job={job} />}
        <BookedActions job={job} />

        {job.status === 'cancelled' && (
          <section className="surface-card rounded-3xl p-5 sm:p-7">
            <h2 className="text-primary text-lg font-semibold">
              {job.cancelledBy === 'captain'
                ? 'You cancelled this job'
                : job.cancelledBy === 'admin'
                  ? 'Our team cancelled this request'
                  : 'The customer cancelled this request'}
            </h2>
            {job.cancelReason && (
              <p className="text-md text-secondary mt-2">“{job.cancelReason}”</p>
            )}
            {job.cancelledAt && (
              <p className="text-tertiary mt-2 text-sm">{formatDate(job.cancelledAt)}</p>
            )}
          </section>
        )}

        {job.status === 'expired' && (
          <p className="bg-secondary text-secondary rounded-2xl px-4 py-3 text-sm">
            This request closed without a booking.
          </p>
        )}

        {job.review && (
          <section className="surface-card rounded-3xl p-5 sm:p-7">
            <h2 className="text-primary text-lg font-semibold">The customer's review</h2>
            <div className="mt-3 flex items-center gap-2">
              <Stars rating={job.review.rating} />
              <span className="text-tertiary text-sm">{job.review.customerName}</span>
            </div>
            {job.review.text && (
              <p className="text-md text-primary mt-3 whitespace-pre-line">{job.review.text}</p>
            )}
            {job.review.status === 'hidden' && (
              <p className="text-tertiary mt-3 text-sm">
                Our team hid this review from your public profile.
              </p>
            )}
          </section>
        )}
        {job.status === 'done' && !job.review && mine && (
          <p className="text-tertiary text-sm">The customer hasn't left a review yet.</p>
        )}
      </div>
    </CaptainShell>
  );
}
