import { json, route } from '@/lib/http';
import { authenticate } from '@/modules/auth/guard';
import { listSessions, revokeAllSessions } from '@/modules/auth/session.service';

/** Everywhere this person is signed in. */
export const GET = route(async (request) => {
  const { userId, sessionId } = await authenticate(request);
  return json({ sessions: await listSessions(userId, sessionId) });
});

/** Sign out everywhere else. The current session stays signed in. */
export const DELETE = route(async (request) => {
  const { userId, sessionId } = await authenticate(request);
  return json({ signedOut: await revokeAllSessions(userId, sessionId) });
});
