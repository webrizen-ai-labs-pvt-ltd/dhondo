import { schema } from '@dhondo/db';
import { eq, sql } from '@dhondo/db/orm';
import type { AuthResponse } from '@dhondo/shared';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { OTP_MAX_ATTEMPTS } from '../src/modules/auth/auth.service.ts';
import { requireAuth } from '../src/modules/auth/require-auth.ts';
import {
  allowNewCode,
  bearer,
  createTestApp,
  loginWithEmail,
  randomIp,
  type TestContext,
} from './helpers.ts';

let t: TestContext;

beforeAll(async () => {
  t = await createTestApp();
  // A route only admins may use, to test the role guard. Must be added before the first request.
  t.app.get('/test/admin-only', { preHandler: requireAuth('admin') }, async () => ({ ok: true }));
});

afterAll(async () => {
  await t.close();
});

const requestCode = (email: string) =>
  t.app.inject({
    method: 'POST',
    url: '/auth/email/request-code',
    remoteAddress: randomIp(),
    payload: { email },
  });

const verifyCode = (email: string, code: string, app = 'customer') =>
  t.app.inject({
    method: 'POST',
    url: '/auth/email/verify-code',
    remoteAddress: randomIp(),
    payload: { email, code, app },
  });

const wrongCodeFor = (code: string) => (code === '000000' ? '111111' : '000000');

describe('email login code', () => {
  it('emails a 6-digit code and stores only its hash', async () => {
    const response = await requestCode('asha@example.com');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ sent: true, expiresInMinutes: 10 });

    const code = t.mailer.lastCodeFor('asha@example.com');
    expect(code).toMatch(/^\d{6}$/);

    const [otp] = await t.db
      .select()
      .from(schema.emailOtps)
      .where(eq(schema.emailOtps.email, 'asha@example.com'));
    expect(otp!.codeHash).not.toContain(code);
  });

  it('logs in with the right code, creating a customer account on first login', async () => {
    const email = 'ravi@example.com';
    await requestCode(email);
    const response = await verifyCode(email, t.mailer.lastCodeFor(email));

    expect(response.statusCode).toBe(200);
    const body = response.json<AuthResponse>();
    expect(body.isNewUser).toBe(true);
    expect(body.user).toMatchObject({ email, roles: ['customer'], language: 'en' });
    expect(body.accessToken).toBeTruthy();
    expect(body.refreshToken).toBeTruthy();
    expect(body.accessTokenExpiresIn).toBe(900);

    await vi.waitFor(() =>
      expect(t.mailer.sent.some((m) => m.to === email && m.subject.startsWith('Welcome'))).toBe(
        true,
      ),
    );
  });

  it('finds the same account on the next login', async () => {
    const first = await loginWithEmail(t, 'meena@example.com');
    const second = await loginWithEmail(t, 'meena@example.com');

    expect(second.isNewUser).toBe(false);
    expect(second.user.id).toBe(first.user.id);
  });

  it('treats email case and spaces as the same address', async () => {
    const first = await loginWithEmail(t, 'case@example.com');
    await allowNewCode(t.db, 'case@example.com');
    await requestCode('Case@Example.com');
    const response = await verifyCode('Case@Example.com', t.mailer.lastCodeFor('case@example.com'));

    expect(response.json<AuthResponse>().user.id).toBe(first.user.id);
  });

  it('rejects a wrong code, then locks the code after too many tries', async () => {
    const email = 'guess@example.com';
    await requestCode(email);
    const code = t.mailer.lastCodeFor(email);

    const first = await verifyCode(email, wrongCodeFor(code));
    expect(first.statusCode).toBe(400);
    expect(first.json().error.code).toBe('invalid_code');

    for (let i = 1; i < OTP_MAX_ATTEMPTS; i++) await verifyCode(email, wrongCodeFor(code));

    const withRightCode = await verifyCode(email, code);
    expect(withRightCode.statusCode).toBe(400);
    expect(withRightCode.json().error.code).toBe('too_many_attempts');
  });

  it('rejects an expired code', async () => {
    const email = 'late@example.com';
    await requestCode(email);
    await t.db
      .update(schema.emailOtps)
      .set({ expiresAt: sql`now() - interval '1 minute'` })
      .where(eq(schema.emailOtps.email, email));

    const response = await verifyCode(email, t.mailer.lastCodeFor(email));
    expect(response.json().error.code).toBe('invalid_code');
  });

  it('does not accept the same code twice', async () => {
    const email = 'twice@example.com';
    await requestCode(email);
    const code = t.mailer.lastCodeFor(email);

    expect((await verifyCode(email, code)).statusCode).toBe(200);
    expect((await verifyCode(email, code)).json().error.code).toBe('invalid_code');
  });

  it('only accepts the newest code', async () => {
    const email = 'newest@example.com';
    await requestCode(email);
    const oldCode = t.mailer.lastCodeFor(email);
    await allowNewCode(t.db, email);
    await requestCode(email);
    const newCode = t.mailer.lastCodeFor(email);

    if (oldCode !== newCode) {
      expect((await verifyCode(email, oldCode)).json().error.code).toBe('invalid_code');
    }
    expect((await verifyCode(email, newCode)).statusCode).toBe(200);
  });

  it('makes you wait a minute between codes', async () => {
    const email = 'impatient@example.com';
    expect((await requestCode(email)).statusCode).toBe(200);

    const second = await requestCode(email);
    expect(second.statusCode).toBe(429);
    expect(second.json().error.code).toBe('rate_limited');
  });

  it('limits codes per hour', async () => {
    const email = 'spammer@example.com';
    for (let i = 0; i < 5; i++) {
      await allowNewCodeWithinHour(email);
      expect((await requestCode(email)).statusCode).toBe(200);
    }
    await allowNewCodeWithinHour(email);
    expect((await requestCode(email)).statusCode).toBe(429);
  });

  it('limits requests per IP address', async () => {
    const ip = '203.0.113.7';
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      const response = await t.app.inject({
        method: 'POST',
        url: '/auth/email/request-code',
        remoteAddress: ip,
        payload: { email: `ip-limit-${i}@example.com` },
      });
      statuses.push(response.statusCode);
    }
    expect(statuses.slice(0, 10).every((status) => status === 200)).toBe(true);
    expect(statuses[10]).toBe(429);
  });

  it('reports when the email cannot be sent, and the unsent code cannot be used', async () => {
    t.mailer.failing = true;
    try {
      const response = await requestCode('nomail@example.com');
      expect(response.statusCode).toBe(502);
      expect(response.json().error.code).toBe('email_failed');
    } finally {
      t.mailer.failing = false;
    }
    const [otp] = await t.db
      .select()
      .from(schema.emailOtps)
      .where(eq(schema.emailOtps.email, 'nomail@example.com'));
    expect(otp!.consumedAt).not.toBeNull();
  });

  it('rejects an invalid email address', async () => {
    const response = await requestCode('not-an-email');
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('validation_error');
  });
});

/** Moves codes back 2 minutes: past the 1-minute wait, but still inside the hourly window. */
async function allowNewCodeWithinHour(email: string) {
  await t.db
    .update(schema.emailOtps)
    .set({ createdAt: sql`${schema.emailOtps.createdAt} - interval '2 minutes'` })
    .where(eq(schema.emailOtps.email, email));
}

describe('roles per app', () => {
  it('gives the captain role when signing up from the Captain app', async () => {
    const result = await loginWithEmail(t, 'captain.raju@example.com', 'captain');
    expect(result.user.roles).toEqual(['captain']);
  });

  it('lets one account be both a Captain and a customer', async () => {
    await loginWithEmail(t, 'both@example.com', 'captain');
    const asCustomer = await loginWithEmail(t, 'both@example.com', 'customer');
    expect(asCustomer.user.roles.sort()).toEqual(['captain', 'customer']);
  });

  it('never creates an account from the admin panel', async () => {
    const email = 'stranger@example.com';
    await requestCode(email);
    const response = await verifyCode(email, t.mailer.lastCodeFor(email), 'admin');

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe('not_admin');
    const found = await t.db.select().from(schema.users).where(eq(schema.users.email, email));
    expect(found).toHaveLength(0);
  });

  it('lets an existing admin into the admin panel', async () => {
    const customer = await loginWithEmail(t, 'boss@webrizen.com');
    await t.db.insert(schema.userRoles).values({ userId: customer.user.id, role: 'admin' });

    const admin = await loginWithEmail(t, 'boss@webrizen.com', 'admin');
    expect(admin.user.roles).toContain('admin');

    const adminRoute = await t.app.inject({
      method: 'GET',
      url: '/test/admin-only',
      headers: bearer(admin.accessToken),
    });
    expect(adminRoute.statusCode).toBe(200);
  });

  it('does not grant admin powers in a customer-app session', async () => {
    const customer = await loginWithEmail(t, 'boss@webrizen.com', 'customer');
    const response = await t.app.inject({
      method: 'GET',
      url: '/test/admin-only',
      headers: bearer(customer.accessToken),
    });
    expect(response.statusCode).toBe(403);
  });

  it('blocks a suspended account immediately', async () => {
    const result = await loginWithEmail(t, 'suspended@example.com');
    await t.db
      .update(schema.users)
      .set({ status: 'suspended' })
      .where(eq(schema.users.id, result.user.id));

    const me = await t.app.inject({
      method: 'GET',
      url: '/me',
      headers: bearer(result.accessToken),
    });
    expect(me.statusCode).toBe(403);
    expect(me.json().error.code).toBe('account_suspended');

    await allowNewCode(t.db, 'suspended@example.com');
    await requestCode('suspended@example.com');
    const login = await verifyCode(
      'suspended@example.com',
      t.mailer.lastCodeFor('suspended@example.com'),
    );
    expect(login.json().error.code).toBe('account_suspended');
  });
});

describe('admin email domains', () => {
  let restricted: TestContext;

  beforeAll(async () => {
    restricted = await createTestApp({ env: { ADMIN_EMAIL_DOMAINS: 'webrizen.com' } });
  });
  afterAll(async () => {
    await restricted.close();
  });

  it('only lets admins from allowed domains into the admin panel', async () => {
    for (const email of ['ops@webrizen.com', 'ops@gmail.com']) {
      const user = await loginWithEmail(restricted, email);
      await restricted.db.insert(schema.userRoles).values({ userId: user.user.id, role: 'admin' });
    }

    await expect(loginWithEmail(restricted, 'ops@webrizen.com', 'admin')).resolves.toBeTruthy();
    await expect(loginWithEmail(restricted, 'ops@gmail.com', 'admin')).rejects.toThrow(/not_admin/);
  });
});

describe('Google login', () => {
  const googleLogin = (idToken: string, app = 'customer') =>
    t.app.inject({
      method: 'POST',
      url: '/auth/google',
      remoteAddress: randomIp(),
      payload: { idToken, app },
    });

  it('creates an account with the Google name and photo', async () => {
    t.googleTokens.set('token-priya', {
      sub: 'google-priya',
      email: 'Priya@Gmail.com',
      name: 'Priya Sharma',
      picture: 'https://example.com/priya.jpg',
    });

    const response = await googleLogin('token-priya');
    expect(response.statusCode).toBe(200);
    expect(response.json<AuthResponse>()).toMatchObject({
      isNewUser: true,
      user: {
        email: 'priya@gmail.com',
        name: 'Priya Sharma',
        avatarUrl: 'https://example.com/priya.jpg',
      },
    });
  });

  it('links Google to an existing email account', async () => {
    const byEmail = await loginWithEmail(t, 'arjun@gmail.com');
    t.googleTokens.set('token-arjun', {
      sub: 'google-arjun',
      email: 'arjun@gmail.com',
      name: 'Arjun',
      picture: null,
    });

    const byGoogle = (await googleLogin('token-arjun')).json<AuthResponse>();
    expect(byGoogle.isNewUser).toBe(false);
    expect(byGoogle.user.id).toBe(byEmail.user.id);
    expect(byGoogle.user.name).toBe('Arjun');
  });

  it('rejects a token Google did not issue for Dhondo', async () => {
    const response = await googleLogin('forged-token');
    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('invalid_google_token');
  });

  it('says so when Google sign-in is not configured', async () => {
    const noGoogle = await createTestApp({ googleEnabled: false });
    try {
      const response = await noGoogle.app.inject({
        method: 'POST',
        url: '/auth/google',
        payload: { idToken: 'anything', app: 'customer' },
      });
      expect(response.statusCode).toBe(503);
      expect(response.json().error.code).toBe('google_not_configured');
    } finally {
      await noGoogle.close();
    }
  });
});

describe('sessions and tokens', () => {
  const refresh = (refreshToken: string) =>
    t.app.inject({ method: 'POST', url: '/auth/refresh', payload: { refreshToken } });

  it('swaps a refresh token for a new pair', async () => {
    const login = await loginWithEmail(t, 'refresh@example.com');
    const response = await refresh(login.refreshToken);

    expect(response.statusCode).toBe(200);
    const tokens = response.json();
    expect(tokens.refreshToken).not.toBe(login.refreshToken);

    const me = await t.app.inject({
      method: 'GET',
      url: '/me',
      headers: bearer(tokens.accessToken),
    });
    expect(me.statusCode).toBe(200);
  });

  it('logs the device out if an old refresh token is reused', async () => {
    const login = await loginWithEmail(t, 'stolen@example.com');
    const rotated = (await refresh(login.refreshToken)).json();

    const reuse = await refresh(login.refreshToken);
    expect(reuse.statusCode).toBe(401);

    // The thief's reuse also ends the real device's session.
    expect((await refresh(rotated.refreshToken)).statusCode).toBe(401);
    const me = await t.app.inject({
      method: 'GET',
      url: '/me',
      headers: bearer(rotated.accessToken),
    });
    expect(me.statusCode).toBe(401);
  });

  it('rejects a made-up refresh token', async () => {
    expect((await refresh('not-a-real-token')).statusCode).toBe(401);
  });

  it('logout ends the session for both tokens', async () => {
    const login = await loginWithEmail(t, 'bye@example.com');
    const logout = await t.app.inject({
      method: 'POST',
      url: '/auth/logout',
      headers: bearer(login.accessToken),
    });
    expect(logout.statusCode).toBe(204);

    const me = await t.app.inject({
      method: 'GET',
      url: '/me',
      headers: bearer(login.accessToken),
    });
    expect(me.statusCode).toBe(401);
    expect((await refresh(login.refreshToken)).statusCode).toBe(401);
  });

  it('rejects requests without a valid access token', async () => {
    expect((await t.app.inject({ method: 'GET', url: '/me' })).statusCode).toBe(401);
    const forged = await t.app.inject({
      method: 'GET',
      url: '/me',
      headers: bearer('abc.def.ghi'),
    });
    expect(forged.statusCode).toBe(401);
    expect(forged.json().error.code).toBe('unauthorized');
  });

  it('records sign-in activity in the security log', async () => {
    const login = await loginWithEmail(t, 'audit@example.com');
    const events = await t.db
      .select({ type: schema.authEvents.type })
      .from(schema.authEvents)
      .where(eq(schema.authEvents.userId, login.user.id));
    expect(events.map((e) => e.type)).toContain('login_succeeded');
  });
});

describe('API docs', () => {
  it('lists the auth endpoints at /docs/json', async () => {
    const response = await t.app.inject({ method: 'GET', url: '/docs/json' });
    expect(response.statusCode).toBe(200);
    expect(Object.keys(response.json().paths)).toEqual(
      expect.arrayContaining(['/auth/email/request-code', '/auth/google', '/auth/refresh', '/me']),
    );
  });
});
