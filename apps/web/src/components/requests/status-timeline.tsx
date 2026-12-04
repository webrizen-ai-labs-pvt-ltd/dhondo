import { Check, XClose } from '@untitledui/icons';
import type { JobView } from '@dhondo/shared';
import { cx } from '@dhondo/ui/utils/cx';
import { formatDate, plural } from '@/lib/format';

type StepState = 'done' | 'current' | 'todo' | 'stopped';
interface Step {
  label: string;
  at: string | null;
  state: StepState;
}

/** posted → offers → booked → done, or where it stopped (cancelled / expired). */
function stepsFor(job: JobView): Step[] {
  const posted: Step = { label: 'Posted', at: job.createdAt, state: 'done' };
  const offersLabel = job.offerCount > 0 ? plural(job.offerCount, 'offer') : 'Offers';
  switch (job.status) {
    case 'open':
      return [
        posted,
        { label: offersLabel, at: null, state: 'current' },
        { label: 'Booked', at: null, state: 'todo' },
        { label: 'Done', at: null, state: 'todo' },
      ];
    case 'booked':
      return [
        posted,
        { label: offersLabel, at: null, state: 'done' },
        { label: 'Booked', at: job.bookedAt, state: 'done' },
        { label: 'Done', at: null, state: 'current' },
      ];
    case 'done':
      return [
        posted,
        { label: offersLabel, at: null, state: 'done' },
        { label: 'Booked', at: job.bookedAt, state: 'done' },
        { label: 'Done', at: job.doneAt, state: 'done' },
      ];
    case 'cancelled':
      return [
        posted,
        {
          label: offersLabel,
          at: null,
          state: job.offerCount > 0 || job.bookedAt ? 'done' : 'todo',
        },
        ...(job.bookedAt ? [{ label: 'Booked', at: job.bookedAt, state: 'done' as const }] : []),
        { label: 'Cancelled', at: job.cancelledAt, state: 'stopped' },
      ];
    case 'expired':
      return [
        posted,
        { label: offersLabel, at: null, state: job.offerCount > 0 ? 'done' : 'todo' },
        { label: 'Expired', at: job.expiresAt, state: 'stopped' },
      ];
  }
}

export function StatusTimeline({ job }: { job: JobView }) {
  const steps = stepsFor(job);
  return (
    <ol aria-label="Progress" className="flex">
      {steps.map((step, index) => (
        <li
          key={step.label}
          aria-current={step.state === 'current' ? 'step' : undefined}
          className="relative flex flex-1 flex-col items-center text-center"
        >
          {index > 0 && (
            <span
              aria-hidden
              className={cx(
                'absolute top-3.5 right-1/2 h-0.5 w-full -translate-y-1/2',
                step.state === 'todo' ? 'bg-mist-line' : 'bg-ink',
              )}
            />
          )}
          <span
            aria-hidden
            className={cx(
              'relative z-10 flex size-7 items-center justify-center rounded-full',
              step.state === 'done' && 'bg-ink text-marigold',
              step.state === 'current' &&
                'ring-marigold-deep bg-white shadow-[0_0_0_4px_rgb(242_181_60/0.25)] ring-2',
              step.state === 'todo' && 'ring-mist-line bg-white ring-2',
              step.state === 'stopped' && 'bg-slate text-white',
            )}
          >
            {step.state === 'done' && <Check className="size-4" />}
            {step.state === 'stopped' && <XClose className="size-4" />}
            {step.state === 'current' && (
              <span className="bg-marigold-deep size-2 animate-pulse rounded-full" />
            )}
          </span>
          <span
            className={cx(
              'mt-2 text-xs font-semibold sm:text-sm',
              step.state === 'todo' ? 'text-tertiary' : 'text-primary',
            )}
          >
            {step.label}
            <span className="sr-only">
              {step.state === 'done'
                ? ' (done)'
                : step.state === 'current'
                  ? ' (now)'
                  : step.state === 'todo'
                    ? ' (to come)'
                    : ''}
            </span>
          </span>
          {step.at && <span className="text-tertiary text-xs">{formatDate(step.at)}</span>}
        </li>
      ))}
    </ol>
  );
}
