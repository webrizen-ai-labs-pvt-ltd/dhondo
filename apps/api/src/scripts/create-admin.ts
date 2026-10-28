/**
 * Gives a person admin access to the Dhondo admin panel. Creates the account if needed.
 *
 *   pnpm create-admin you@webrizen.com
 *
 * Admins can't sign up through the apps, so the first admin must be created this way.
 */
import { createDb, schema } from '@dhondo/db';
import { emailSchema, normalizeEmail } from '@dhondo/shared';
import { loadEnv } from '../config/env.ts';

const rawEmail = process.argv[2];
if (!rawEmail || !emailSchema.safeParse(rawEmail.trim()).success) {
  console.error('Usage: pnpm create-admin <email>');
  process.exit(1);
}

const email = normalizeEmail(rawEmail);
const env = loadEnv();

const domain = email.split('@')[1] ?? '';
if (env.ADMIN_EMAIL_DOMAINS.length > 0 && !env.ADMIN_EMAIL_DOMAINS.includes(domain)) {
  console.error(
    `${email} is not in ADMIN_EMAIL_DOMAINS (${env.ADMIN_EMAIL_DOMAINS.join(', ')}). They would not be able to log in.`,
  );
  process.exit(1);
}

const { db, close } = createDb(env.DATABASE_URL);

try {
  const [user] = await db
    .insert(schema.users)
    .values({ email })
    .onConflictDoUpdate({ target: schema.users.email, set: { updatedAt: new Date() } })
    .returning();

  if (user!.status !== 'active') {
    console.error(`${email} is ${user!.status}. Reactivate the account first.`);
    process.exitCode = 1;
  } else {
    await db
      .insert(schema.userRoles)
      .values({ userId: user!.id, role: 'admin' })
      .onConflictDoNothing();
    console.log(
      `✓ ${email} is now an admin. They can log in to the admin panel with Google or an email code.`,
    );
  }
} finally {
  await close();
}
