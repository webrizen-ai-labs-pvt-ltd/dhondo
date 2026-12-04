import type { Catalog, PublicUser } from '@dhondo/shared';
import { auth } from '@/lib/auth';

/** The signed-in customer's own details (phone, city, area are not in the pass). */
export async function getMe(): Promise<PublicUser> {
  return (await auth.api<{ user: PublicUser }>('/v1/me')).user;
}

/** Live services and every city (live or coming soon). */
export function getCatalog(): Promise<Catalog> {
  return auth.api<Catalog>('/v1/catalog');
}

/** Where to send someone who still has to add their details, coming back to `next` after. */
export const onboardingHref = (next: string) => `/onboarding?next=${encodeURIComponent(next)}`;
