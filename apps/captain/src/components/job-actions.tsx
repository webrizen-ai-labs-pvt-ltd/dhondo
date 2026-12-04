'use client';

import { CheckCircle, Send01, XCircle } from '@untitledui/icons';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import { cancelJobBody, offerBody, type ActionResult, type JobView } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { Input } from '@dhondo/ui/base/input/input';
import { cancelJob, completeJob, sendOffer, withdrawOffer } from '@/app/actions';
import { FormMessage, TextArea } from './form-bits';

type Message = { ok: boolean; text: string } | null;

function useRun() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<Message>(null);
  const run = (action: () => Promise<ActionResult>, success: string, after?: () => void) =>
    startTransition(async () => {
      setMessage(null);
      const result = await action();
      setMessage(result.ok ? { ok: true, text: success } : { ok: false, text: result.message });
      if (result.ok) {
        after?.();
        router.refresh();
      }
    });
  return { pending, message, setMessage, run };
}

/** Send or change your visit fee, or take the offer back. */
export function OfferForm({ job }: { job: Pick<JobView, 'id' | 'myOffer'> }) {
  const pending = job.myOffer?.status === 'pending' ? job.myOffer : null;
  const { pending: busy, message, setMessage, run } = useRun();
  const [fee, setFee] = useState(pending ? String(pending.visitFee) : '');
  const [note, setNote] = useState(pending?.note ?? '');
  const [feeError, setFeeError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (fee.trim() === '') {
      setFeeError('Enter your visit fee in rupees. Use 0 if the visit is free.');
      return;
    }
    const parsed = offerBody.safeParse({ visitFee: fee, note });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      if (issue?.path[0] === 'visitFee') setFeeError(issue.message);
      else setMessage({ ok: false, text: issue?.message ?? 'Check what you entered.' });
      return;
    }
    setFeeError(null);
    run(
      () => sendOffer(job.id, parsed.data),
      pending ? 'Offer updated.' : 'Offer sent. The customer will see it now.',
    );
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="surface-card flex flex-col gap-5 rounded-3xl p-5 sm:p-7"
    >
      <div>
        <h2 className="text-primary text-lg font-semibold">
          {pending ? 'Your offer' : 'Send an offer'}
        </h2>
        <p className="text-tertiary mt-1 text-sm">
          Your fee to come and look. Agree the full price with the customer there. They pay you
          directly; Dhondo takes nothing.
        </p>
      </div>
      <Input
        label="Visit fee (₹)"
        size="lg"
        inputMode="numeric"
        placeholder="200"
        value={fee}
        onChange={(v) => setFee(v.replace(/\D/g, '').slice(0, 5))}
        isInvalid={Boolean(feeError)}
        hint={feeError}
        className="sm:max-w-48"
      />
      <TextArea
        label="Note for the customer (optional)"
        placeholder="For example: I can come today after 4 pm. I'll bring spare parts."
        value={note}
        onChange={setNote}
        maxLength={400}
        rows={3}
      />
      <FormMessage message={message} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          type="submit"
          size="xl"
          color="primary"
          iconTrailing={Send01}
          isLoading={busy}
          className="w-full sm:w-auto"
        >
          {pending ? 'Update offer' : 'Send offer'}
        </Button>
        {pending && (
          <Button
            size="xl"
            color="secondary-destructive"
            isDisabled={busy}
            className="w-full sm:w-auto"
            onClick={() => {
              if (window.confirm('Take back your offer? The customer will no longer see it.')) {
                run(
                  () => withdrawOffer(job.id),
                  'Offer withdrawn.',
                  () => {
                    setFee('');
                    setNote('');
                  },
                );
              }
            }}
          >
            Withdraw offer
          </Button>
        )}
      </div>
    </form>
  );
}

/** Mark a booked job done, or cancel it with a reason. Shown only when `job.can` allows. */
export function BookedActions({ job }: { job: Pick<JobView, 'id' | 'can'> }) {
  const { pending, message, setMessage, run } = useRun();
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  if (!job.can.complete && !job.can.cancel) return null;

  const confirmCancel = (event: FormEvent) => {
    event.preventDefault();
    const parsed = cancelJobBody.safeParse({ reason });
    if (!parsed.success) {
      setReasonError(parsed.error.issues[0]?.message ?? 'Say briefly why.');
      return;
    }
    setReasonError(null);
    run(
      () => cancelJob(job.id, parsed.data.reason),
      'Job cancelled. We let the customer know.',
      () => setCancelling(false),
    );
  };

  return (
    <section className="surface-card flex flex-col gap-4 rounded-3xl p-5 sm:p-7">
      <h2 className="text-primary text-lg font-semibold">Finished?</h2>
      {job.can.complete && (
        <>
          <p className="text-tertiary text-sm">
            Mark it done once the work is finished. The customer can then rate you.
          </p>
          <Button
            size="xl"
            color="primary"
            iconLeading={CheckCircle}
            isLoading={pending && !cancelling}
            isDisabled={pending}
            className="w-full sm:w-auto sm:self-start"
            onClick={() => {
              setMessage(null);
              if (window.confirm('Mark this job as done?'))
                run(() => completeJob(job.id), 'Marked as done. Nice work!');
            }}
          >
            Mark job done
          </Button>
        </>
      )}
      {job.can.cancel &&
        (cancelling ? (
          <form
            onSubmit={confirmCancel}
            noValidate
            className="border-secondary flex flex-col gap-4 border-t pt-4"
          >
            <TextArea
              label="Why are you cancelling?"
              placeholder="For example: I'm unwell and can't come today."
              value={reason}
              onChange={setReason}
              maxLength={300}
              rows={3}
              error={reasonError}
              hint="The customer sees this."
            />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="submit"
                size="xl"
                color="primary-destructive"
                isLoading={pending}
                className="w-full sm:w-auto"
              >
                Cancel the job
              </Button>
              <Button
                size="xl"
                color="secondary"
                isDisabled={pending}
                className="w-full sm:w-auto"
                onClick={() => setCancelling(false)}
              >
                Keep the job
              </Button>
            </div>
          </form>
        ) : (
          <Button
            size="lg"
            color="tertiary-destructive"
            iconLeading={XCircle}
            isDisabled={pending}
            className="self-start"
            onClick={() => {
              setMessage(null);
              setCancelling(true);
            }}
          >
            I can't do this job
          </Button>
        ))}
      <FormMessage message={message} />
    </section>
  );
}
