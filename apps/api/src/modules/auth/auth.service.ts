import { schema, type Db } from '@dhondo/db';
import {
  normalizeEmail,
  OTP_LENGTH,
  type AuthProvider,
  type AuthResponse,
  type AuthTokens,
  type ClientApp,
  type UserRole,
} from '@dhondo/shared';
import { and, desc, eq, gt, isNull, sql } from '@dhondo/db/orm';
import type { FastifyBaseLogger } from 'fastify';
import type { Env } from '../../config/env.ts';
import { loginCodeEmail } from '../../emails/login-code.ts';
import { welcomeEmail } from '../../emails/welcome.ts';
import { hmacSha256, randomDigits, randomToken, safeEqual, sha256 } from '../../lib/crypto.ts';
import { AppError, errors } from '../../lib/errors.ts';
import type { Mailer } from '../../lib/mailer.ts';
import type { RequestContext } from '../../lib/request-context.ts';
import { loadRoles, toPublicUser } from '../users/users.service.ts';
import type { GoogleVerifier } from './google.ts';
import { ACCESS_TOKEN_TTL_SECONDS, SESSION_TTL_MS, type TokenService } from './tokens.ts';

const { users, userRoles, authIdentities, emailOtps, sessions, authEvents } = schema;

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
/** Minimum wait between two codes for the same email. */
export const OTP_COOLDOWN_SECONDS = 60;
export const OTP_MAX_PER_HOUR = 5;

interface SignInIdentity {
  email: string;
  provider: AuthProvider;
  providerUserId: string;
  name: string | null;
  avatarUrl: string | null;
}

export interface AuthServiceDeps {
  db: Db;
  env: Env;
  mailer: Mailer;
  tokens: TokenService;
  /** Null when Google sign-in is not configured (no GOOGLE_CLIENT_IDS). */
  googleVerifier: GoogleVerifier | null;
  log: FastifyBaseLogger;
}

export type AuthService = ReturnType<typeof createAuthService>;

export function createAuthService({
  db,
  env,
  mailer,
  tokens,
  googleVerifier,
  log,
}: AuthServiceDeps) {
  const hashOtp = (email: string, code: string) => hmacSha256(env.HASH_SECRET, `${email}:${code}`);

  function isAllowedAdminEmail(email: string): boolean {
    if (env.ADMIN_EMAIL_DOMAINS.length === 0) return true;
    const domain = email.split('@')[1] ?? '';
    return env.ADMIN_EMAIL_DOMAINS.includes(domain);
  }

  async function recordEvent(event: typeof authEvents.$inferInsert) {
    try {
      await db.insert(authEvents).values(event);
    } catch (error) {
      // The security log must never break a login.
      log.error({ err: error }, 'Failed to record auth event');
    }
  }

  async function createSession(
    tx: Db,
    userId: string,
    app: ClientApp,
    ctx: RequestContext,
  ): Promise<{ sessionId: string; refreshToken: string }> {
    const refreshToken = randomToken();
    const [session] = await tx
      .insert(sessions)
      .values({
        userId,
        app,
        refreshTokenHash: sha256(refreshToken),
        userAgent: ctx.userAgent,
        ip: ctx.ip,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS[app]),
      })
      .returning({ id: sessions.id });

    return { sessionId: session!.id, refreshToken };
  }

  async function issueTokens(
    userId: string,
    sessionId: string,
    refreshToken: string,
  ): Promise<AuthTokens> {
    return {
      accessToken: await tokens.signAccessToken({ userId, sessionId }),
      accessTokenExpiresIn: ACCESS_TOKEN_TTL_SECONDS,
      refreshToken,
    };
  }

  /**
   * Shared final step of every login method: find or create the user, apply role rules for the
   * app they're using, and open a session.
   */
  async function signIn(
    identity: SignInIdentity,
    app: ClientApp,
    ctx: RequestContext,
  ): Promise<AuthResponse> {
    let result;
    try {
      result = await db.transaction(async (tx) => {
        let isNewUser = false;

        const [linked] = await tx
          .select({ user: users })
          .from(authIdentities)
          .innerJoin(users, eq(users.id, authIdentities.userId))
          .where(
            and(
              eq(authIdentities.provider, identity.provider),
              eq(authIdentities.providerUserId, identity.providerUserId),
            ),
          );

        let user = linked?.user;

        if (user) {
          await tx
            .update(authIdentities)
            .set({ lastUsedAt: new Date() })
            .where(
              and(
                eq(authIdentities.provider, identity.provider),
                eq(authIdentities.providerUserId, identity.providerUserId),
              ),
            );
        } else {
          [user] = await tx.select().from(users).where(eq(users.email, identity.email));

          if (!user) {
            // Admins are never created by signing up; see `pnpm create-admin`.
            if (app === 'admin') throw errors.notAdmin();
            [user] = await tx
              .insert(users)
              .values({
                email: identity.email,
                name: identity.name,
                avatarUrl: identity.avatarUrl,
                emailVerifiedAt: new Date(),
              })
              .returning();
            isNewUser = true;
          }

          // Same verified email, new sign-in method: link it to the existing account.
          await tx
            .insert(authIdentities)
            .values({
              userId: user!.id,
              provider: identity.provider,
              providerUserId: identity.providerUserId,
            })
            .onConflictDoNothing();
        }

        if (!user) throw errors.unauthorized();
        if (user.status === 'suspended') throw errors.accountSuspended();
        if (user.status === 'deleted') throw errors.unauthorized();

        const roles = await loadRoles(tx, user.id);

        if (app === 'admin') {
          if (!roles.includes('admin') || !isAllowedAdminEmail(user.email)) throw errors.notAdmin();
        } else if (!roles.includes(app)) {
          // Signing in from the customer or Captain app gives that role. One account can hold both.
          await tx.insert(userRoles).values({ userId: user.id, role: app }).onConflictDoNothing();
          roles.push(app);
        }

        [user] = await tx
          .update(users)
          .set({
            lastLoginAt: new Date(),
            emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
            name: user.name ?? identity.name,
            avatarUrl: user.avatarUrl ?? identity.avatarUrl,
          })
          .where(eq(users.id, user.id))
          .returning();

        const session = await createSession(tx, user!.id, app, ctx);
        return { user: user!, roles: roles as UserRole[], isNewUser, ...session };
      });
    } catch (error) {
      if (error instanceof AppError) {
        await recordEvent({
          email: identity.email,
          type: 'login_failed',
          app,
          ip: ctx.ip,
          userAgent: ctx.userAgent,
          metadata: { provider: identity.provider, reason: error.code },
        });
      }
      throw error;
    }

    await recordEvent({
      userId: result.user.id,
      email: identity.email,
      type: 'login_succeeded',
      app,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      metadata: { provider: identity.provider, isNewUser: result.isNewUser },
    });

    if (result.isNewUser) {
      // Not awaited: a slow mail server should not slow down login.
      mailer
        .send({ to: result.user.email, ...welcomeEmail({ name: result.user.name, app }) })
        .catch((error: unknown) => log.error({ err: error }, 'Failed to send welcome email'));
    }

    return {
      ...(await issueTokens(result.user.id, result.sessionId, result.refreshToken)),
      user: toPublicUser(result.user, result.roles),
      isNewUser: result.isNewUser,
    };
  }

  async function revokeSession(sessionId: string, reason: string) {
    await db
      .update(sessions)
      .set({ revokedAt: new Date(), revokedReason: reason })
      .where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)));
  }

  return {
    /** Emails a 6-digit login code. Works the same whether or not the account exists. */
    async requestEmailCode(rawEmail: string, ctx: RequestContext): Promise<void> {
      const email = normalizeEmail(rawEmail);

      const recent = await db
        .select({ createdAt: emailOtps.createdAt })
        .from(emailOtps)
        .where(
          and(eq(emailOtps.email, email), gt(emailOtps.createdAt, sql`now() - interval '1 hour'`)),
        )
        .orderBy(desc(emailOtps.createdAt));

      const last = recent[0];
      if (last && Date.now() - last.createdAt.getTime() < OTP_COOLDOWN_SECONDS * 1000) {
        throw errors.rateLimited('Please wait a minute before asking for a new code');
      }
      if (recent.length >= OTP_MAX_PER_HOUR) {
        throw errors.rateLimited('Too many codes requested. Please try again in an hour.');
      }

      const code = randomDigits(OTP_LENGTH);
      const otpId = await db.transaction(async (tx) => {
        // Only the newest code works.
        await tx
          .update(emailOtps)
          .set({ consumedAt: new Date() })
          .where(and(eq(emailOtps.email, email), isNull(emailOtps.consumedAt)));
        const [otp] = await tx
          .insert(emailOtps)
          .values({
            email,
            codeHash: hashOtp(email, code),
            expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000),
            ip: ctx.ip,
          })
          .returning({ id: emailOtps.id });
        return otp!.id;
      });

      try {
        await mailer.send({
          to: email,
          ...loginCodeEmail({ code, expiresInMinutes: OTP_TTL_MINUTES }),
        });
      } catch (error) {
        log.error({ err: error }, 'Failed to send login code email');
        await db.update(emailOtps).set({ consumedAt: new Date() }).where(eq(emailOtps.id, otpId));
        throw errors.emailFailed();
      }

      await recordEvent({ email, type: 'otp_requested', ip: ctx.ip, userAgent: ctx.userAgent });
    },

    async verifyEmailCode(
      rawEmail: string,
      code: string,
      app: ClientApp,
      ctx: RequestContext,
    ): Promise<AuthResponse> {
      const email = normalizeEmail(rawEmail);

      const [otp] = await db
        .select()
        .from(emailOtps)
        .where(
          and(
            eq(emailOtps.email, email),
            isNull(emailOtps.consumedAt),
            gt(emailOtps.expiresAt, new Date()),
          ),
        )
        .orderBy(desc(emailOtps.createdAt))
        .limit(1);

      const fail = async (error: AppError): Promise<never> => {
        await recordEvent({
          email,
          type: 'login_failed',
          app,
          ip: ctx.ip,
          userAgent: ctx.userAgent,
          metadata: { provider: 'email', reason: error.code },
        });
        throw error;
      };

      if (!otp) return fail(errors.invalidCode());
      if (otp.attempts >= OTP_MAX_ATTEMPTS) return fail(errors.tooManyAttempts());

      if (!safeEqual(hashOtp(email, code), otp.codeHash)) {
        await db
          .update(emailOtps)
          .set({ attempts: sql`${emailOtps.attempts} + 1` })
          .where(eq(emailOtps.id, otp.id));
        return fail(
          otp.attempts + 1 >= OTP_MAX_ATTEMPTS ? errors.tooManyAttempts() : errors.invalidCode(),
        );
      }

      // Mark used; the condition stops two simultaneous requests both using the same code.
      const consumed = await db
        .update(emailOtps)
        .set({ consumedAt: new Date() })
        .where(and(eq(emailOtps.id, otp.id), isNull(emailOtps.consumedAt)))
        .returning({ id: emailOtps.id });
      if (consumed.length === 0) return fail(errors.invalidCode());

      return signIn(
        { email, provider: 'email', providerUserId: email, name: null, avatarUrl: null },
        app,
        ctx,
      );
    },

    async loginWithGoogle(
      idToken: string,
      app: ClientApp,
      ctx: RequestContext,
    ): Promise<AuthResponse> {
      if (!googleVerifier) throw errors.googleNotConfigured();

      const profile = await googleVerifier(idToken);
      if (!profile) {
        await recordEvent({
          type: 'login_failed',
          app,
          ip: ctx.ip,
          userAgent: ctx.userAgent,
          metadata: { provider: 'google', reason: 'invalid_google_token' },
        });
        throw errors.invalidGoogleToken();
      }

      return signIn(
        {
          email: normalizeEmail(profile.email),
          provider: 'google',
          providerUserId: profile.sub,
          name: profile.name,
          avatarUrl: profile.picture,
        },
        app,
        ctx,
      );
    },

    /**
     * Swaps a refresh token for a new pair. The old refresh token stops working. If an old one is
     * used again, someone may have stolen it, so that device's session is ended.
     */
    async refresh(refreshToken: string, ctx: RequestContext): Promise<AuthTokens> {
      const hash = sha256(refreshToken);
      const [session] = await db.select().from(sessions).where(eq(sessions.refreshTokenHash, hash));

      if (!session) {
        const [reused] = await db
          .select({ id: sessions.id, userId: sessions.userId, app: sessions.app })
          .from(sessions)
          .where(and(eq(sessions.previousRefreshTokenHash, hash), isNull(sessions.revokedAt)));

        if (reused) {
          await revokeSession(reused.id, 'refresh_token_reused');
          await recordEvent({
            userId: reused.userId,
            type: 'refresh_token_reused',
            app: reused.app,
            ip: ctx.ip,
            userAgent: ctx.userAgent,
            metadata: { sessionId: reused.id },
          });
        }
        throw errors.unauthorized();
      }

      if (session.revokedAt || session.expiresAt <= new Date()) throw errors.unauthorized();

      const [user] = await db
        .select({ status: users.status })
        .from(users)
        .where(eq(users.id, session.userId));
      if (user?.status === 'suspended') throw errors.accountSuspended();
      if (user?.status !== 'active') throw errors.unauthorized();

      const newRefreshToken = randomToken();
      const rotated = await db
        .update(sessions)
        .set({
          refreshTokenHash: sha256(newRefreshToken),
          previousRefreshTokenHash: hash,
          lastUsedAt: new Date(),
          expiresAt: new Date(Date.now() + SESSION_TTL_MS[session.app]),
        })
        .where(and(eq(sessions.id, session.id), eq(sessions.refreshTokenHash, hash)))
        .returning({ id: sessions.id });
      if (rotated.length === 0) throw errors.unauthorized();

      return issueTokens(session.userId, session.id, newRefreshToken);
    },

    async logout(
      userId: string,
      sessionId: string,
      app: ClientApp,
      ctx: RequestContext,
    ): Promise<void> {
      await revokeSession(sessionId, 'logout');
      await recordEvent({ userId, type: 'logged_out', app, ip: ctx.ip, userAgent: ctx.userAgent });
    },
  };
}
