import { z } from 'zod';
import type { CaptainCard } from './captains';
import { areaSchema, idSchema } from './users';

/**
 * A customer's request for help, and how it gets done.
 *
 *   open ──customer picks an offer──▶ booked ──either side──▶ done ──▶ customer reviews
 *    │                                  │
 *    ├──customer cancels──▶ cancelled ◀─┘ either side (or an admin) cancels
 *    └──nobody booked in time──▶ expired
 *
 * Approved Captains with the right skill in the same city see open requests
 * and send an offer: their visit fee and a note. Dhondo never handles the
 * money; the customer pays the Captain directly.
 */
export const JOB_STATUSES = ['open', 'booked', 'done', 'cancelled', 'expired'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  open: 'Waiting for offers',
  booked: 'Booked',
  done: 'Done',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

/** Open requests close on their own after this long. */
export const JOB_OPEN_HOURS = 48;

export const JOB_WHEN = ['asap', 'today', 'this_week', 'flexible'] as const;
export type JobWhen = (typeof JOB_WHEN)[number];
export const JOB_WHEN_LABELS: Record<JobWhen, string> = {
  asap: 'As soon as possible',
  today: 'Today',
  this_week: 'This week',
  flexible: "I'm flexible",
};

export const OFFER_STATUSES = ['pending', 'accepted', 'declined', 'withdrawn'] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export const createJobBody = z.object({
  serviceId: idSchema,
  title: z.string().trim().min(4, 'Say in a few words what needs doing.').max(80, 'Keep the title under 80 characters.'),
  details: z.string().trim().max(1000, 'Keep it under 1000 characters.').default(''),
  when: z.enum(JOB_WHEN),
  area: areaSchema,
  photoFileIds: z.array(idSchema).max(4, 'Add up to 4 photos.').default([]),
});
export type CreateJobBody = z.input<typeof createJobBody>;

export const offerBody = z.object({
  visitFee: z.coerce
    .number()
    .int('Use whole rupees.')
    .min(0, 'The fee cannot be negative.')
    .max(50_000, 'That fee looks too high for a visit.'),
  note: z.string().trim().max(400, 'Keep it under 400 characters.').default(''),
});
export type OfferBody = z.input<typeof offerBody>;

export const acceptOfferBody = z.object({ offerId: idSchema });

export const cancelJobBody = z.object({
  reason: z.string().trim().min(3, 'Say briefly why.').max(300, 'Keep it under 300 characters.'),
});
export type CancelJobBody = z.infer<typeof cancelJobBody>;

export const listJobsQuery = z.object({
  status: z.enum(JOB_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type ListJobsQuery = z.infer<typeof listJobsQuery>;

export interface OfferView {
  id: string;
  jobId: string;
  captain: CaptainCard;
  visitFee: number;
  note: string;
  status: OfferStatus;
  createdAt: string;
}

export interface ReviewView {
  id: string;
  jobId: string;
  captainId: string;
  customerName: string;
  rating: number;
  text: string;
  /** Hidden reviews are only shown to admins (and their author). */
  status: 'visible' | 'hidden';
  hiddenReason: string | null;
  createdAt: string;
}

export interface JobView {
  id: string;
  status: JobStatus;
  service: { id: string; name: string; icon: string };
  city: { id: string; name: string };
  area: string;
  title: string;
  details: string;
  when: JobWhen;
  photoFileIds: string[];
  createdAt: string;
  expiresAt: string;
  bookedAt: string | null;
  doneAt: string | null;
  cancelledAt: string | null;
  cancelledBy: 'customer' | 'captain' | 'admin' | null;
  cancelReason: string | null;
  customer: {
    id: string;
    name: string;
    /** Only for the booked Captain, the customer themself, and admins. */
    phone: string | null;
  };
  /** The booked Captain, once there is one. */
  captain: CaptainCard | null;
  /** How many Captains have offered (pending or accepted). */
  offerCount: number;
  /** Every offer. Only for the customer and admins. */
  offers: OfferView[] | null;
  /** The viewing Captain's own offer, if any. Only for Captains. */
  myOffer: OfferView | null;
  review: ReviewView | null;
  /** What the person looking can do right now. */
  can: {
    cancel: boolean;
    complete: boolean;
    review: boolean;
    offer: boolean;
  };
}
