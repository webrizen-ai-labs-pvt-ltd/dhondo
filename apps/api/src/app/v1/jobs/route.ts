import { createJobBody, listJobsQuery } from '@dhondo/shared';
import { json, readBody, readQuery, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { createJob, listCustomerJobs } from '@/modules/jobs/jobs.service';

/** The customer's own requests. */
export const GET = route(async (request) => {
  const viewer = await viewerFrom(request, ['web']);
  return json(await listCustomerJobs(viewer, readQuery(request, listJobsQuery)));
});

/** Ask for help. */
export const POST = route(async (request) => {
  const viewer = await viewerFrom(request, ['web']);
  return json({ job: await createJob(viewer, await readBody(request, createJobBody)) }, { status: 201 });
});
