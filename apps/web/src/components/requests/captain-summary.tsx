import { Briefcase01, Star01, Translate01 } from '@untitledui/icons';
import type { ReactNode } from 'react';
import type { CaptainCard } from '@dhondo/shared';
import { cx } from '@dhondo/ui/utils/cx';
import { plural } from '@/lib/format';

/** A Captain's photo, or their initials on a porcelain disc. */
export function CaptainPhoto({
  captain,
  size = 'md',
}: {
  captain: CaptainCard;
  size?: 'md' | 'lg';
}) {
  const box = size === 'lg' ? 'size-20' : 'size-14';
  if (captain.photoFileId) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/files/${captain.photoFileId}`}
        alt=""
        className={cx(box, 'ring-mist-line shrink-0 rounded-full object-cover ring-1')}
      />
    );
  }
  const initials = captain.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <span
      aria-hidden
      className={cx(
        box,
        'icon-tile headline text-ink rounded-full',
        size === 'lg' ? 'text-2xl' : 'text-lg',
      )}
    >
      {initials}
    </span>
  );
}

/** Name, rating, jobs done, experience and languages: what a customer weighs before booking. */
export function CaptainSummary({
  captain,
  size = 'md',
  aside,
}: {
  captain: CaptainCard;
  size?: 'md' | 'lg';
  /** Shown to the right of the name, e.g. the visit fee. */
  aside?: ReactNode;
}) {
  const { rating } = captain;
  return (
    <div className="flex items-start gap-4">
      <CaptainPhoto captain={captain} size={size} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-primary truncate text-lg font-semibold">{captain.name}</p>
            <p className="text-tertiary mt-0.5 flex items-center gap-1.5 text-sm">
              <Star01
                className={cx(
                  'size-4 shrink-0',
                  rating.count > 0 ? 'fill-marigold text-marigold-deep' : 'text-fg-quaternary',
                )}
                aria-hidden
              />
              {rating.count > 0 ? (
                <span>
                  <span className="text-primary font-semibold">{rating.average.toFixed(1)}</span> (
                  {plural(rating.count, 'review')})
                </span>
              ) : (
                <span>New on Dhondo</span>
              )}
            </p>
          </div>
          {aside}
        </div>
        <ul className="text-tertiary mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
          <li className="flex items-center gap-1.5">
            <Briefcase01 className="text-fg-quaternary size-4" aria-hidden />
            {plural(captain.jobsDone, 'job')} done
            {captain.experienceYears !== null && captain.experienceYears > 0 && (
              <> · {plural(captain.experienceYears, 'year')} experience</>
            )}
          </li>
          {captain.languages.length > 0 && (
            <li className="flex items-center gap-1.5">
              <Translate01 className="text-fg-quaternary size-4" aria-hidden />
              Speaks {captain.languages.join(', ')}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
