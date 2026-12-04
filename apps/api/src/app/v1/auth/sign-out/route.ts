import { sessionTokenBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { requireInternal } from '@/modules/auth/guard';
import { endSession } from '@/modules/auth/session.service';

/** End this one session. */
export const POST = route(async (request) => {
  requireInternal(request);
  const { sessionToken } = await readBody(request, sessionTokenBody);
  await endSession(sessionToken);
  return json({ signedOut: true });
});
