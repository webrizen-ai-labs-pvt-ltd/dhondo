import { inviteUserBody, listUsersQuery } from '@dhondo/shared';
import { json, readBody, readQuery, route } from '@/lib/http';
import { authenticate } from '@/modules/auth/guard';
import { inviteUser, listUsers } from '@/modules/users/users.service';

/** Admin only: search everyone. */
export const GET = route(async (request) => {
  await authenticate(request, { roles: ['admin'], app: 'admin' });
  return json(await listUsers(readQuery(request, listUsersQuery)));
});

/** Admin only: add someone by email with roles (e.g. a new admin). They sign in with a code as usual. */
export const POST = route(async (request) => {
  await authenticate(request, { roles: ['admin'], app: 'admin' });
  const result = await inviteUser(await readBody(request, inviteUserBody));
  return json(result, { status: result.created ? 201 : 200 });
});
