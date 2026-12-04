import { sessionTokenBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { requireInternal } from '@/modules/auth/guard';
import { refreshSession } from '@/modules/auth/session.service';

/** Swap a session token for a fresh pass (passes last 15 minutes). */
export const POST = route(async (request) => {
  requireInternal(request);
  const { sessionToken, app } = await readBody(request, sessionTokenBody);
  return json(await refreshSession(sessionToken, app));
});
