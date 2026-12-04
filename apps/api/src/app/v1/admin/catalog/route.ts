import { json, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { getCatalog } from '@/modules/catalog/catalog.service';

/** Admin only: every service and city, switched-off ones included. */
export const GET = route(async (request) => {
  await viewerFrom(request, ['admin']);
  return json(await getCatalog(false));
});
