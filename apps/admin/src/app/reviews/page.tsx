import type { Metadata } from 'next';
import { listReviewsQuery, type Paginated, type ReviewListItem } from '@dhondo/shared';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { AdminShell } from '@/components/admin-shell';
import { EmptyNote, LinkTabs, PageHeading, Pager } from '@/components/page-parts';
import { ReviewModeration } from '@/components/review-moderation';
import { Stars } from '@/components/stars';
import { auth } from '@/lib/auth';
import { count, hrefWith, param, shortDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Reviews' };

export default async function ReviewsPage({ searchParams }: PageProps<'/reviews'>) {
  await auth.requireViewer();
  const raw = await searchParams;
  const parsed = listReviewsQuery.safeParse({ status: param(raw.status), page: param(raw.page) });
  const query = parsed.success ? parsed.data : listReviewsQuery.parse({});

  const result = await auth.api<Paginated<ReviewListItem>>(
    hrefWith('/v1/admin/reviews', { status: query.status, page: query.page }),
  );

  return (
    <AdminShell>
      <PageHeading
        eyebrow="Reviews"
        title="What customers say"
        description="Hide a review that shares personal details, is abusive or is spam. You can always show it again."
      />

      <div className="mt-8">
        <LinkTabs
          label="Filter reviews"
          tabs={[
            { label: 'All', href: '/reviews', active: !query.status },
            {
              label: 'Visible',
              href: '/reviews?status=visible',
              active: query.status === 'visible',
            },
            { label: 'Hidden', href: '/reviews?status=hidden', active: query.status === 'hidden' },
          ]}
        />
      </div>

      <p className="text-tertiary mt-6 text-sm">
        {count(result.total)} {result.total === 1 ? 'review' : 'reviews'}, newest first
      </p>

      {result.items.length === 0 ? (
        <div className="mt-3">
          <EmptyNote>
            {query.status === 'hidden' ? 'No hidden reviews.' : 'No reviews yet.'}
          </EmptyNote>
        </div>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {result.items.map((review) => (
            <li key={review.id} className="surface-card rounded-3xl p-4 md:p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars rating={review.rating} />
                    {review.status === 'hidden' && (
                      <Badge type="pill-color" size="sm" color="gray">
                        Hidden
                      </Badge>
                    )}
                    <span className="text-tertiary text-sm">{shortDate(review.createdAt)}</span>
                  </div>
                  <p className="text-primary mt-2 whitespace-pre-line">
                    {review.text || (
                      <span className="text-quaternary">No written review, just stars.</span>
                    )}
                  </p>
                  <p className="text-tertiary mt-2 text-sm">
                    {review.customerName} about{' '}
                    <a
                      href={`/captains/${review.captainId}`}
                      className="text-secondary font-semibold hover:underline"
                    >
                      {review.captainName}
                    </a>{' '}
                    for{' '}
                    <a
                      href={`/jobs/${review.jobId}`}
                      className="text-secondary font-semibold hover:underline"
                    >
                      {review.jobTitle || 'a request'}
                    </a>
                  </p>
                  {review.hiddenReason && (
                    <p className="text-tertiary mt-1 text-sm">
                      Hidden because: {review.hiddenReason}
                    </p>
                  )}
                </div>
                <div className="md:w-72 md:shrink-0">
                  <ReviewModeration
                    key={review.status}
                    reviewId={review.id}
                    status={review.status}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pager
        page={query.page}
        total={result.total}
        pageSize={result.pageSize}
        hrefFor={(page) => hrefWith('/reviews', { status: query.status, page })}
      />
    </AdminShell>
  );
}
