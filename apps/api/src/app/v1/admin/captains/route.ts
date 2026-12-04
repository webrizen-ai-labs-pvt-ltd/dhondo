import { listCaptainsQuery } from '@dhondo/shared';
import { json, readQuery, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { listCaptains } from '@/modules/captains/captains.service';

/** Captains by status. The default, "submitted", is the review queue, oldest first. */
export const GET = route(async (request) => {
  await viewerFrom(request, ['admin']);
  return json(await listCaptains(readQuery(request, listCaptainsQuery)));
});
