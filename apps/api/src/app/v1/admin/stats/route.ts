import { json, route } from '@/lib/http';
import { authenticate } from '@/modules/auth/guard';
import { userStats } from '@/modules/users/users.service';

/** Admin only: headline numbers for the dashboard. */
export const GET = route(async (request) => {
  await authenticate(request, { roles: ['admin'], app: 'admin' });
  return json(await userStats());
});
