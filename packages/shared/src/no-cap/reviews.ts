import { z } from 'zod';
import type { ReviewView } from './jobs';

/** A review in a list, with who it is about and which job. */
export interface ReviewListItem extends ReviewView {
  captainName: string;
  jobTitle: string;
}

/** A customer rates the Captain once a job is done. One review per job. */
export const reviewBody = z.object({
  rating: z.coerce.number().int().min(1, 'Pick 1 to 5 stars.').max(5, 'Pick 1 to 5 stars.'),
  text: z.string().trim().max(800, 'Keep it under 800 characters.').default(''),
});
export type ReviewBody = z.input<typeof reviewBody>;

/** Admins can hide a review (abuse, spam, personal details) and show it again. */
export const moderateReviewBody = z
  .object({
    status: z.enum(['visible', 'hidden']),
    reason: z.string().trim().max(300, 'Keep it under 300 characters.').optional(),
  })
  .refine((b) => b.status === 'visible' || (b.reason?.length ?? 0) >= 3, {
    error: 'Say briefly why it is hidden.',
    path: ['reason'],
  });
export type ModerateReviewBody = z.infer<typeof moderateReviewBody>;

export const listReviewsQuery = z.object({
  status: z.enum(['visible', 'hidden']).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type ListReviewsQuery = z.infer<typeof listReviewsQuery>;
