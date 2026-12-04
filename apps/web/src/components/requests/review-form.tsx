'use client';

import { Star01 } from '@untitledui/icons';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent, type KeyboardEvent } from 'react';
import type { ActionResult, ReviewBody } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { cx } from '@dhondo/ui/utils/cx';
import { FormAlert } from '@/components/form/form-alert';
import { TextArea } from '@/components/form/text-area';

const WORDS = ['', 'Poor', 'Could be better', 'Good', 'Very good', 'Excellent'];

/** 1 to 5 stars and a few optional words about the Captain. */
export function ReviewForm({
  jobId,
  captainName,
  reviewRequest,
}: {
  jobId: string;
  captainName: string;
  reviewRequest: (jobId: string, input: ReviewBody) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (rating < 1) {
      setError('Pick 1 to 5 stars.');
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await reviewRequest(jobId, { rating, text });
      if (result.ok) router.refresh();
      else setError(result.message);
    });
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') setRating((r) => Math.min(5, r + 1));
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown')
      setRating((r) => Math.max(1, r - 1));
    else return;
    event.preventDefault();
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div>
        <p id="rating-label" className="text-secondary text-sm font-medium">
          How was {captainName}?
        </p>
        <div
          role="radiogroup"
          aria-labelledby="rating-label"
          onKeyDown={onKey}
          className="mt-2 flex items-center gap-1"
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} star${value === 1 ? '' : 's'}: ${WORDS[value]}`}
              tabIndex={rating === value || (rating === 0 && value === 1) ? 0 : -1}
              onClick={() => setRating(value)}
              className="outline-focus-ring flex size-12 items-center justify-center rounded-xl transition focus-visible:outline-2"
            >
              <Star01
                aria-hidden
                className={cx(
                  'size-8 transition',
                  value <= rating
                    ? 'fill-marigold text-marigold-deep'
                    : 'text-mist-line hover:text-slate/50',
                )}
              />
            </button>
          ))}
          <span className="text-tertiary ml-2 text-sm" aria-hidden>
            {WORDS[rating]}
          </span>
        </div>
      </div>
      <TextArea
        label="Tell other customers about it"
        optional
        value={text}
        onChange={setText}
        rows={3}
        maxLength={800}
        placeholder="On time? Tidy? Fair price?"
      />
      {error && <FormAlert>{error}</FormAlert>}
      <Button
        type="submit"
        size="xl"
        color="primary"
        isLoading={pending}
        className="w-full sm:w-auto sm:self-start"
      >
        Post review
      </Button>
    </form>
  );
}
