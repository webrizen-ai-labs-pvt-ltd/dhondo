import { cancelJobBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { cancelJob } from '@/modules/jobs/jobs.service';

type P = { params: Promise<{ id: string }> };

/** The customer, the booked Captain or an admin cancels, with a reason. */
export const POST = route<P>(async (request, { params }) => {
  const viewer = await viewerFrom(request, ['web', 'captain', 'admin']);
  const id = toObjectId((await params).id, 'request');
  return json({ job: await cancelJob(viewer, id, await readBody(request, cancelJobBody)) });
});
