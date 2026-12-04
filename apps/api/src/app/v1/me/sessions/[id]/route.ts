import { ObjectId } from 'mongodb';
import { ApiError, json, route } from '@/lib/http';
import { authenticate } from '@/modules/auth/guard';
import { revokeSession } from '@/modules/auth/session.service';

/** Sign out one device. */
export const DELETE = route<{ params: Promise<{ id: string }> }>(async (request, { params }) => {
  const { userId } = await authenticate(request);
  const { id } = await params;
  if (!ObjectId.isValid(id)) throw new ApiError(404, 'not_found', 'That session has already ended.');
  await revokeSession(userId, new ObjectId(id));
  return json({ signedOut: true });
});
