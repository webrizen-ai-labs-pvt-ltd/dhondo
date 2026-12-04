'use client';

import { CheckCircle } from '@untitledui/icons';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { ActionResult, OfferView } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { SpotlightCard } from '@dhondo/ui/dhondo/spotlight-card';
import { FormAlert } from '@/components/form/form-alert';
import { firstName, rupees } from '@/lib/format';
import { CaptainSummary } from './captain-summary';

/** Offers on an open request. Booking asks once more before it commits. */
export function OfferList({
  jobId,
  offers,
  bookOffer,
}: {
  jobId: string;
  offers: OfferView[];
  bookOffer: (jobId: string, offerId: string) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState<{ offerId: string; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const book = (offerId: string) =>
    startTransition(async () => {
      setError(null);
      const result = await bookOffer(jobId, offerId);
      if (!result.ok) setError({ offerId, message: result.message });
      setConfirming(null);
      router.refresh();
    });

  return (
    <ul className="flex flex-col gap-3">
      {offers.map((offer) => {
        const name = firstName(offer.captain.name) || 'this Captain';
        return (
          <SpotlightCard key={offer.id} as="li" className="rounded-2xl">
            <div className="p-4 sm:p-5">
              <CaptainSummary
                captain={offer.captain}
                aside={
                  <div className="shrink-0 text-right">
                    <p className="headline text-primary text-2xl">{rupees(offer.visitFee)}</p>
                    <p className="text-tertiary text-xs">visit fee</p>
                  </div>
                }
              />
              {offer.note && (
                <blockquote className="bg-mist/70 text-secondary mt-4 rounded-xl px-4 py-3 text-sm">
                  “{offer.note}”
                </blockquote>
              )}

              {confirming === offer.id ? (
                <div className="ring-marigold-deep/40 bg-brand-25 mt-4 rounded-xl p-4 ring-1 ring-inset">
                  <p className="text-primary font-semibold">
                    Book {name} for a {rupees(offer.visitFee)} visit?
                  </p>
                  <p className="text-tertiary mt-1 text-sm">
                    You'll both see each other's number so you can fix a time. Pay {name} directly.
                  </p>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <Button
                      size="xl"
                      color="primary"
                      isLoading={pending}
                      iconLeading={CheckCircle}
                      onClick={() => book(offer.id)}
                    >
                      Yes, book {name}
                    </Button>
                    <Button
                      size="xl"
                      color="secondary"
                      isDisabled={pending}
                      onClick={() => setConfirming(null)}
                    >
                      Not yet
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  size="xl"
                  color="primary"
                  className="mt-4 w-full sm:w-auto"
                  isDisabled={pending}
                  onClick={() => {
                    setError(null);
                    setConfirming(offer.id);
                  }}
                >
                  Book this Captain
                </Button>
              )}
              {error?.offerId === offer.id && (
                <FormAlert className="mt-3">{error.message}</FormAlert>
              )}
            </div>
          </SpotlightCard>
        );
      })}
    </ul>
  );
}
