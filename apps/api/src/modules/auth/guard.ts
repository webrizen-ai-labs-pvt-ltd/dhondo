import { ObjectId } from 'mongodb';
import type { AppId, PassClaims, Role } from '@dhondo/shared';
import { checkPass } from '@dhondo/shared/pass';
import { safeEqual } from '../../lib/crypto';
import { db, type SessionDoc, type UserDoc } from '../../lib/db';
import { env } from '../../lib/env';
import { ApiError } from '../../lib/http';
import { publicKeyMap } from './pass-keys';

/**
 * Only our three frontends talk to the api (they call it from their servers).
 * They prove it with the shared INTERNAL_API_KEY in the x-dhondo-key header.
 */
export function requireInternal(request: Request) {
  const key = request.headers.get('x-dhondo-key') ?? '';
  if (!safeEqual(key, env().INTERNAL_API_KEY)) {
    throw new ApiError(401, 'unknown_client', 'This client is not allowed to call the api.');
  }
}

/** The visitor's IP, as forwarded by the frontend that called us. */
export function clientIp(request: Request): string | null {
  const forwarded = request.headers.get('x-dhondo-client-ip') ?? request.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim().slice(0, 64) || null;
}

export interface AuthContext {
  claims: PassClaims;
  user: UserDoc;
  session: SessionDoc;
  userId: ObjectId;
  sessionId: ObjectId;
}

const signedOut = () => new ApiError(401, 'signed_out', 'Sign in to continue.');

/**
 * Checks the ML-DSA-44 signature on the pass, then makes sure the session is
 * still alive and the person still has access. The frontends trust the pass
 * alone for speed; the api always double-checks, so blocking someone or
 * signing them out takes effect at once.
 */
export async function authenticate(
  request: Request,
  options: { roles?: Role[]; app?: AppId } = {},
): Promise<AuthContext> {
  requireInternal(request);

  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw signedOut();

  const check = checkPass(token, publicKeyMap());
  if (!check.valid) throw signedOut();
  const { claims } = check;
  if (options.app && claims.app !== options.app) throw signedOut();

  if (!ObjectId.isValid(claims.sid) || !ObjectId.isValid(claims.sub)) throw signedOut();
  const sessionId = new ObjectId(claims.sid);
  const userId = new ObjectId(claims.sub);

  const { sessions, users } = await db();
  const [session, user] = await Promise.all([
    sessions.findOne({ _id: sessionId, userId }),
    users.findOne({ _id: userId }),
  ]);
  if (!session || session.revokedAt || session.expiresAt <= new Date() || !user) throw signedOut();
  if (user.status !== 'active') throw signedOut();

  if (options.roles && !options.roles.some((role) => user.roles.includes(role))) {
    throw new ApiError(403, 'forbidden', "You don't have access to this.");
  }
  return { claims, user, session, userId, sessionId };
}
