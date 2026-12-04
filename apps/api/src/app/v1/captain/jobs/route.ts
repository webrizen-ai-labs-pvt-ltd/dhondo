import { listJobsQuery } from '@dhondo/shared';
import { json, readQuery, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { captainJobs } from '@/modules/jobs/jobs.service';

/** Jobs this Captain offered on or was booked for. */
export const GET = route(async (request) => {
  const viewer = await viewerFrom(request, ['captain']);
  return json(await captainJobs(viewer, readQuery(request, listJobsQuery)));
});
