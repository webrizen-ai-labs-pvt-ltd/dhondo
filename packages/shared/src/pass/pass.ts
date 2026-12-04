import { sha3_256 } from '@noble/hashes/sha3.js';
import { ml_dsa44 } from '@noble/post-quantum/ml-dsa.js';
import type { PassClaims, PassKey } from '../types';

/**
 * The "pass" is Dhondo's signed access token.
 *
 *   <kid>.<payload>.<signature>     (all parts base64url)
 *
 * It is signed with ML-DSA-44, the post-quantum signature standard from
 * NIST FIPS 204. The API holds the secret key. The frontends only hold the
 * public key, so they can check a pass without calling the API.
 *
 * Why ML-DSA-44 and not -65 or -87: a pass lives in a cookie, and browsers cap
 * one cookie at about 4 KB. An ML-DSA-44 signature is 2,420 bytes, which fits.
 * ML-DSA-65 (3,309 bytes) would not. The key id (kid) lets us move to a bigger
 * parameter set later without breaking anyone who is signed in.
 */

export const PASS_ALG = 'ML-DSA-44' as const;

/** Domain separation: a signature made for a pass can never be reused as anything else. */
const CONTEXT = new TextEncoder().encode('dhondo-pass-v1');

export interface PassSigningKeys {
  kid: string;
  publicKey: Uint8Array;
  secretKey: Uint8Array;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const toBase64Url = (bytes: Uint8Array): string => Buffer.from(bytes).toString('base64url');
export const fromBase64Url = (text: string): Uint8Array => new Uint8Array(Buffer.from(text, 'base64url'));

/** The key id is the first 8 bytes of SHA3-256(publicKey), in hex. */
export function keyIdFor(publicKey: Uint8Array): string {
  return Buffer.from(sha3_256(publicKey).subarray(0, 8)).toString('hex');
}

/** Rebuilds the same key pair from a 32-byte seed every time. */
export function passKeysFromSeed(seed: Uint8Array): PassSigningKeys {
  if (seed.length !== 32) throw new Error('The pass signing seed must be 32 bytes.');
  const { publicKey, secretKey } = ml_dsa44.keygen(seed);
  return { kid: keyIdFor(publicKey), publicKey, secretKey };
}

export function toPassKey(keys: Pick<PassSigningKeys, 'kid' | 'publicKey'>): PassKey {
  return { kid: keys.kid, alg: PASS_ALG, publicKey: toBase64Url(keys.publicKey) };
}

export function signPass(claims: PassClaims, keys: PassSigningKeys): string {
  const payload = toBase64Url(encoder.encode(JSON.stringify(claims)));
  const signed = encoder.encode(`${keys.kid}.${payload}`);
  const signature = ml_dsa44.sign(signed, keys.secretKey, { context: CONTEXT });
  return `${keys.kid}.${payload}.${toBase64Url(signature)}`;
}

export type PassCheck =
  | { valid: true; claims: PassClaims }
  | { valid: false; reason: 'malformed' | 'unknown-key' | 'bad-signature' | 'expired' };

/**
 * Checks the signature and the expiry. `publicKeys` maps kid to public key.
 * `leewaySeconds` treats a pass that is about to expire as already expired,
 * so it gets refreshed before it runs out mid-request.
 */
export function checkPass(
  token: string,
  publicKeys: ReadonlyMap<string, Uint8Array>,
  { now = Date.now(), leewaySeconds = 0 }: { now?: number; leewaySeconds?: number } = {},
): PassCheck {
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, reason: 'malformed' };
  const [kid, payload, signature] = parts as [string, string, string];

  const publicKey = publicKeys.get(kid);
  if (!publicKey) return { valid: false, reason: 'unknown-key' };

  let ok = false;
  try {
    ok = ml_dsa44.verify(
      fromBase64Url(signature),
      encoder.encode(`${kid}.${payload}`),
      publicKey,
      { context: CONTEXT },
    );
  } catch {
    return { valid: false, reason: 'malformed' };
  }
  if (!ok) return { valid: false, reason: 'bad-signature' };

  let claims: PassClaims;
  try {
    claims = JSON.parse(decoder.decode(fromBase64Url(payload))) as PassClaims;
  } catch {
    return { valid: false, reason: 'malformed' };
  }
  if (typeof claims.exp !== 'number' || claims.exp - leewaySeconds <= Math.floor(now / 1000)) {
    return { valid: false, reason: 'expired' };
  }
  return { valid: true, claims };
}
