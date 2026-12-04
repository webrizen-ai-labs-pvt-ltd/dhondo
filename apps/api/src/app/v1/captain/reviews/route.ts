import { listReviewsQuery } from '@dhondo/shared';
import { json, readQuery, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { listCaptainReviews } from '@/modules/reviews/reviews.service';

/** This Captain's visible reviews. */
export const GET = route(async (request) => {
  const { userId } = await viewerFrom(request, ['captain']);
  const { page } = readQuery(request, listReviewsQuery);
  return json(await listCaptainReviews(userId, page));
});
