import { schema, type Db } from '@dhondo/db';
import { eq, sql } from '@dhondo/db/orm';
import { createTestDb } from '@dhondo/db/testing';
import type { AuthResponse, ClientApp } from '@dhondo/shared';
import { buildApp } from '../src/app.ts';
import { loadEnv } from '../src/config/env.ts';
import type { Mail, Mailer } from '../src/lib/mailer.ts';
import type { GoogleProfile, GoogleVerifier } from '../src/modules/auth/google.ts';

/** Collects emails instead of sending them. Set `failing` to simulate a broken mail server. */
export class MemoryMailer implements Mailer {
  sent: Mail[] = [];
  failing = false;

  async send(mail: Mail): Promise<void> {
    if (this.failing) throw new Error('SMTP server unavailable');
    this.sent.push(mail);
  }

  /** The 6-digit code from the most recent login email sent to this address. */
  lastCodeFor(email: string): string {
    const mail = this.sent.findLast((m) => m.to === email && m.subject.includes('login code'));
    const code = mail?.text.match(/\b(\d{6})\b/)?.[1];
    if (!code) throw new Error(`No login code was emailed to ${email}`);
    return code;
  }
}

type AppInstance = Awaited<ReturnType<typeof buildApp>>;

export interface TestContext {
  app: AppInstance;
  db: Db;
  mailer: MemoryMailer;
  /** Fake Google: ID token string → the profile Google would return. */
  googleTokens: Map<string, GoogleProfile>;
  close: () => Promise<void>;
}

export async function createTestApp(
  options: { env?: Record<string, string>; googleEnabled?: boolean } = {},
): Promise<TestContext> {
  const env = loadEnv({ NODE_ENV: 'test', API_DOCS_ENABLED: 'true', ...options.env });
  const { db, close } = await createTestDb();
  const mailer = new MemoryMailer();
  const googleTokens = new Map<string, GoogleProfile>();
  const googleVerifier: GoogleVerifier | null =
    options.googleEnabled === false ? null : async (token) => googleTokens.get(token) ?? null;

  const app = await buildApp({ env, db, mailer, googleVerifier });

  return {
    app,
    db,
    mailer,
    googleTokens,
    close: async () => {
      await app.close();
      await close();
    },
  };
}

/** A different fake IP per request, so per-IP rate limits don't interfere between tests. */
export function randomIp(): string {
  const part = () => Math.floor(Math.random() * 250) + 1;
  return `10.${part()}.${part()}.${part()}`;
}

/** Full email-code login, like an app would do it. */
export async function loginWithEmail(
  t: TestContext,
  email: string,
  app: ClientApp = 'customer',
): Promise<AuthResponse> {
  await allowNewCode(t.db, email);
  const requested = await t.app.inject({
    method: 'POST',
    url: '/auth/email/request-code',
    remoteAddress: randomIp(),
    payload: { email },
  });
  if (requested.statusCode !== 200) throw new Error(`request-code failed: ${requested.body}`);

  const verified = await t.app.inject({
    method: 'POST',
    url: '/auth/email/verify-code',
    remoteAddress: randomIp(),
    payload: { email, code: t.mailer.lastCodeFor(email), app },
  });
  if (verified.statusCode !== 200) throw new Error(`verify-code failed: ${verified.body}`);
  return verified.json<AuthResponse>();
}

/** Moves earlier codes for this email back in time, so the 1-minute wait doesn't apply. */
export async function allowNewCode(db: Db, email: string): Promise<void> {
  await db
    .update(schema.emailOtps)
    .set({ createdAt: sql`${schema.emailOtps.createdAt} - interval '2 hours'` })
    .where(eq(schema.emailOtps.email, email));
}

export function bearer(token: string) {
  return { authorization: `Bearer ${token}` };
}
