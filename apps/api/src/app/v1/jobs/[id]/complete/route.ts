import { json, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { completeJob } from '@/modules/jobs/jobs.service';

type P = { params: Promise<{ id: string }> };

/** The customer or the booked Captain marks the job done. */
export const POST = route<P>(async (request, { params }) => {
  const viewer = await viewerFrom(request, ['web', 'captain']);
  return json({ job: await completeJob(viewer, toObjectId((await params).id, 'request')) });
});
