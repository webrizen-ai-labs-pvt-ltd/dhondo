import type { PassClaims, PassKey } from '@dhondo/shared';
import { checkPass, fromBase64Url } from '@dhondo/shared/pass';
import { apiFetch } from './api-client';

/**
 * The api's ML-DSA-44 public keys, fetched once and kept in memory.
 * An unknown key id (after a key rotation) triggers one re-fetch, at most once a minute.
 */

let keys = new Map<string, Uint8Array>();
let fetchedAt = 0;
let inFlight: Promise<void> | null = null;

async function loadKeys() {
  inFlight ??= apiFetch<{ keys: PassKey[] }>('/v1/auth/keys')
    .then(({ keys: list }) => {
      keys = new Map(list.map((k) => [k.kid, fromBase64Url(k.publicKey)]));
      fetchedAt = Date.now();
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

/**
 * Returns the claims if the pass is genuine and not expiring within
 * `leewaySeconds`, otherwise null. Never throws.
 */
export async function verifyPass(token: string | undefined, leewaySeconds = 0): Promise<PassClaims | null> {
  if (!token) return null;
  try {
    if (keys.size === 0) await loadKeys();
    let check = checkPass(token, keys, { leewaySeconds });
    if (!check.valid && check.reason === 'unknown-key' && Date.now() - fetchedAt > 60_000) {
      await loadKeys();
      check = checkPass(token, keys, { leewaySeconds });
    }
    return check.valid ? check.claims : null;
  } catch (error) {
    console.error('[auth-kit] could not check pass', error);
    return null;
  }
}
