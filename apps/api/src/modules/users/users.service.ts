import { schema, type Db } from '@dhondo/db';
import {
  normalizeIndianPhone,
  type PublicUser,
  type SessionInfo,
  type UserRole,
} from '@dhondo/shared';
import { and, desc, eq, gt, isNull } from '@dhondo/db/orm';
import { errors } from '../../lib/errors.ts';
import type { RequestContext } from '../../lib/request-context.ts';

const { users, userRoles, authIdentities, sessions, authEvents } = schema;

type UserRow = typeof users.$inferSelect;

export function toPublicUser(user: UserRow, roles: UserRole[]): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    language: user.language,
    roles,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function loadRoles(db: Db, userId: string): Promise<UserRole[]> {
  const rows = await db
    .select({ role: userRoles.role })
    .from(userRoles)
    .where(eq(userRoles.userId, userId));
  return rows.map((row) => row.role);
}

export async function getPublicUser(db: Db, userId: string): Promise<PublicUser> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) throw errors.notFound('User not found');
  return toPublicUser(user, await loadRoles(db, userId));
}

export async function updateUser(
  db: Db,
  userId: string,
  changes: {
    name?: string | undefined;
    phone?: string | undefined;
    language?: 'en' | 'hi' | undefined;
  },
): Promise<PublicUser> {
  const values = {
    ...(changes.name !== undefined && { name: changes.name }),
    ...(changes.phone !== undefined && { phone: normalizeIndianPhone(changes.phone) }),
    ...(changes.language !== undefined && { language: changes.language }),
  };

  if (Object.keys(values).length > 0) {
    await db.update(users).set(values).where(eq(users.id, userId));
  }
  return getPublicUser(db, userId);
}

/** Devices the user is currently logged in on, most recently used first. */
export async function listActiveSessions(
  db: Db,
  userId: string,
  currentSessionId: string,
): Promise<SessionInfo[]> {
  const rows = await db
    .select()
    .from(sessions)
    .where(
      and(
        eq(sessions.userId, userId),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(sessions.lastUsedAt));

  return rows.map((row) => ({
    id: row.id,
    app: row.app,
    userAgent: row.userAgent,
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: row.lastUsedAt.toISOString(),
    current: row.id === currentSessionId,
  }));
}

export async function revokeOwnSession(
  db: Db,
  userId: string,
  sessionId: string,
  ctx: RequestContext,
): Promise<void> {
  const revoked = await db
    .update(sessions)
    .set({ revokedAt: new Date(), revokedReason: 'revoked_by_user' })
    .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId), isNull(sessions.revokedAt)))
    .returning({ id: sessions.id });

  if (revoked.length === 0) throw errors.notFound('Session not found');

  await db.insert(authEvents).values({
    userId,
    type: 'session_revoked',
    ip: ctx.ip,
    userAgent: ctx.userAgent,
    metadata: { sessionId },
  });
}

/**
 * Deletes an account as app stores require: personal data is wiped and every device is logged out.
 * The row itself stays (anonymised) so past jobs and reviews keep a valid reference.
 */
export async function deleteAccount(db: Db, userId: string, ctx: RequestContext): Promise<void> {
  const roles = await loadRoles(db, userId);
  if (roles.includes('admin')) {
    throw errors.forbidden('Admin accounts must be removed by another admin');
  }

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        status: 'deleted',
        email: `deleted-${userId}@deleted.dhondo.invalid`,
        name: null,
        phone: null,
        avatarUrl: null,
        deletedAt: now,
      })
      .where(eq(users.id, userId));
    await tx.delete(authIdentities).where(eq(authIdentities.userId, userId));
    await tx.delete(userRoles).where(eq(userRoles.userId, userId));
    await tx
      .update(sessions)
      .set({ revokedAt: now, revokedReason: 'account_deleted' })
      .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
    await tx.insert(authEvents).values({
      userId,
      type: 'account_deleted',
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
  });
}
