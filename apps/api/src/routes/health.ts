import { pingDb } from '@dhondo/db';
import type { FastifyPluginAsync } from 'fastify';
import pkg from '../../package.json' with { type: 'json' };

/**
 * GET /health        Is the API process running? (used by hosting to restart a dead server)
 * GET /health/ready  Can the API do real work? Checks the database too.
 */
export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health', async () => ({
    status: 'ok',
    service: 'dhondo-api',
    version: pkg.version,
    uptimeSeconds: Math.round(process.uptime()),
  }));

  app.get('/health/ready', async (_request, reply) => {
    const database = (await pingDb(app.db)) ? 'up' : 'down';
    const ready = database === 'up';

    return reply.code(ready ? 200 : 503).send({
      status: ready ? 'ready' : 'not_ready',
      checks: { database },
    });
  });
};
