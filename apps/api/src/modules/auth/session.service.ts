import { ObjectId } from 'mongodb';
import { APP_INFO, type AppId, type PassClaims, type SessionInfo, type SignInResult } from '@dhondo/shared';
import { signPass } from '@dhondo/shared/pass';
import { randomToken, sha3Hex } from '../../lib/crypto';
import { db, type SessionDoc, type UserDoc } from '../../lib/db';
import { ApiError } from '../../lib/http';
import { toPublicUser } from '../users/to-public-user';
import { passKeys } from './pass-keys';

/** A pass is short-lived: the frontends trust it without asking us, so it must expire fast. */
export const PASS_TTL_SECONDS = 15 * 60;

/** How long someone stays signed in without coming back. Each visit pushes it forward. */
const SESSION_TTL_DAYS: Record<AppId, number> = { web: 30, captain: 30, admin: 7 };

/** Don't write to the database on every refresh: only move the expiry once an hour. */
const SLIDE_EVERY_MS = 60 * 60 * 1000;

const days = (n: number) => n * 24 * 60 * 60 * 1000;

function issuePass(user: UserDoc, sessionId: ObjectId, app: AppId): { pass: string; expiresAt: Date } {
  const iat = Math.floor(Date.now() / 1000);
  const claims: PassClaims = {
    sub: user._id.toHexString(),
    sid: sessionId.toHexString(),
    app,
    email: user.email,
    name: user.name,
    roles: user.roles,
    iat,
    exp: iat + PASS_TTL_SECONDS,
  };
  return { pass: signPass(claims, passKeys()), expiresAt: new Date(claims.exp * 1000) };
}

/** Someone may use an app if they are active and hold that app's role. */
export function assertCanUseApp(user: UserDoc, app: AppId) {
  if (user.status === 'blocked') {
    throw new ApiError(403, 'account_blocked', 'This account is blocked. Contact support if this is a mistake.');
  }
  if (!user.roles.includes(APP_INFO[app].role)) {
    throw new ApiError(403, 'not_allowed', `This account can't use ${APP_INFO[app].label}.`);
  }
}

export async function startSession(
  user: UserDoc,
  app: AppId,
  meta: { device: string | null; ip: string | null },
): Promise<SignInResult> {
  const { sessions } = await db();
  const now = new Date();
  const sessionToken = randomToken();
  const session: SessionDoc = {
    _id: new ObjectId(),
    userId: user._id,
    app,
    tokenHash: sha3Hex(sessionToken),
    device: meta.device,
    ip: meta.ip,
    createdAt: now,
    lastUsedAt: now,
    expiresAt: new Date(now.getTime() + days(SESSION_TTL_DAYS[app])),
    revokedAt: null,
  };
  await sessions.insertOne(session);

  const { pass, expiresAt } = issuePass(user, session._id, app);
  return {
    pass,
    passExpiresAt: expiresAt.toISOString(),
    sessionToken,
    sessionExpiresAt: session.expiresAt.toISOString(),
    user: toPublicUser(user),
  };
}

const sessionGone = () =>
  new ApiError(401, 'session_ended', 'You have been signed out. Sign in again to continue.');

/** Finds a live session for this token. Expired, revoked or wrong-app sessions count as gone. */
async function liveSession(sessionToken: string, app: AppId): Promise<SessionDoc> {
  const session = await (await db()).sessions.findOne({ tokenHash: sha3Hex(sessionToken) });
  if (!session || session.revokedAt || session.expiresAt <= new Date() || session.app !== app) {
    throw sessionGone();
  }
  return session;
}

/** Swaps a session token for a fresh pass. The session token itself stays the same. */
export async function refreshSession(sessionToken: string, app: AppId): Promise<SignInResult> {
  const { users, sessions } = await db();
  const session = await liveSession(sessionToken, app);
  const user = await users.findOne({ _id: session.userId });
  if (!user) throw sessionGone();
  try {
    assertCanUseApp(user, app);
  } catch (error) {
    await sessions.updateOne({ _id: session._id }, { $set: { revokedAt: new Date() } });
    throw error;
  }

  const now = new Date();
  let expiresAt = session.expiresAt;
  if (now.getTime() - session.lastUsedAt.getTime() > SLIDE_EVERY_MS) {
    expiresAt = new Date(now.getTime() + days(SESSION_TTL_DAYS[app]));
    await sessions.updateOne({ _id: session._id }, { $set: { lastUsedAt: now, expiresAt } });
  }

  const { pass, expiresAt: passExpiresAt } = issuePass(user, session._id, app);
  return {
    pass,
    passExpiresAt: passExpiresAt.toISOString(),
    sessionToken,
    sessionExpiresAt: expiresAt.toISOString(),
    user: toPublicUser(user),
  };
}

/** Sign out. Quietly succeeds if the session is already gone. */
export async function endSession(sessionToken: string): Promise<void> {
  await (await db()).sessions.updateOne(
    { tokenHash: sha3Hex(sessionToken), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

export async function revokeAllSessions(userId: ObjectId, exceptSessionId?: ObjectId): Promise<number> {
  const result = await (await db()).sessions.updateMany(
    { userId, revokedAt: null, ...(exceptSessionId && { _id: { $ne: exceptSessionId } }) },
    { $set: { revokedAt: new Date() } },
  );
  return result.modifiedCount;
}

export async function revokeSession(userId: ObjectId, sessionId: ObjectId): Promise<void> {
  const result = await (await db()).sessions.updateOne(
    { _id: sessionId, userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  if (result.matchedCount === 0) throw new ApiError(404, 'not_found', 'That session has already ended.');
}

export async function listSessions(userId: ObjectId, currentSessionId: ObjectId): Promise<SessionInfo[]> {
  const items = await (await db()).sessions
    .find({ userId, revokedAt: null, expiresAt: { $gt: new Date() } })
    .sort({ lastUsedAt: -1 })
    .limit(50)
    .toArray();
  return items.map((s) => ({
    id: s._id.toHexString(),
    app: s.app,
    device: s.device,
    createdAt: s.createdAt.toISOString(),
    lastUsedAt: s.lastUsedAt.toISOString(),
    current: s._id.equals(currentSessionId),
  }));
}
