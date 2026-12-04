import { serviceBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { createService } from '@/modules/catalog/catalog.service';

export const POST = route(async (request) => {
  await viewerFrom(request, ['admin']);
  return json({ service: await createService(await readBody(request, serviceBody)) }, { status: 201 });
});
