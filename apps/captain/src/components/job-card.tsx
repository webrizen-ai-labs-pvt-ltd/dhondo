import { Calendar, ChevronRight, Clock, MarkerPin01, Users01 } from '@untitledui/icons';
import { JOB_STATUS_LABELS, JOB_WHEN_LABELS, type JobStatus, type JobView } from '@dhondo/shared';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { ServiceIcon } from '@dhondo/ui/dhondo/service-icon';
import { SpotlightCard } from '@dhondo/ui/dhondo/spotlight-card';
import { rupees, timeAgo } from '@/lib/captain';

export const JOB_STATUS_COLORS: Record<
  JobStatus,
  'brand' | 'success' | 'gray' | 'warning' | 'error'
> = {
  open: 'warning',
  booked: 'brand',
  done: 'success',
  cancelled: 'gray',
  expired: 'gray',
};

/** What the Captain's own offer on a job looks like, in a few words. */
export function myOfferLine(job: JobView): string | null {
  const offer = job.myOffer;
  if (!offer) return null;
  switch (offer.status) {
    case 'pending':
      return `You offered ${rupees(offer.visitFee)}`;
    case 'accepted':
      return `Booked at ${rupees(offer.visitFee)}`;
    case 'declined':
      return 'Customer picked someone else';
    case 'withdrawn':
      return 'You withdrew your offer';
  }
}

/** A request in a list: tap anywhere to open it. */
export function JobCard({ job, showStatus = false }: { job: JobView; showStatus?: boolean }) {
  const offerLine = myOfferLine(job);
  return (
    <SpotlightCard as="li">
      <a
        href={`/jobs/${job.id}`}
        className="outline-focus-ring block rounded-3xl p-4 focus-visible:outline-2 sm:p-5"
      >
        <div className="flex items-start gap-3.5">
          <IconTile size="md">
            <ServiceIcon name={job.service.icon} />
          </IconTile>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-tertiary text-xs font-semibold tracking-wide uppercase">
                {job.service.name}
              </span>
              {showStatus && (
                <Badge type="pill-color" size="sm" color={JOB_STATUS_COLORS[job.status]}>
                  {JOB_STATUS_LABELS[job.status]}
                </Badge>
              )}
            </div>
            <h3 className="text-md text-primary mt-1 font-semibold">{job.title}</h3>
            <ul className="text-tertiary mt-2 flex flex-col gap-1 text-sm">
              <li className="flex items-center gap-1.5">
                <MarkerPin01 className="size-4 shrink-0" aria-hidden />
                <span className="truncate">
                  {job.area}, {job.city.name}
                </span>
              </li>
              <li className="flex items-center gap-1.5">
                <Calendar className="size-4 shrink-0" aria-hidden />
                {JOB_WHEN_LABELS[job.when]}
              </li>
              <li className="flex items-center gap-1.5">
                <Clock className="size-4 shrink-0" aria-hidden />
                Posted {timeAgo(job.createdAt)}
              </li>
              {job.status === 'open' && (
                <li className="flex items-center gap-1.5">
                  <Users01 className="size-4 shrink-0" aria-hidden />
                  {job.offerCount === 0
                    ? 'No offers yet'
                    : job.offerCount === 1
                      ? '1 offer so far'
                      : `${job.offerCount} offers so far`}
                </li>
              )}
            </ul>
            {offerLine && (
              <p className="bg-secondary text-primary mt-3 inline-flex rounded-full px-3 py-1 text-sm font-medium">
                {offerLine}
              </p>
            )}
          </div>
          <ChevronRight className="text-fg-quaternary mt-1 size-5 shrink-0" aria-hidden />
        </div>
      </a>
    </SpotlightCard>
  );
}
