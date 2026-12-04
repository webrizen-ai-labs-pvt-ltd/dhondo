import type { CaptainStatus, JobStatus } from '@dhondo/shared';

type BadgeColor = 'gray' | 'warning' | 'success' | 'error' | 'brand' | 'blue';

export const captainStatusColor: Record<CaptainStatus, BadgeColor> = {
  draft: 'gray',
  submitted: 'warning',
  changes_requested: 'blue',
  approved: 'success',
  rejected: 'error',
  suspended: 'error',
};

export const jobStatusColor: Record<JobStatus, BadgeColor> = {
  open: 'warning',
  booked: 'blue',
  done: 'success',
  cancelled: 'gray',
  expired: 'gray',
};
