import { Star01 } from '@untitledui/icons';
import { cx } from '@dhondo/ui/utils/cx';

/** 1–5 stars, filled up to `rating` (rounded to the nearest whole star). */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  const filled = Math.round(rating);
  return (
    <span
      className={cx('inline-flex items-center gap-0.5', className)}
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star01
          key={n}
          aria-hidden
          className={cx(
            'size-4',
            n <= filled ? 'fill-marigold text-marigold-deep' : 'text-mist-line',
          )}
        />
      ))}
    </span>
  );
}
