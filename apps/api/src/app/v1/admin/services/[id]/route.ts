import { updateServiceBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { updateService } from '@/modules/catalog/catalog.service';

type P = { params: Promise<{ id: string }> };

export const PATCH = route<P>(async (request, { params }) => {
  await viewerFrom(request, ['admin']);
  const id = toObjectId((await params).id, 'service');
  return json({ service: await updateService(id, await readBody(request, updateServiceBody)) });
});
