import { JOB_STATUS_LABELS, type JobStatus } from '@dhondo/shared';
import { BadgeWithDot } from '@dhondo/ui/base/badges/badges';

const COLORS = {
  open: 'brand',
  booked: 'success',
  done: 'slate',
  cancelled: 'gray',
  expired: 'gray',
} as const satisfies Record<JobStatus, string>;

export function StatusBadge({ status, size = 'md' }: { status: JobStatus; size?: 'sm' | 'md' }) {
  return (
    <BadgeWithDot type="pill-color" color={COLORS[status]} size={size}>
      {JOB_STATUS_LABELS[status]}
    </BadgeWithDot>
  );
}
