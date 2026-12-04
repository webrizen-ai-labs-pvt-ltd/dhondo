import { json, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { getJob } from '@/modules/jobs/jobs.service';

type P = { params: Promise<{ id: string }> };

/** One request, as the person asking may see it (customer, Captain or admin). */
export const GET = route<P>(async (request, { params }) => {
  const viewer = await viewerFrom(request, ['web', 'captain', 'admin']);
  return json({ job: await getJob(viewer, toObjectId((await params).id, 'request')) });
});
