'use client';

import { CheckCircle } from '@untitledui/icons';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import { cancelJobBody, type ActionResult } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { FormAlert } from '@/components/form/form-alert';
import { TextArea } from '@/components/form/text-area';

/** "Mark as done", with one more tap to confirm. */
export function CompleteButton({
  jobId,
  captainName,
  completeRequest,
}: {
  jobId: string;
  captainName: string;
  completeRequest: (jobId: string) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const complete = () =>
    startTransition(async () => {
      const result = await completeRequest(jobId);
      if (result.ok) router.refresh();
      else setError(result.message);
      setConfirming(false);
    });

  return (
    <div className="flex flex-col gap-3">
      {confirming ? (
        <div className="bg-brand-25 ring-marigold-deep/40 rounded-xl p-4 ring-1 ring-inset">
          <p className="text-primary font-semibold">Has {captainName} finished the job?</p>
          <p className="text-tertiary mt-1 text-sm">You can rate them next.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button
              size="xl"
              color="primary"
              isLoading={pending}
              onClick={complete}
              iconLeading={CheckCircle}
            >
              Yes, it's done
            </Button>
            <Button
              size="xl"
              color="secondary"
              isDisabled={pending}
              onClick={() => setConfirming(false)}
            >
              Not yet
            </Button>
          </div>
        </div>
      ) : (
        <Button
          size="xl"
          color="primary"
          iconLeading={CheckCircle}
          className="w-full sm:w-auto sm:self-start"
          onClick={() => {
            setError(null);
            setConfirming(true);
          }}
        >
          Mark as done
        </Button>
      )}
      {error && <FormAlert>{error}</FormAlert>}
    </div>
  );
}

/** Cancel, with a short reason (the Captain sees it if one is booked). */
export function CancelPanel({
  jobId,
  booked,
  cancelRequest,
}: {
  jobId: string;
  booked: boolean;
  cancelRequest: (jobId: string, reason: string) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = cancelJobBody.safeParse({ reason });
    if (!parsed.success) {
      setError(parsed.error.issues[0]!.message);
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await cancelRequest(jobId, parsed.data.reason);
      if (result.ok) {
        setOpen(false);
        router.refresh();
      } else setError(result.message);
    });
  };

  if (!open) {
    return (
      <Button
        size="lg"
        color="tertiary-destructive"
        className="min-h-11 self-start"
        onClick={() => setOpen(true)}
      >
        Cancel this request
      </Button>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="surface-card flex flex-col gap-4 rounded-2xl p-5">
      <div>
        <p className="text-primary font-semibold">Cancel this request?</p>
        <p className="text-tertiary mt-1 text-sm">
          {booked
            ? "We'll let the Captain know so they don't make the trip."
            : 'Captains will stop seeing it and no one can book it.'}
        </p>
      </div>
      <TextArea
        label="Why are you cancelling?"
        value={reason}
        onChange={setReason}
        rows={3}
        maxLength={300}
        placeholder={
          booked ? 'e.g. Fixed it myself, or the time no longer works' : 'e.g. Found someone else'
        }
        error={error}
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" size="xl" color="primary-destructive" isLoading={pending}>
          Cancel request
        </Button>
        <Button size="xl" color="secondary" isDisabled={pending} onClick={() => setOpen(false)}>
          Keep it
        </Button>
      </div>
    </form>
  );
}
