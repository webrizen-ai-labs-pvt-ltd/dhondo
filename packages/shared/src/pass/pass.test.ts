import { describe, expect, test } from 'bun:test';
import type { PassClaims } from '../types';
import { checkPass, passKeysFromSeed, signPass } from './pass';

const keys = passKeysFromSeed(new Uint8Array(32).fill(7));
const publicKeys = new Map([[keys.kid, keys.publicKey]]);
const now = Date.UTC(2026, 11, 4, 12, 0, 0);

const claims: PassClaims = {
  sub: 'user-1',
  sid: 'session-1',
  app: 'web',
  email: 'asha@example.com',
  name: 'Asha',
  roles: ['customer'],
  iat: now / 1000,
  exp: now / 1000 + 900,
};

describe('pass (ML-DSA-44)', () => {
  test('a signed pass checks out and returns its claims', () => {
    const token = signPass(claims, keys);
    expect(checkPass(token, publicKeys, { now })).toEqual({ valid: true, claims });
  });

  test('fits in one cookie (under 4 KB with the cookie name)', () => {
    expect(signPass(claims, keys).length).toBeLessThan(3900);
  });

  test('the same seed always gives the same keys', () => {
    expect(passKeysFromSeed(new Uint8Array(32).fill(7)).kid).toBe(keys.kid);
  });

  test('rejects a changed payload', () => {
    const [kid, , signature] = signPass(claims, keys).split('.');
    const forged = Buffer.from(JSON.stringify({ ...claims, roles: ['admin'] })).toString('base64url');
    expect(checkPass(`${kid}.${forged}.${signature}`, publicKeys, { now })).toEqual({
      valid: false,
      reason: 'bad-signature',
    });
  });

  test('rejects a pass signed by another key', () => {
    const other = passKeysFromSeed(new Uint8Array(32).fill(9));
    const token = signPass(claims, other);
    expect(checkPass(token, publicKeys, { now }).valid).toBe(false);
  });

  test('rejects an expired pass, and one about to expire inside the leeway', () => {
    const token = signPass(claims, keys);
    expect(checkPass(token, publicKeys, { now: now + 901_000 })).toEqual({
      valid: false,
      reason: 'expired',
    });
    expect(checkPass(token, publicKeys, { now: now + 850_000, leewaySeconds: 60 }).valid).toBe(false);
  });

  test('rejects junk', () => {
    expect(checkPass('nope', publicKeys).valid).toBe(false);
    expect(checkPass(`${keys.kid}.e30.AAAA`, publicKeys).valid).toBe(false);
  });
});
