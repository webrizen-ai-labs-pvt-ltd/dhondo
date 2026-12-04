import { toPassKey } from '@dhondo/shared/pass';
import { json, route } from '@/lib/http';
import { passKeys } from '@/modules/auth/pass-keys';

/** The ML-DSA-44 public key(s) that passes are signed with. Public by design. */
export const GET = route(async () => json({ keys: [toPassKey(passKeys())] }));
