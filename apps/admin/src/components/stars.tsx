import { Star01 } from '@untitledui/icons';

/** 1 to 5 stars, filled in marigold. */
export function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star01
          key={n}
          aria-hidden
          className={
            n <= rating ? 'fill-marigold text-marigold size-4' : 'text-fg-quaternary size-4'
          }
        />
      ))}
    </span>
  );
}
