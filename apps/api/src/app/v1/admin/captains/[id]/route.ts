import { json, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { getCaptainForAdmin } from '@/modules/captains/captains.service';

type P = { params: Promise<{ id: string }> };

export const GET = route<P>(async (request, { params }) => {
  await viewerFrom(request, ['admin']);
  return json(await getCaptainForAdmin(toObjectId((await params).id, 'Captain')));
});
