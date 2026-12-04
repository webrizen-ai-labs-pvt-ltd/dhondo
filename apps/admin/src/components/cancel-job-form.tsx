'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Button } from '@dhondo/ui/base/buttons/button';
import { cancelJob } from '@/app/actions';
import { fieldClass } from '@/lib/format';

/** Cancel a request on the team's behalf, with a reason the customer and Captain see. */
export function CancelJobForm({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button color="secondary-destructive" onPress={() => setOpen(true)}>
        Cancel request
      </Button>
    );
  }

  const submit = () => {
    setError(null);
    if (reason.trim().length < 3) {
      setError('Say briefly why.');
      return;
    }
    if (!window.confirm('Cancel this request? This cannot be undone.')) return;
    startTransition(async () => {
      const result = await cancelJob(jobId, { reason: reason.trim() });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-primary text-sm font-semibold">Why are you cancelling it?</span>
        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          maxLength={300}
          placeholder="e.g. Duplicate request, or the customer asked us to."
          className={fieldClass}
        />
        <span className="text-tertiary text-sm">
          The customer and any booked Captain can see this reason.
        </span>
      </label>
      {error && (
        <p role="alert" className="text-error-primary text-sm">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          color="primary-destructive"
          onPress={submit}
          isLoading={pending}
          showTextWhileLoading
        >
          Cancel request
        </Button>
        <Button color="secondary" onPress={() => setOpen(false)} isDisabled={pending}>
          Keep it
        </Button>
      </div>
    </div>
  );
}
