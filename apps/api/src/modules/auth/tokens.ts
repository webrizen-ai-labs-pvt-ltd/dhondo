import type { ClientApp } from '@dhondo/shared';
import { jwtVerify, SignJWT } from 'jose';

/** Access tokens are short-lived so a leaked one stops working quickly. */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

/** How long a device stays logged in without being used. Every refresh extends it. */
export const SESSION_TTL_MS: Record<ClientApp, number> = {
  customer: 90 * 24 * 60 * 60 * 1000,
  captain: 90 * 24 * 60 * 60 * 1000,
  admin: 12 * 60 * 60 * 1000,
};

const ISSUER = 'dhondo-api';

export interface AccessTokenClaims {
  userId: string;
  sessionId: string;
}

export interface TokenService {
  signAccessToken(claims: AccessTokenClaims): Promise<string>;
  /** Returns the claims, or null if the token is invalid or expired. */
  verifyAccessToken(token: string): Promise<AccessTokenClaims | null>;
}

/**
 * Access tokens are signed JWTs. They only carry the user and session IDs: roles and account
 * status are read fresh from the database on every request, so changes apply immediately.
 */
export function createTokenService(secret: string): TokenService {
  const key = new TextEncoder().encode(secret);

  return {
    signAccessToken({ userId, sessionId }) {
      return new SignJWT({ sid: sessionId })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(userId)
        .setIssuer(ISSUER)
        .setIssuedAt()
        .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
        .sign(key);
    },

    async verifyAccessToken(token) {
      try {
        const { payload } = await jwtVerify(token, key, { issuer: ISSUER, algorithms: ['HS256'] });
        if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') return null;
        return { userId: payload.sub, sessionId: payload.sid };
      } catch {
        return null;
      }
    },
  };
}
