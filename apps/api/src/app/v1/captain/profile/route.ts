import { updateCaptainProfileBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { getOwnProfile, updateOwnProfile } from '@/modules/captains/captains.service';

/** The Captain's own profile (created as a draft the first time they look). */
export const GET = route(async (request) => {
  const { user } = await viewerFrom(request, ['captain']);
  return json({ profile: await getOwnProfile(user) });
});

export const PATCH = route(async (request) => {
  const { user } = await viewerFrom(request, ['captain']);
  return json({ profile: await updateOwnProfile(user, await readBody(request, updateCaptainProfileBody)) });
});
