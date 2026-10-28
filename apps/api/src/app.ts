import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { Db } from '@dhondo/db';
import Fastify, { type FastifyError } from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import type { Env } from './config/env.ts';
import { AppError } from './lib/errors.ts';
import type { Mailer } from './lib/mailer.ts';
import { authRoutes } from './modules/auth/auth.routes.ts';
import { createAuthService, type AuthService } from './modules/auth/auth.service.ts';
import { createGoogleVerifier, type GoogleVerifier } from './modules/auth/google.ts';
import { createTokenService, type TokenService } from './modules/auth/tokens.ts';
import { usersRoutes } from './modules/users/users.routes.ts';
import { registerDocs } from './plugins/docs.ts';
import { healthRoutes } from './routes/health.ts';

declare module 'fastify' {
  interface FastifyInstance {
    env: Env;
    db: Db;
    tokens: TokenService;
    authService: AuthService;
  }
}

export interface AppDeps {
  env: Env;
  db: Db;
  mailer: Mailer;
  /** Overrides the real Google check (tests use a fake). Defaults to Google's verifier if configured. */
  googleVerifier?: GoogleVerifier | null;
}

/**
 * Builds the Fastify app without starting it.
 * Kept separate from index.ts so tests can create an app and send it fake requests.
 */
export async function buildApp({ env, db, mailer, googleVerifier }: AppDeps) {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            level: env.LOG_LEVEL,
            ...(env.NODE_ENV === 'development' && { transport: { target: 'pino-pretty' } }),
          },
  });

  // Request bodies and responses are validated with the Zod schemas from @dhondo/shared.
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  const tokens = createTokenService(env.JWT_SECRET);
  const verifier =
    googleVerifier !== undefined
      ? googleVerifier
      : env.GOOGLE_CLIENT_IDS.length > 0
        ? createGoogleVerifier(env.GOOGLE_CLIENT_IDS)
        : null;

  app.decorate('env', env);
  app.decorate('db', db);
  app.decorate('tokens', tokens);
  app.decorate(
    'authService',
    createAuthService({ db, env, mailer, tokens, googleVerifier: verifier, log: app.log }),
  );
  app.decorateRequest('auth', null);

  // This API returns JSON, where a Content-Security-Policy has no effect; it is turned off so
  // the /docs page (which needs inline scripts) works.
  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, {
    origin: env.CORS_ORIGINS,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });
  // Per-route limits (set on each route) by IP address. Per-email limits live in the auth service.
  await app.register(rateLimit, { global: false });

  app.setErrorHandler<FastifyError>((error, request, reply) => {
    if (error instanceof AppError) {
      return reply
        .code(error.statusCode)
        .send({ error: { code: error.code, message: error.message } });
    }
    if (hasZodFastifySchemaValidationErrors(error)) {
      const message = error.validation
        .map((issue) => `${issue.instancePath || 'body'} ${issue.message}`)
        .join('; ');
      return reply.code(400).send({ error: { code: 'validation_error', message } });
    }
    if (error.statusCode === 429) {
      return reply
        .code(429)
        .send({ error: { code: 'rate_limited', message: 'Too many requests. Please slow down.' } });
    }
    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({
        error: { code: error.code?.toLowerCase() ?? 'bad_request', message: error.message },
      });
    }
    request.log.error(error);
    return reply.code(500).send({
      error: { code: 'internal_error', message: 'Something went wrong. Please try again.' },
    });
  });

  app.setNotFoundHandler((_request, reply) =>
    reply.code(404).send({ error: { code: 'not_found', message: 'Route not found' } }),
  );

  if (env.API_DOCS_ENABLED) await registerDocs(app);

  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(usersRoutes);

  return app;
}
