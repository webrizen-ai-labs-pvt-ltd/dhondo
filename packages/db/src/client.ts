import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index.ts';

export type Db = ReturnType<typeof createDb>['db'];

/**
 * Opens a connection pool to Postgres.
 * Call `close()` when the app shuts down so connections are released cleanly.
 */
export function createDb(databaseUrl: string) {
  const client = postgres(databaseUrl, {
    max: 10,
    // Supabase's connection pooler (port 6543) does not support prepared statements.
    prepare: false,
  });
  const db = drizzle(client, { schema });

  return {
    db,
    close: () => client.end({ timeout: 5 }),
  };
}

/** Returns true if the database answers a trivial query. Used by the health check. */
export async function pingDb(db: Db): Promise<boolean> {
  try {
    await db.execute(sql`select 1`);
    return true;
  } catch {
    return false;
  }
}
