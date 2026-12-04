import { reviewBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { reviewJob } from '@/modules/jobs/jobs.service';

type P = { params: Promise<{ id: string }> };

/** The customer rates the Captain after the job is done. */
export const POST = route<P>(async (request, { params }) => {
  const viewer = await viewerFrom(request, ['web']);
  const id = toObjectId((await params).id, 'request');
  return json({ job: await reviewJob(viewer, id, await readBody(request, reviewBody)) });
});
