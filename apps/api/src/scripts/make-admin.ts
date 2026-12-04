/**
 * Gives someone the admin role (creating their account if needed).
 * The admin panel is invite-only, so this is how the first admin gets in.
 *
 *   bun run --cwd apps/api make-admin you@example.com
 */
import dns from 'node:dns';
import { ObjectId } from 'mongodb';
import { emailSchema } from '@dhondo/shared';
import { db, mongoClient } from '../lib/db';

// Bun on some Windows machines reads the DNS server as 127.0.0.1, so the
// mongodb+srv lookup fails. Fall back to public resolvers in that case.
if (dns.getServers().every((server) => server === '127.0.0.1' || server === '::1')) {
  dns.setServers(['1.1.1.1', '8.8.8.8']);
}

const parsed = emailSchema.safeParse(process.argv[2] ?? '');
if (!parsed.success) {
  console.error('Usage: bun run make-admin <email>');
  process.exit(1);
}
const email = parsed.data;

const { users } = await db();
const now = new Date();
const result = await users.updateOne(
  { email },
  {
    $addToSet: { roles: 'admin' },
    $set: { status: 'active', updatedAt: now },
    $setOnInsert: { _id: new ObjectId(), email, name: null, createdAt: now, lastSignInAt: null },
  },
  { upsert: true },
);

console.log(
  result.upsertedCount
    ? `Created ${email} as an admin. They can sign in to the admin panel now.`
    : `${email} is an admin now.`,
);
await (await mongoClient()).close();
