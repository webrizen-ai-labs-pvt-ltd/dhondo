import { cityBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { viewerFrom } from '@/lib/viewer';
import { createCity } from '@/modules/catalog/catalog.service';

export const POST = route(async (request) => {
  await viewerFrom(request, ['admin']);
  return json({ city: await createCity(await readBody(request, cityBody)) }, { status: 201 });
});
