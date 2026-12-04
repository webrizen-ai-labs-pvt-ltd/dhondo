import type { PublicUser } from '@dhondo/shared';
import type { UserDoc } from '../../lib/db';

/** The only way a user leaves the api: no internal fields, dates as ISO strings. */
export function toPublicUser(user: UserDoc): PublicUser {
  return {
    id: user._id.toHexString(),
    email: user.email,
    name: user.name,
    phone: user.phone ?? null,
    cityId: user.cityId?.toHexString() ?? null,
    area: user.area ?? null,
    roles: user.roles,
    status: user.status,
    createdAt: user.createdAt.toISOString(),
    lastSignInAt: user.lastSignInAt?.toISOString() ?? null,
  };
}
