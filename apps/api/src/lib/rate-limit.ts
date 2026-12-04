import { ApiError } from './http';
import { db } from './db';

/**
 * Fixed-window counter stored in Mongo, so it works across every server
 * instance. Throws a 429 once `max` is passed inside `windowSeconds`.
 */
export async function rateLimit(key: string, max: number, windowSeconds: number) {
  const { rateLimits } = await db();
  const now = new Date();

  const doc = await rateLimits.findOneAndUpdate(
    { _id: key, expiresAt: { $gt: now } },
    { $inc: { count: 1 } },
    { returnDocument: 'after' },
  );
  if (doc) {
    if (doc.count > max) {
      const wait = Math.max(1, Math.ceil((doc.expiresAt.getTime() - now.getTime()) / 1000));
      throw new ApiError(429, 'slow_down', `Slow down a little. Try again in ${humanWait(wait)}.`);
    }
    return;
  }

  // No live window: start a new one (replacing an expired one the TTL monitor hasn't removed yet).
  await rateLimits.replaceOne(
    { _id: key },
    { count: 1, expiresAt: new Date(now.getTime() + windowSeconds * 1000) },
    { upsert: true },
  );
}

function humanWait(seconds: number) {
  if (seconds < 60) return `${seconds} seconds`;
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1 ? 'a minute' : `${minutes} minutes`;
}
