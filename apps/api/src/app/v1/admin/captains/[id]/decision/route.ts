import { captainDecisionBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { decideCaptain } from '@/modules/captains/captains.service';

type P = { params: Promise<{ id: string }> };

/** Approve, request changes, reject, suspend or reinstate. The Captain is emailed. */
export const POST = route<P>(async (request, { params }) => {
  const { userId } = await viewerFrom(request, ['admin']);
  const id = toObjectId((await params).id, 'Captain');
  return json({ profile: await decideCaptain(userId, id, await readBody(request, captainDecisionBody)) });
});
