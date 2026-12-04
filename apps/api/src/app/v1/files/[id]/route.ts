import { route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { authenticate } from '@/modules/auth/guard';
import { readFile } from '@/modules/files/files.service';

type P = { params: Promise<{ id: string }> };

/** The photo's bytes, if the signed-in person may see it. */
export const GET = route<P>(async (request, { params }) => {
  const { user } = await authenticate(request);
  return readFile(user, toObjectId((await params).id, 'photo'));
});
