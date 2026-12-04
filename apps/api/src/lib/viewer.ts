import type { ObjectId } from 'mongodb';
import type { AppId, Role } from '@dhondo/shared';
import { authenticate } from '../modules/auth/guard';
import type { Viewer } from '../modules/jobs/jobs.service';
import { ApiError } from './http';

const ROLE_FOR_APP: Record<AppId, Role> = { web: 'customer', captain: 'captain', admin: 'admin' };

/**
 * Signs in the caller and says which app they are using. `apps` limits which
 * apps may call the route; each app needs its own role (web: customer,
 * captain: captain, admin: admin).
 */
export async function viewerFrom(request: Request, apps: AppId[]): Promise<Viewer & { userId: ObjectId }> {
  const ctx = await authenticate(request);
  const app = ctx.claims.app;
  if (!apps.includes(app) || !ctx.user.roles.includes(ROLE_FOR_APP[app])) {
    throw new ApiError(403, 'forbidden', "You don't have access to this.");
  }
  return { user: ctx.user, app, userId: ctx.userId };
}
