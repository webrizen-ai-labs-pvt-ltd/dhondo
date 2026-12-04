import { passKeysFromSeed, type PassSigningKeys } from '@dhondo/shared/pass';
import { env } from '../../lib/env';

let keys: PassSigningKeys | undefined;

/** The api's ML-DSA-44 key pair, rebuilt from AUTH_SIGNING_SEED. */
export function passKeys(): PassSigningKeys {
  keys ??= passKeysFromSeed(Buffer.from(env().AUTH_SIGNING_SEED, 'hex'));
  return keys;
}

export const publicKeyMap = () => new Map([[passKeys().kid, passKeys().publicKey]]);
