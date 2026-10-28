import { schema } from '@dhondo/db';
import { eq } from '@dhondo/db/orm';
import type { AuthResponse, PublicUser, SessionInfo } from '@dhondo/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bearer, createTestApp, loginWithEmail, type TestContext } from './helpers.ts';

let t: TestContext;

beforeAll(async () => {
  t = await createTestApp();
});

afterAll(async () => {
  await t.close();
});

const me = (login: AuthResponse, method: 'GET' | 'PATCH' | 'DELETE' = 'GET', payload?: object) =>
  t.app.inject({
    method,
    url: '/me',
    headers: bearer(login.accessToken),
    ...(payload && { payload }),
  });

describe('GET /me', () => {
  it('returns my profile and roles', async () => {
    const login = await loginWithEmail(t, 'profile@example.com', 'captain');
    const response = await me(login);

    expect(response.statusCode).toBe(200);
    expect(response.json<PublicUser>()).toMatchObject({
      id: login.user.id,
      email: 'profile@example.com',
      roles: ['captain'],
    });
  });
});

describe('PATCH /me', () => {
  it('updates name and language, and stores the phone as +91', async () => {
    const login = await loginWithEmail(t, 'update@example.com');
    const response = await me(login, 'PATCH', {
      name: '  Sunita Devi ',
      phone: '9876543210',
      language: 'hi',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json<PublicUser>()).toMatchObject({
      name: 'Sunita Devi',
      phone: '+919876543210',
      language: 'hi',
    });
  });

  it('rejects a phone number that is not an Indian mobile number', async () => {
    const login = await loginWithEmail(t, 'badphone@example.com');
    const response = await me(login, 'PATCH', { phone: '12345' });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('validation_error');
  });
});

describe('my sessions', () => {
  it('lists my devices and logs one out', async () => {
    const phone = await loginWithEmail(t, 'devices@example.com');
    const tablet = await loginWithEmail(t, 'devices@example.com');

    const list = await t.app.inject({
      method: 'GET',
      url: '/me/sessions',
      headers: bearer(phone.accessToken),
    });
    const sessions = list.json<SessionInfo[]>();
    expect(sessions).toHaveLength(2);
    expect(sessions.filter((s) => s.current)).toHaveLength(1);

    const other = sessions.find((s) => !s.current)!;
    const revoke = await t.app.inject({
      method: 'DELETE',
      url: `/me/sessions/${other.id}`,
      headers: bearer(phone.accessToken),
    });
    expect(revoke.statusCode).toBe(204);
    expect((await me(tablet)).statusCode).toBe(401);
    expect((await me(phone)).statusCode).toBe(200);
  });

  it("cannot log out someone else's device", async () => {
    const mine = await loginWithEmail(t, 'me-only@example.com');
    const theirs = await loginWithEmail(t, 'someone-else@example.com');
    const theirSessions = await t.app.inject({
      method: 'GET',
      url: '/me/sessions',
      headers: bearer(theirs.accessToken),
    });
    const theirSessionId = theirSessions.json<SessionInfo[]>()[0]!.id;

    const response = await t.app.inject({
      method: 'DELETE',
      url: `/me/sessions/${theirSessionId}`,
      headers: bearer(mine.accessToken),
    });
    expect(response.statusCode).toBe(404);
    expect((await me(theirs)).statusCode).toBe(200);
  });
});

describe('DELETE /me', () => {
  it('wipes my data, logs me out, and lets the email sign up fresh', async () => {
    const login = await loginWithEmail(t, 'leaving@example.com');
    await me(login, 'PATCH', { name: 'Leaving User', phone: '9123456789' });

    expect((await me(login, 'DELETE')).statusCode).toBe(204);
    expect((await me(login)).statusCode).toBe(401);

    const [row] = await t.db.select().from(schema.users).where(eq(schema.users.id, login.user.id));
    expect(row).toMatchObject({ status: 'deleted', name: null, phone: null });
    expect(row!.email).not.toContain('leaving@example.com');

    const again = await loginWithEmail(t, 'leaving@example.com');
    expect(again.isNewUser).toBe(true);
    expect(again.user.id).not.toBe(login.user.id);
  });

  it('does not let an admin delete their own account', async () => {
    const login = await loginWithEmail(t, 'admin-delete@webrizen.com');
    await t.db.insert(schema.userRoles).values({ userId: login.user.id, role: 'admin' });

    const response = await me(login, 'DELETE');
    expect(response.statusCode).toBe(403);
  });
});
