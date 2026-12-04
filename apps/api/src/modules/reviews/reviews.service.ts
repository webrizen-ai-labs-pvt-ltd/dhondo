import type { ObjectId } from 'mongodb';
import type { ListReviewsQuery, ModerateReviewBody, Paginated, ReviewListItem, ReviewView } from '@dhondo/shared';
import { db, type ReviewDoc } from '../../lib/db';
import { ApiError } from '../../lib/http';
import { refreshRating } from '../captains/captains.service';

export const PAGE_SIZE = 20;

export const toReviewView = (r: ReviewDoc, customerName: string): ReviewView => ({
  id: r._id.toHexString(),
  jobId: r.jobId.toHexString(),
  captainId: r.captainId.toHexString(),
  // First name only: reviews are about the work, not the person who wrote them.
  customerName: customerName.split(' ')[0] || 'Customer',
  rating: r.rating,
  text: r.text,
  status: r.status,
  hiddenReason: r.hiddenReason,
  createdAt: r.createdAt.toISOString(),
});


async function withNames(docs: ReviewDoc[]) {
  const { users, jobs } = await db();
  const [people, js] = await Promise.all([
    users.find({ _id: { $in: docs.flatMap((d) => [d.customerId, d.captainId]) } }, { projection: { name: 1 } }).toArray(),
    jobs.find({ _id: { $in: docs.map((d) => d.jobId) } }, { projection: { title: 1 } }).toArray(),
  ]);
  const names = new Map(people.map((p) => [p._id.toHexString(), p.name ?? '']));
  const titles = new Map(js.map((j) => [j._id.toHexString(), j.title]));
  return docs.map((d) => ({
    ...toReviewView(d, names.get(d.customerId.toHexString()) || 'Customer'),
    captainName: names.get(d.captainId.toHexString()) || 'Captain',
    jobTitle: titles.get(d.jobId.toHexString()) ?? '',
  }));
}

/** A Captain's visible reviews, newest first (for the Captain app). */
export async function listCaptainReviews(captainId: ObjectId, pageNo: number): Promise<Paginated<ReviewListItem>> {
  const { reviews } = await db();
  const filter = { captainId, status: 'visible' as const };
  const [docs, total] = await Promise.all([
    reviews.find(filter).sort({ createdAt: -1 }).skip((pageNo - 1) * PAGE_SIZE).limit(PAGE_SIZE).toArray(),
    reviews.countDocuments(filter),
  ]);
  return { items: await withNames(docs), page: pageNo, pageSize: PAGE_SIZE, total };
}

/** Every review, for admins. */
export async function listAllReviews(query: ListReviewsQuery): Promise<Paginated<ReviewListItem>> {
  const { reviews } = await db();
  const filter = query.status ? { status: query.status } : {};
  const [docs, total] = await Promise.all([
    reviews.find(filter).sort({ createdAt: -1 }).skip((query.page - 1) * PAGE_SIZE).limit(PAGE_SIZE).toArray(),
    reviews.countDocuments(filter),
  ]);
  return { items: await withNames(docs), page: query.page, pageSize: PAGE_SIZE, total };
}

/** An admin hides a review (or shows it again). The Captain's rating is recounted. */
export async function moderateReview(adminId: ObjectId, id: ObjectId, body: ModerateReviewBody) {
  const { reviews } = await db();
  const hidden = body.status === 'hidden';
  const after = await reviews.findOneAndUpdate(
    { _id: id },
    {
      $set: {
        status: body.status,
        hiddenReason: hidden ? (body.reason ?? null) : null,
        hiddenBy: hidden ? adminId : null,
        updatedAt: new Date(),
      },
    },
    { returnDocument: 'after' },
  );
  if (!after) throw new ApiError(404, 'not_found', 'No review with that id.');
  await refreshRating(after.captainId);
  return (await withNames([after]))[0]!;
}
