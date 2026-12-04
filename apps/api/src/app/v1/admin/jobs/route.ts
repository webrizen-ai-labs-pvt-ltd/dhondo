import { listJobsQuery } from '@dhondo/shared';
import { json, readQuery, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { listAllJobs } from '@/modules/jobs/jobs.service';

/** Every request, newest first. */
export const GET = route(async (request) => {
  const viewer = await viewerFrom(request, ['admin']);
  return json(await listAllJobs(viewer, readQuery(request, listJobsQuery)));
});
