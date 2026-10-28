import {
  apiErrorSchema,
  authResponseSchema,
  authTokensSchema,
  googleLoginBodySchema,
  refreshBodySchema,
  requestEmailCodeBodySchema,
  verifyEmailCodeBodySchema,
} from '@dhondo/shared';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requestContext } from '../../lib/request-context.ts';
import { OTP_TTL_MINUTES } from './auth.service.ts';
import { getAuth, requireAuth } from './require-auth.ts';

const tags = ['Auth'];

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  const auth = app.authService;

  app.post(
    '/auth/email/request-code',
    {
      schema: {
        tags,
        summary: 'Email a 6-digit login code',
        description:
          'Always succeeds for a valid email, whether or not an account exists. One code per minute, five per hour, per email.',
        body: requestEmailCodeBodySchema,
        response: {
          200: z.object({ sent: z.literal(true), expiresInMinutes: z.number() }),
          429: apiErrorSchema,
        },
      },
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    },
    async (request) => {
      await auth.requestEmailCode(request.body.email, requestContext(request));
      return { sent: true as const, expiresInMinutes: OTP_TTL_MINUTES };
    },
  );

  app.post(
    '/auth/email/verify-code',
    {
      schema: {
        tags,
        summary: 'Log in with an email code',
        description:
          'Creates the account on first login. `app` decides the role a new user gets; admins cannot sign up.',
        body: verifyEmailCodeBodySchema,
        response: { 200: authResponseSchema, 400: apiErrorSchema, 403: apiErrorSchema },
      },
      config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
    },
    async (request) => {
      const { email, code, app: clientApp } = request.body;
      return auth.verifyEmailCode(email, code, clientApp, requestContext(request));
    },
  );

  app.post(
    '/auth/google',
    {
      schema: {
        tags,
        summary: 'Log in with Google',
        description:
          'Send the ID token from Google Sign-In (Android, iOS or web). Links to an existing account with the same email.',
        body: googleLoginBodySchema,
        response: { 200: authResponseSchema, 401: apiErrorSchema, 403: apiErrorSchema },
      },
      config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
    },
    async (request) => {
      const { idToken, app: clientApp } = request.body;
      return auth.loginWithGoogle(idToken, clientApp, requestContext(request));
    },
  );

  app.post(
    '/auth/refresh',
    {
      schema: {
        tags,
        summary: 'Get a new access token',
        description:
          'Returns a new access token and a new refresh token. The old refresh token stops working; reusing it logs the device out.',
        body: refreshBodySchema,
        response: { 200: authTokensSchema, 401: apiErrorSchema },
      },
      config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
    },
    async (request) => auth.refresh(request.body.refreshToken, requestContext(request)),
  );

  app.post(
    '/auth/logout',
    {
      schema: {
        tags,
        summary: 'Log out this device',
        security: [{ bearerAuth: [] }],
        response: { 204: z.null() },
      },
      preHandler: requireAuth(),
    },
    async (request, reply) => {
      const { userId, sessionId, app: clientApp } = getAuth(request);
      await auth.logout(userId, sessionId, clientApp, requestContext(request));
      return reply.code(204).send(null);
    },
  );
};
