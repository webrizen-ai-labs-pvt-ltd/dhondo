import { json, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { captainFeed } from '@/modules/jobs/jobs.service';

/** Open requests this Captain can answer. */
export const GET = route(async (request) => {
  const viewer = await viewerFrom(request, ['captain']);
  return json({ items: await captainFeed(viewer) });
});
