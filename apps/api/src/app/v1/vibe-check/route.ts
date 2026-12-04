import { database } from '@/lib/db';
import { appVersion } from '@/lib/env';
import { json, route } from '@/lib/http';

/** Health check. 200 when the api and the database are both fine, 503 when not. */
export const GET = route(async () => {
  let dbOk = false;
  try {
    await (await database()).command({ ping: 1 });
    dbOk = true;
  } catch (error) {
    console.error('[api] vibe check: database unreachable', error);
  }
  return json(
    { vibe: dbOk ? 'immaculate' : 'off', version: appVersion(), database: dbOk ? 'ok' : 'down' },
    { status: dbOk ? 200 : 503 },
  );
});
