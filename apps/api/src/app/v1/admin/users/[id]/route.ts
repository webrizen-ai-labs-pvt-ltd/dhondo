import { updateUserBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { authenticate } from '@/modules/auth/guard';
import { parseUserId, updateUser } from '@/modules/users/users.service';

/** Admin only: change someone's roles, or block / unblock them. */
export const PATCH = route<{ params: Promise<{ id: string }> }>(async (request, { params }) => {
  const { userId } = await authenticate(request, { roles: ['admin'], app: 'admin' });
  const targetId = parseUserId((await params).id);
  const change = await readBody(request, updateUserBody);
  return json({ user: await updateUser(userId, targetId, change) });
});
