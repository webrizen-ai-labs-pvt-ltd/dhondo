import { listReviewsQuery } from '@dhondo/shared';
import { json, readQuery, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { listAllReviews } from '@/modules/reviews/reviews.service';

export const GET = route(async (request) => {
  await viewerFrom(request, ['admin']);
  return json(await listAllReviews(readQuery(request, listReviewsQuery)));
});
