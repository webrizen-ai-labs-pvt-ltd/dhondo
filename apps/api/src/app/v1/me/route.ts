import { updateMeBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { authenticate } from '@/modules/auth/guard';
import { toPublicUser } from '@/modules/users/to-public-user';
import { updateMe } from '@/modules/users/users.service';

/** The signed-in person. */
export const GET = route(async (request) => {
  const { user } = await authenticate(request);
  return json({ user: toPublicUser(user) });
});

export const PATCH = route(async (request) => {
  const { userId } = await authenticate(request);
  const change = await readBody(request, updateMeBody);
  return json({ user: await updateMe(userId, change) });
});
