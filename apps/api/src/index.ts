import { createDb } from '@dhondo/db';
import { buildApp } from './app.ts';
import { loadEnv } from './config/env.ts';
import { createSmtpMailer } from './lib/mailer.ts';

const env = loadEnv();
const { db, close: closeDb } = createDb(env.DATABASE_URL);
const app = await buildApp({ env, db, mailer: createSmtpMailer(env) });

app.addHook('onClose', async () => {
  await closeDb();
});

// Finish in-flight requests and release DB connections before exiting.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    app.log.info({ signal }, 'Shutting down');
    await app.close();
    process.exit(0);
  });
}

try {
  await app.listen({ host: env.HOST, port: env.PORT });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
