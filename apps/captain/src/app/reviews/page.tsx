import { Star01 } from '@untitledui/icons';
import type { Metadata } from 'next';
import type { Paginated, ReviewListItem } from '@dhondo/shared';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { CaptainShell } from '@/components/captain-shell';
import { Pager } from '@/components/pager';
import { Stars } from '@/components/stars';
import { auth } from '@/lib/auth';
import { getProfile, timeAgo } from '@/lib/captain';

export const metadata: Metadata = { title: 'Reviews' };

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await auth.requireViewer();
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Math.min(10_000, Number.parseInt(rawPage ?? '1', 10) || 1));
  const [profile, data] = await Promise.all([
    getProfile(),
    auth.api<Paginated<ReviewListItem>>(`/v1/captain/reviews?page=${page}`),
  ]);
  const { rating } = profile;

  return (
    <CaptainShell>
      <div className="mx-auto max-w-3xl">
        <h1 className="headline text-display-sm text-primary">
          Your <em>reviews</em>
        </h1>
        <p className="text-md text-tertiary mt-2 sm:text-lg">What customers said after a job.</p>

        <section className="grain bg-ink text-paper relative mt-8 flex items-center gap-5 overflow-hidden rounded-3xl p-6 sm:p-8">
          <IconTile tone="ink" size="lg">
            <Star01 />
          </IconTile>
          <div>
            <p className="headline text-display-md">
              {rating.count ? rating.average.toFixed(1) : 'New'}
            </p>
            <p className="text-paper/70 mt-1 text-sm">
              {rating.count
                ? `from ${rating.count} ${rating.count === 1 ? 'review' : 'reviews'} · ${profile.jobsDone} ${profile.jobsDone === 1 ? 'job' : 'jobs'} done`
                : 'No reviews yet. Finish a job and ask the customer to rate you.'}
            </p>
          </div>
        </section>

        {data.items.length > 0 && (
          <ul className="mt-6 flex flex-col gap-4">
            {data.items.map((review) => (
              <li key={review.id} className="surface-card rounded-3xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Stars rating={review.rating} />
                  <span className="text-tertiary text-sm">{timeAgo(review.createdAt)}</span>
                </div>
                {review.text && (
                  <p className="text-md text-primary mt-3 whitespace-pre-line">{review.text}</p>
                )}
                <p className="text-tertiary mt-3 text-sm">
                  <span className="text-secondary font-semibold">{review.customerName}</span> ·{' '}
                  <a
                    href={`/jobs/${review.jobId}`}
                    className="hover:text-secondary underline underline-offset-2"
                  >
                    {review.jobTitle}
                  </a>
                </p>
              </li>
            ))}
          </ul>
        )}
        <Pager
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          hrefFor={(p) => (p > 1 ? `/reviews?page=${p}` : '/reviews')}
        />
      </div>
    </CaptainShell>
  );
}
