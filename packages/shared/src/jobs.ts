import { z } from 'zod';

/**
 * Every state a job (a service request) can be in.
 * See docs/architecture.md for the full lifecycle diagram.
 */
export const JOB_STATUSES = [
  'requested', // customer submitted the request
  'broadcasting', // free mode: offered to nearby Captains, waiting for accepts
  'assigned', // a Captain has the job
  'on_the_way', // Captain is travelling to the customer
  'in_progress', // work has started
  'completed', // work done
  'cancelled', // cancelled by customer, Captain or admin
  'expired', // no Captain accepted in time
] as const;

export const jobStatusSchema = z.enum(JOB_STATUSES);
export type JobStatus = z.infer<typeof jobStatusSchema>;

/** Which state a job may move to next. Anything not listed here is not allowed. */
export const JOB_TRANSITIONS: Record<JobStatus, readonly JobStatus[]> = {
  requested: ['broadcasting', 'assigned', 'cancelled'],
  broadcasting: ['assigned', 'expired', 'cancelled'],
  assigned: ['on_the_way', 'cancelled'],
  on_the_way: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
  expired: [],
};

export function canTransitionJob(from: JobStatus, to: JobStatus): boolean {
  return JOB_TRANSITIONS[from].includes(to);
}

/**
 * How the Captain was chosen.
 * - broadcast: free. Sent to nearby Captains, best of those who accept gets it.
 * - direct: paid (Dhondo Plus). Customer picks the Captain.
 */
export const BOOKING_MODES = ['broadcast', 'direct'] as const;

export const bookingModeSchema = z.enum(BOOKING_MODES);
export type BookingMode = z.infer<typeof bookingModeSchema>;
