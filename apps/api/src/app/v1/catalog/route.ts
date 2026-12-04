import { json, route } from '@/lib/http';
import { requireInternal } from '@/modules/auth/guard';
import { getCatalog } from '@/modules/catalog/catalog.service';

/** Live services, and every city (cities that are not live yet show as "coming soon"). */
export const GET = route(async (request) => {
  requireInternal(request);
  return json(await getCatalog(true));
});
