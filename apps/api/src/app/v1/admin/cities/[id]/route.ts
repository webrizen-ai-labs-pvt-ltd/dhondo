import { updateCityBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { updateCity } from '@/modules/catalog/catalog.service';

type P = { params: Promise<{ id: string }> };

export const PATCH = route<P>(async (request, { params }) => {
  await viewerFrom(request, ['admin']);
  const id = toObjectId((await params).id, 'city');
  return json({ city: await updateCity(id, await readBody(request, updateCityBody)) });
});
