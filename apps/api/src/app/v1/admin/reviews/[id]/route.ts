import { moderateReviewBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { moderateReview } from '@/modules/reviews/reviews.service';

type P = { params: Promise<{ id: string }> };

/** Hide a review (with a reason) or show it again. */
export const PATCH = route<P>(async (request, { params }) => {
  const { userId } = await viewerFrom(request, ['admin']);
  const id = toObjectId((await params).id, 'review');
  return json({ review: await moderateReview(userId, id, await readBody(request, moderateReviewBody)) });
});
