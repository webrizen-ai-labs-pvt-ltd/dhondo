import type { ReleaseInfo } from '@dhondo/shared';
import { readChangelog } from '@dhondo/shared/changelog/read';
import { appVersion } from '@/lib/env';
import { json, route } from '@/lib/http';

/** The api's version and changelog. Public: the website shows it on /changelog. */
export const GET = route(async () => {
  const release: ReleaseInfo = { name: 'api', version: appVersion() };
  return json({ ...release, changelog: await readChangelog('api') });
});
