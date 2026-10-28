import { schema } from '@dhondo/db';
import type { ClientApp, UserRole } from '@dhondo/shared';
import { and, eq } from '@dhondo/db/orm';
import type { FastifyRequest } from 'fastify';
import { errors } from '../../lib/errors.ts';
import { loadRoles } from '../users/users.service.ts';

const { users, sessions } = schema;

export interface AuthContext {
  userId: string;
  sessionId: string;
  app: ClientApp;
  /** Roles usable in this session. Admin powers only count in admin-panel sessions. */
  roles: UserRole[];
}

declare module 'fastify' {
  interface FastifyRequest {
    auth: AuthContext | null;
  }
}

/**
 * Route guard. `requireAuth()` lets in any logged-in user; `requireAuth('admin')` only admins, and
 * so on. Account status and roles are checked against the database on every request, so a
 * suspension, role change or logout takes effect immediately.
 */
export function requireAuth(...allowedRoles: UserRole[]) {
  return async function authenticate(request: FastifyRequest): Promise<void> {
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw errors.unauthorized();

    const claims = await request.server.tokens.verifyAccessToken(header.slice('Bearer '.length));
    if (!claims) throw errors.unauthorized();

    const { db } = request.server;
    const [row] = await db
      .select({
        status: users.status,
        app: sessions.app,
        revokedAt: sessions.revokedAt,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.id, claims.sessionId), eq(sessions.userId, claims.userId)));

    if (!row || row.revokedAt || row.expiresAt <= new Date()) throw errors.unauthorized();
    if (row.status === 'suspended') throw errors.accountSuspended();
    if (row.status !== 'active') throw errors.unauthorized();

    // An admin who logs into the customer app is just a customer there.
    const roles = (await loadRoles(db, claims.userId)).filter(
      (role) => role !== 'admin' || row.app === 'admin',
    );

    if (allowedRoles.length > 0 && !allowedRoles.some((role) => roles.includes(role))) {
      throw errors.forbidden();
    }

    request.auth = { userId: claims.userId, sessionId: claims.sessionId, app: row.app, roles };
  };
}

/** Reads the auth context inside a route protected by `requireAuth`. */
export function getAuth(request: FastifyRequest): AuthContext {
  if (!request.auth) throw errors.unauthorized();
  return request.auth;
}
