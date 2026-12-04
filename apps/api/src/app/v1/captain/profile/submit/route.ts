import { json, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { submitOwnProfile } from '@/modules/captains/captains.service';

/** Send the profile to our team for review. */
export const POST = route(async (request) => {
  const { user } = await viewerFrom(request, ['captain']);
  return json({ profile: await submitOwnProfile(user) });
});
