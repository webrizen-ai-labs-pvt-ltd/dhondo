import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import type { Db } from '@dhondo/db';
import Fastify from 'fastify';
import type { Env } from './config/env.ts';
import { healthRoutes } from './routes/health.ts';

declare module 'fastify' {
  interface FastifyInstance {
    env: Env;
    db: Db;
  }
}

export interface AppDeps {
  env: Env;
  db: Db;
}

/**
 * Builds the Fastify app without starting it.
 * Kept separate from index.ts so tests can create an app and send it fake requests.
 */
export async function buildApp({ env, db }: AppDeps) {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            level: env.LOG_LEVEL,
            ...(env.NODE_ENV === 'development' && { transport: { target: 'pino-pretty' } }),
          },
  });

  app.decorate('env', env);
  app.decorate('db', db);

  await app.register(helmet);
  await app.register(cors, { origin: env.CORS_ORIGINS });

  await app.register(healthRoutes);

  return app;
}
