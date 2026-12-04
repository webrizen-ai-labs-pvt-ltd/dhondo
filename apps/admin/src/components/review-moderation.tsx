'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Button } from '@dhondo/ui/base/buttons/button';
import { moderateReview } from '@/app/actions';
import { fieldClass } from '@/lib/format';

/** Hide a review with a reason, or show it again. */
export function ReviewModeration({
  reviewId,
  status,
}: {
  reviewId: string;
  status: 'visible' | 'hidden';
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (change: { status: 'visible' | 'hidden'; reason?: string }) => {
    setError(null);
    startTransition(async () => {
      const result = await moderateReview(reviewId, change);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setOpen(false);
      setReason('');
      router.refresh();
    });
  };

  if (status === 'hidden') {
    return (
      <div className="flex flex-col items-start gap-2">
        <Button
          size="sm"
          color="secondary"
          onPress={() => run({ status: 'visible' })}
          isLoading={pending}
          showTextWhileLoading
        >
          Show again
        </Button>
        {error && <p className="text-error-primary text-sm">{error}</p>}
      </div>
    );
  }

  if (!open) {
    return (
      <Button size="sm" color="secondary" onPress={() => setOpen(true)}>
        Hide
      </Button>
    );
  }

  return (
    <form
      className="flex w-full flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (reason.trim().length < 3) {
          setError('Say briefly why it is hidden.');
          return;
        }
        run({ status: 'hidden', reason: reason.trim() });
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-primary text-sm font-semibold">Why hide it?</span>
        <input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={300}
          placeholder="e.g. Shares a phone number, or abusive language"
          className={fieldClass}
          autoFocus
        />
      </label>
      <p className="text-tertiary text-sm">
        A hidden review stops counting towards the Captain's rating. Only admins and the customer
        who wrote it can still see it.
      </p>
      {error && (
        <p role="alert" className="text-error-primary text-sm">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          size="sm"
          color="primary-destructive"
          type="submit"
          isLoading={pending}
          showTextWhileLoading
        >
          Hide review
        </Button>
        <Button size="sm" color="secondary" onPress={() => setOpen(false)} isDisabled={pending}>
          Never mind
        </Button>
      </div>
    </form>
  );
}
